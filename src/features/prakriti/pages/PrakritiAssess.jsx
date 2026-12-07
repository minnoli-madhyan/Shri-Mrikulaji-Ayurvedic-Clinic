// /prakriti/assess — a short quiz, one question per screen.
// About you (short screens) → Prakriti (adaptive: stops once the result can no longer
// change) → Vikriti (6) → Finish. Tapping an answer moves on by itself.
// The draft (answers + exact screen) is saved after every answer — on this device, and
// for logged-in users also in their account (prakriti_drafts, ~1 s debounce).
// Finish: the report is shown only to a logged-in user who consents to it being saved
// in their account (prakriti_reports); a failed cloud save keeps the report hidden.
import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, LogIn, Pencil, RotateCcw, ShieldAlert, Sparkles, UserPlus } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import AuthModal from '../../../components/AuthModal'
import SaveProgressHint from '../components/SaveProgressHint'
import ChoiceTiles from '../components/ChoiceTiles'
import QuizProgress from '../components/QuizProgress'
import {
  PRAKRITI_QUESTIONS,
  VIKRITI_QUESTIONS,
  ACTIVITY_LEVELS,
  GOALS,
  DIETS,
  CONDITIONS,
  shuffledOptions,
} from '../content/questions'
import {
  runAssessment,
  validateInput,
  normalizeInput,
  nextPrakritiQuestion,
  answeredPrakritiIds,
  PRAKRITI_ORDER,
} from '../engine/index.js'
import { clearDraft, loadDraft, saveDraft, saveReport } from '../storage'
import { newReportId, saveReportToCloud } from '../cloud'
import { useCloudDraft } from '../useCloud'
import { cmToFtIn, cmToIn, ftInToCm, inToCm, kgToLbs, langOf, lbsToKg, rangeFor, tx } from '../uiHelpers'

const ADVANCE_MS = 300
const TOTAL_PRAKRITI = PRAKRITI_QUESTIONS.length
const P_BY_ID = Object.fromEntries(PRAKRITI_QUESTIONS.map((q) => [q.id, q]))
const V_BY_ID = Object.fromEntries(VIKRITI_QUESTIONS.map((q) => [q.id, q]))

const EMPTY_FORM = {
  profileName: '',
  age: '',
  sex: '',
  heightCm: '',
  weightKg: '',
  waistCm: '',
  activity: '',
  goal: '',
  diet: '',
  pregnantOrBreastfeeding: null,
  conditions: [],
  conditionsNone: false,
  prakritiAnswers: {},
  vikritiAnswers: {},
  // UI-only (ignored by the engine): units the user typed in
  units: { height: 'cm', weight: 'kg', waist: 'cm', ft: '', inch: '', lbs: '', waistIn: '' },
}
const EMPTY_JSON = JSON.stringify(EMPTY_FORM)

/* ───────────── screens ─────────────
   About:    name · age · sex · body · activity · goal · diet · pregnant (women) · conditions · waist
   Prakriti: p:<qId> in engine order, only as far as needed
   Vikriti:  v:v1 … v:v6
   finish */

const aboutScreens = (form) => [
  'name',
  'age',
  'sex',
  'body',
  'activity',
  'goal',
  'diet',
  ...(form.sex === 'female' ? ['pregnant'] : []),
  'conditions',
  'waist',
]

/** Prakriti questions shown so far: the engine order up to the next needed question (or the last answered one). */
function prakritiPath(answers) {
  const next = nextPrakritiQuestion(answers)
  let end = next ? PRAKRITI_ORDER.indexOf(next) : -1
  PRAKRITI_ORDER.forEach((id, i) => {
    if (answers?.[id]) end = Math.max(end, i)
  })
  return { ids: PRAKRITI_ORDER.slice(0, end + 1), done: next === null }
}

function buildScreens(form) {
  const p = prakritiPath(form.prakritiAnswers)
  return {
    list: [...aboutScreens(form), ...p.ids.map((id) => `p:${id}`), ...VIKRITI_QUESTIONS.map((q) => `v:${q.id}`), 'finish'],
    prakritiDone: p.done,
    prakritiShown: p.ids.length,
  }
}

/** 1 About you · 2 Prakriti · 3 Vikriti · 4 Finish (also the draft "step"). */
const sectionOf = (s) => (s === 'finish' ? 4 : s.startsWith('p:') ? 2 : s.startsWith('v:') ? 3 : 1)
const SECTION_KEY = { 1: 'about', 2: 'nature', 3: 'recent', 4: 'finish' }

const FIELDS = {
  name: ['profileName'],
  age: ['age'],
  sex: ['sex'],
  body: ['heightCm', 'weightKg'],
  activity: ['activity'],
  goal: ['goal'],
  diet: ['diet'],
  pregnant: ['pregnantOrBreastfeeding'],
  conditions: ['conditions'],
  waist: ['waistCm'],
}

/** Field errors (engine codes) for the fields on one About-you screen. */
function screenErrors(screen, form) {
  const fields = FIELDS[screen]
  if (!fields) return {}
  const { errors } = validateInput(form)
  const out = {}
  for (const f of fields) if (errors[f]) out[f] = errors[f]
  if (screen === 'pregnant' && typeof form.pregnantOrBreastfeeding !== 'boolean') out.pregnantOrBreastfeeding = 'required'
  if (screen === 'conditions' && form.conditions.length === 0 && !form.conditionsNone) out.conditions = 'required'
  return out
}

function isComplete(screen, form) {
  if (screen === 'finish') return false
  if (screen.startsWith('p:')) return !!form.prakritiAnswers[screen.slice(2)]
  if (screen.startsWith('v:')) return !!form.vikritiAnswers[screen.slice(2)]
  return Object.keys(screenErrors(screen, form)).length === 0
}

const firstIncomplete = (form) => buildScreens(form).list.find((s) => !isComplete(s, form)) ?? 'finish'

function initState() {
  const draft = loadDraft()
  if (!draft) return { screen: 'name', form: EMPTY_FORM }
  return formFromDraft(draft)
}

/** Quiz form + screen from a saved draft (local or cloud). */
function formFromDraft(draft) {
  const input = draft.input
  const form = {
    ...EMPTY_FORM,
    ...input,
    conditions: Array.isArray(input.conditions) ? input.conditions : [],
    prakritiAnswers: input.prakritiAnswers && typeof input.prakritiAnswers === 'object' ? input.prakritiAnswers : {},
    vikritiAnswers: input.vikritiAnswers && typeof input.vikritiAnswers === 'object' ? input.vikritiAnswers : {},
    units: { ...EMPTY_FORM.units, ...(input.units ?? {}) },
  }
  const screen = draft.screen && buildScreens(form).list.includes(draft.screen) ? draft.screen : firstIncomplete(form)
  return { screen, form }
}

const sanitizeDecimal = (v) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 6)
const sanitizeInt = (v) => v.replace(/\D/g, '').slice(0, 3)
const describedBy = (...ids) => ids.filter(Boolean).join(' ') || undefined
const inputCls = (err) => `d2-input !min-h-[56px] !text-lg ${err ? '!border-red-600 bg-red-50' : ''}`

/* ───────────── small pieces ───────────── */

const FieldError = ({ id, children }) =>
  children ? (
    <p id={id} className="text-red-700 text-sm mt-1.5 flex items-center gap-1.5 font-semibold">
      <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
      {children}
    </p>
  ) : null

/** Two-option unit switch built on radios. */
const UnitToggle = ({ name, value, options, onChange, label }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border-2 border-ink overflow-hidden shrink-0">
    {options.map((o) => {
      const sel = value === o.value
      return (
        <label
          key={o.value}
          className={`min-h-[44px] min-w-[52px] px-3 inline-flex items-center justify-center text-sm font-bold cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-haldi ${
            sel ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-haldi-light'
          }`}
        >
          <input type="radio" name={name} value={o.value} checked={sel} onChange={() => onChange(o.value)} className="sr-only" />
          {o.label}
        </label>
      )
    })}
  </div>
)

/** Question heading; receives focus when a new screen appears. */
const Heading = ({ hRef, children }) => (
  <h2
    ref={hRef}
    tabIndex={-1}
    className="font-display text-ink text-[1.55rem] leading-[1.2] md:text-[2.1rem] [text-wrap:balance] focus:outline-none"
  >
    {children}
  </h2>
)

/** Screen with inputs: fieldset + legend heading + Continue (and optional Skip). */
const InputScreen = ({ hRef, title, help, children, onSubmit, onSkip, disabled, continueLabel, skipLabel }) => (
  <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
    <fieldset className="min-w-0 flex flex-col gap-4" aria-describedby={help ? 'pr-screen-help' : undefined}>
      <legend className="w-full mb-1">
        <Heading hRef={hRef}>{title}</Heading>
      </legend>
      {help && (
        <p id="pr-screen-help" className="d2-muted -mt-2">
          {help}
        </p>
      )}
      {children}
    </fieldset>
    <div className="flex flex-col gap-1">
      <button type="submit" disabled={disabled} className="d2-btn-dark w-full min-h-[56px] !text-lg">
        {continueLabel}
        <ArrowRight size={20} aria-hidden="true" />
      </button>
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="min-h-[48px] w-full font-bold text-ink underline underline-offset-4 decoration-2 hover:text-emerald-800"
        >
          {skipLabel}
        </button>
      )}
    </div>
  </form>
)

/** Single-choice screen: small framing line, question heading, answer tiles. */
const ChoiceScreen = ({ hRef, name, title, frame, area, options, value, onSelect, cols, help }) => (
  <div className="flex flex-col gap-3">
    {(frame || area) && (
      <p id="pr-frame" className="text-sm font-semibold text-emerald-800 mb-1.5">
        {area && <span className="uppercase tracking-wider font-bold">{area}</span>}
        {area && frame && ' · '}
        {frame}
      </p>
    )}
    <ChoiceTiles
      name={name}
      value={value ?? null}
      onSelect={onSelect}
      options={options}
      cols={cols}
      describedBy={describedBy(frame || area ? 'pr-frame' : null, help ? 'pr-choice-help' : null)}
      legend={
        <span className="block mb-4">
          <Heading hRef={hRef}>{title}</Heading>
          {help && (
            <span id="pr-choice-help" className="block d2-muted mt-2 text-base font-normal">
              {help}
            </span>
          )}
        </span>
      }
    />
  </div>
)

/* ───────────── page ───────────── */

const PrakritiAssess = () => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const navigate = useNavigate()
  const { user, profile, loading: authLoading } = useAuth()

  const [init] = useState(initState)
  const [form, setForm] = useState(init.form)
  const [screen, setScreen] = useState(init.screen)
  const [dir, setDir] = useState(null) // null until the first move: no entry animation on load
  const [showErr, setShowErr] = useState(false)
  const [skipNote, setSkipNote] = useState(0)
  const [finishError, setFinishError] = useState('')
  const [consent, setConsent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [cloudError, setCloudError] = useState('') // error code from cloud.js
  const [authView, setAuthView] = useState(null) // null | 'login' | 'signup'

  const formRef = useRef(init.form)
  const pending = useRef(0)
  const headingRef = useRef(null)
  const firstRender = useRef(true)
  const finished = useRef(false)
  const dirty = useRef(false) // the user changed something on this visit
  const pendingReport = useRef(null) // { key, report } — same id when "Try again" is pressed

  const { list, prakritiDone, prakritiShown } = buildScreens(form)
  const current = list.includes(screen) ? screen : firstIncomplete(form)
  const section = sectionOf(current)
  const units = form.units


  // A newer draft in the user's account (another phone, or a cleared browser) replaces
  // the local one — but only while nothing was changed on this visit.
  const cloudDraft = useCloudDraft((draft) => {
    if (dirty.current || finished.current || !draft) return
    const next = formFromDraft(draft)
    formRef.current = next.form
    setForm(next.form)
    setScreen(next.screen)
  })
  const queueCloudDraft = cloudDraft.queue

  // Save after every answer / screen change (once something was entered).
  useEffect(() => {
    if (finished.current || !dirty.current) return
    if (current === 'name' && JSON.stringify(form) === EMPTY_JSON) return
    const now = new Date()
    saveDraft(sectionOf(current), form, now, current)
    queueCloudDraft({ step: sectionOf(current), input: form, updatedAt: now.toISOString(), screen: current })
  }, [form, current, queueCloudDraft])

  // New screen: back to the top, focus the question heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    headingRef.current?.focus({ preventScroll: true })
  }, [current])

  useEffect(() => () => clearTimeout(pending.current), [])

  /* ── updates (formRef stays in sync so delayed auto-advance sees the new answer) ── */
  const update = (fn) => {
    dirty.current = true
    const next = fn(formRef.current)
    formRef.current = next
    setForm(next)
    return next
  }
  const set = (patch) => update((f) => ({ ...f, ...patch }))

  const setHeightUnit = (u) =>
    update((f) => (u === f.units.height ? f : { ...f, units: { ...f.units, height: u, ...(u === 'ftIn' ? cmToFtIn(f.heightCm) : {}) } }))
  const setFtIn = (patch) =>
    update((f) => {
      const nu = { ...f.units, ...patch }
      return { ...f, units: nu, heightCm: ftInToCm(nu.ft, nu.inch) }
    })
  const setWeightUnit = (u) =>
    update((f) => (u === f.units.weight ? f : { ...f, units: { ...f.units, weight: u, lbs: u === 'lbs' ? kgToLbs(f.weightKg) : f.units.lbs } }))
  const setWaistUnit = (u) =>
    update((f) => (u === f.units.waist ? f : { ...f, units: { ...f.units, waist: u, waistIn: u === 'in' ? cmToIn(f.waistCm) : f.units.waistIn } }))
  const toggleCondition = (id, on) =>
    update((f) => ({ ...f, conditionsNone: false, conditions: on ? [...new Set([...f.conditions, id])] : f.conditions.filter((c) => c !== id) }))
  const setNone = (on) => update((f) => ({ ...f, conditionsNone: on, conditions: on ? [] : f.conditions }))

  /* ── navigation ── */
  const go = (to, direction = 'fwd', note = 0) => {
    clearTimeout(pending.current)
    dirty.current = true
    setShowErr(false)
    setFinishError('')
    setCloudError('')
    setDir(direction)
    setSkipNote(note)
    setScreen(to)
  }

  const advanceFrom = (from, f) => {
    const { list: l } = buildScreens(f)
    const i = l.indexOf(from)
    const to = i < 0 ? firstIncomplete(f) : l[i + 1] ?? 'finish'
    const skipped = TOTAL_PRAKRITI - answeredPrakritiIds(f.prakritiAnswers).length
    go(to, 'fwd', from.startsWith('p:') && to.startsWith('v:') && skipped > 0 ? skipped : 0)
  }

  const back = () => {
    const i = list.indexOf(current)
    if (i > 0) go(list[i - 1], 'back')
  }

  /** Single-choice answer: store it, then move on after a short pause when `advance`. */
  const choose = (patchFn) => (value, advance) => {
    const from = current
    update((f) => patchFn(f, value))
    if (advance) {
      clearTimeout(pending.current)
      pending.current = setTimeout(() => advanceFrom(from, formRef.current), ADVANCE_MS)
    }
  }

  /** Continue on input screens: validate this screen's fields first. */
  const cont = (e) => {
    e?.preventDefault()
    const errs = screenErrors(current, formRef.current)
    if (Object.keys(errs).length > 0) {
      setShowErr(true)
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    advanceFrom(current, formRef.current)
  }

  const finish = async () => {
    if (saving) return
    const f = formRef.current
    const raw = { ...f, pregnantOrBreastfeeding: f.sex === 'female' ? f.pregnantOrBreastfeeding === true : false }
    const bad = list.find((s) => s !== 'finish' && !isComplete(s, f))
    if (bad || !validateInput(raw).ok) {
      go(bad ?? firstIncomplete(f), 'back')
      return
    }
    // Sign-up / login and consent come first (owner's rule: details captured before the result).
    if (!user) {
      setAuthView('signup')
      return
    }
    if (!consent) {
      setFinishError(t('prakriti.cloud.consentRequired'))
      return
    }
    let report
    try {
      const key = JSON.stringify(raw)
      if (pendingReport.current?.key !== key) {
        pendingReport.current = { key, report: runAssessment(normalizeInput(raw), { id: newReportId() }) }
      }
      report = pendingReport.current.report
    } catch {
      setFinishError(t('prakriti.validation.incomplete'))
      return
    }
    setFinishError('')
    setCloudError('')
    setSaving(true)
    const { error } = await saveReportToCloud(report, { consent: true, userId: user.id })
    setSaving(false)
    if (error) {
      // Do not show the report: it must be saved to the account first.
      setCloudError(error.code)
      return
    }
    finished.current = true
    saveReport(report)
    clearDraft()
    cloudDraft.clear()
    navigate(`/prakriti/report/${encodeURIComponent(report.id)}`, { state: { report } })
  }

  const saveAndExit = () => {
    clearTimeout(pending.current)
    const now = new Date()
    saveDraft(sectionOf(current), formRef.current, now, current)
    queueCloudDraft({ step: sectionOf(current), input: formRef.current, updatedAt: now.toISOString(), screen: current })
    cloudDraft.flush()
    navigate('/prakriti')
  }

  /* ── progress: answered vs (answered + most still needed) ── */
  const idx = list.indexOf(current)
  const questionCount = list.length - 1 // without finish
  const extra = prakritiDone ? 0 : TOTAL_PRAKRITI - prakritiShown
  const doneCount = current === 'finish' ? questionCount : idx
  const remaining = current === 'finish' ? 0 : questionCount - idx + extra
  const percent = Math.round((doneCount / Math.max(1, doneCount + remaining)) * 100)
  const sectionLabel = t(`prakriti.flow.sections.${SECTION_KEY[section]}`)
  const questionNo = idx + 1

  /* ── messages ── */
  const err = showErr ? screenErrors(current, form) : {}
  const msg = (field, code) => {
    if (!code) return ''
    if (code === 'range') {
      const unit = field === 'heightCm' ? units.height : field === 'weightKg' ? units.weight : field === 'waistCm' ? units.waist : null
      const lim = field === 'age' ? rangeFor('age') : rangeFor(field, unit)
      return t('prakriti.validation.range', lim)
    }
    if (code === 'underAge') return t('prakriti.validation.underAge')
    if (code === 'tooLong') return t('prakriti.validation.tooLong', { max: 40 })
    return t('prakriti.validation.required')
  }

  const opts = (list_) => list_.map((o) => ({ value: o.value, label: tx(o, lang), hint: o.hint ? tx(o.hint, lang) : undefined }))

  /* ───────────── screens ───────────── */

  const inputProps = { hRef: headingRef, onSubmit: cont, continueLabel: t('prakriti.flow.continue'), skipLabel: t('prakriti.flow.skip') }

  const renderScreen = () => {
    switch (current) {
      case 'name':
        return (
          <InputScreen
            {...inputProps}
            title={t('prakriti.flow.namePrompt')}
            onSkip={() => {
              const f = set({ profileName: '' })
              advanceFrom('name', f)
            }}
          >
            <div>
              <label htmlFor="pr-name" className="d2-label">
                {t('prakriti.about.profileName')}
              </label>
              <input
                id="pr-name"
                type="text"
                maxLength={40}
                autoComplete="off"
                value={form.profileName}
                onChange={(e) => set({ profileName: e.target.value })}
                aria-invalid={!!err.profileName || undefined}
                aria-describedby={describedBy('pr-name-help', err.profileName && 'pr-name-error')}
                className={inputCls(err.profileName)}
              />
              <p id="pr-name-help" className="text-sm d2-muted mt-1.5">
                {t('prakriti.about.profileNameHelp')}
              </p>
              <FieldError id="pr-name-error">{msg('profileName', err.profileName)}</FieldError>
            </div>
          </InputScreen>
        )

      case 'age': {
        const underAge = err.age === 'underAge'
        return (
          <InputScreen {...inputProps} title={t('prakriti.flow.agePrompt')} disabled={underAge}>
            <div className="max-w-[12rem]">
              <label htmlFor="pr-age" className="d2-label">
                {t('prakriti.about.age')} <span className="font-normal d2-muted">({t('prakriti.about.ageHelp')})</span>
              </label>
              <input
                id="pr-age"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.age}
                onChange={(e) => {
                  set({ age: sanitizeInt(e.target.value) })
                  if (showErr) setShowErr(false)
                }}
                aria-invalid={!!err.age || undefined}
                aria-describedby={err.age ? 'pr-age-error' : undefined}
                className={inputCls(err.age)}
              />
              <FieldError id="pr-age-error">{msg('age', err.age)}</FieldError>
            </div>
            {underAge && (
              <div role="alert" className="border-2 border-red-700 bg-red-50 rounded-xl p-4 flex gap-3">
                <ShieldAlert size={26} aria-hidden="true" className="text-red-700 shrink-0" />
                <div>
                  <h3 className="font-bold text-lg text-red-800">{t('prakriti.about.underAgeTitle')}</h3>
                  <p className="text-ink mt-1">{t('prakriti.about.underAgeText')}</p>
                </div>
              </div>
            )}
          </InputScreen>
        )
      }

      case 'sex':
        return (
          <ChoiceScreen
            hRef={headingRef}
            name="pr-sex"
            title={t('prakriti.flow.sexPrompt')}
            help={`${t('prakriti.about.sexHelp')} ${t('prakriti.flow.tapHint')}`}
            options={[
              { value: 'male', label: t('prakriti.about.male') },
              { value: 'female', label: t('prakriti.about.female') },
            ]}
            cols="grid-cols-2"
            value={form.sex || null}
            onSelect={choose((f, v) => ({ ...f, sex: v, pregnantOrBreastfeeding: v === 'female' ? f.pregnantOrBreastfeeding : null }))}
          />
        )

      case 'body': {
        const heightErr = msg('heightCm', err.heightCm)
        const weightErr = msg('weightKg', err.weightKg)
        return (
          <InputScreen {...inputProps} title={t('prakriti.flow.bodyPrompt')}>
            <div role="group" aria-labelledby="pr-height-label">
              <div className="flex items-end justify-between gap-3 mb-1.5">
                <span id="pr-height-label" className="d2-label !mb-0">
                  {t('prakriti.about.height')}
                </span>
                <UnitToggle
                  name="pr-height-unit"
                  label={t('prakriti.about.height')}
                  value={units.height}
                  onChange={setHeightUnit}
                  options={[
                    { value: 'cm', label: t('prakriti.about.heightUnits.cm') },
                    { value: 'ftIn', label: t('prakriti.about.heightUnits.ftIn') },
                  ]}
                />
              </div>
              {units.height === 'cm' ? (
                <div className="flex items-center gap-2">
                  <input
                    id="pr-height"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-label={`${t('prakriti.about.height')} (${t('prakriti.about.heightUnits.cm')})`}
                    value={form.heightCm}
                    onChange={(e) => set({ heightCm: sanitizeDecimal(e.target.value) })}
                    aria-invalid={!!heightErr || undefined}
                    aria-describedby={heightErr ? 'pr-height-error' : undefined}
                    className={inputCls(heightErr)}
                  />
                  <span className="font-bold w-10">{t('prakriti.about.heightUnits.cm')}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    id="pr-ft"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`${t('prakriti.about.height')} (${t('prakriti.about.feet')})`}
                    value={units.ft}
                    onChange={(e) => setFtIn({ ft: sanitizeInt(e.target.value).slice(0, 1) })}
                    aria-invalid={!!heightErr || undefined}
                    aria-describedby={heightErr ? 'pr-height-error' : undefined}
                    className={inputCls(heightErr)}
                  />
                  <span className="font-bold">{t('prakriti.about.feet')}</span>
                  <input
                    id="pr-in"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`${t('prakriti.about.height')} (${t('prakriti.about.inches')})`}
                    value={units.inch}
                    onChange={(e) => setFtIn({ inch: sanitizeInt(e.target.value).slice(0, 2) })}
                    aria-invalid={!!heightErr || undefined}
                    aria-describedby={heightErr ? 'pr-height-error' : undefined}
                    className={inputCls(heightErr)}
                  />
                  <span className="font-bold">{t('prakriti.about.inches')}</span>
                </div>
              )}
              <FieldError id="pr-height-error">{heightErr}</FieldError>
            </div>

            <div role="group" aria-labelledby="pr-weight-label">
              <div className="flex items-end justify-between gap-3 mb-1.5">
                <span id="pr-weight-label" className="d2-label !mb-0">
                  {t('prakriti.about.weight')}
                </span>
                <UnitToggle
                  name="pr-weight-unit"
                  label={t('prakriti.about.weight')}
                  value={units.weight}
                  onChange={setWeightUnit}
                  options={[
                    { value: 'kg', label: t('prakriti.about.weightUnits.kg') },
                    { value: 'lbs', label: t('prakriti.about.weightUnits.lbs') },
                  ]}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="pr-weight"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={`${t('prakriti.about.weight')} (${t(`prakriti.about.weightUnits.${units.weight}`)})`}
                  value={units.weight === 'kg' ? form.weightKg : units.lbs}
                  onChange={(e) => {
                    const v = sanitizeDecimal(e.target.value)
                    if (units.weight === 'kg') set({ weightKg: v })
                    else update((f) => ({ ...f, weightKg: lbsToKg(v), units: { ...f.units, lbs: v } }))
                  }}
                  aria-invalid={!!weightErr || undefined}
                  aria-describedby={weightErr ? 'pr-weight-error' : undefined}
                  className={inputCls(weightErr)}
                />
                <span className="font-bold w-10">{t(`prakriti.about.weightUnits.${units.weight}`)}</span>
              </div>
              <FieldError id="pr-weight-error">{weightErr}</FieldError>
            </div>
          </InputScreen>
        )
      }

      case 'activity':
      case 'goal':
      case 'diet': {
        const list_ = { activity: ACTIVITY_LEVELS, goal: GOALS, diet: DIETS }[current]
        return (
          <ChoiceScreen
            hRef={headingRef}
            name={`pr-${current}`}
            title={t(`prakriti.about.${current}`)}
            options={opts(list_)}
            value={form[current] || null}
            onSelect={choose((f, v) => ({ ...f, [current]: v }))}
          />
        )
      }

      case 'pregnant':
        return (
          <ChoiceScreen
            hRef={headingRef}
            name="pr-pregnant"
            title={t('prakriti.about.pregnant')}
            help={t('prakriti.about.screeningIntro')}
            options={[
              { value: 'yes', label: t('prakriti.about.yes') },
              { value: 'no', label: t('prakriti.about.no') },
            ]}
            cols="grid-cols-2"
            value={form.pregnantOrBreastfeeding === true ? 'yes' : form.pregnantOrBreastfeeding === false ? 'no' : null}
            onSelect={choose((f, v) => ({ ...f, pregnantOrBreastfeeding: v === 'yes' }))}
          />
        )

      case 'conditions': {
        const items = [...CONDITIONS.map((c) => ({ value: c.value, label: tx(c, lang) })), { value: '__none', label: t('prakriti.about.noneOfThese') }]
        return (
          <InputScreen {...inputProps} title={t('prakriti.about.conditions')} help={t('prakriti.about.conditionsHelp')}>
            <div className="flex flex-col gap-2.5" role="group" aria-describedby={err.conditions ? 'pr-cond-error' : undefined}>
              {items.map((c) => {
                const isNone = c.value === '__none'
                const checked = isNone ? form.conditionsNone : form.conditions.includes(c.value)
                return (
                  <label
                    key={c.value}
                    className={`flex items-center gap-3.5 min-h-[56px] cursor-pointer select-none rounded-2xl border-2 px-4 py-3 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-haldi has-[:focus-visible]:ring-offset-2 ${
                      checked ? 'border-ink bg-haldi-light' : `${err.conditions ? 'border-red-500' : 'border-ink/20'} bg-white hover:border-ink`
                    } ${isNone ? 'mt-1.5' : ''}`}
                  >
                    <input
                      type="checkbox"
                      name="pr-conditions"
                      checked={checked}
                      aria-invalid={!!err.conditions || undefined}
                      onChange={(e) => (isNone ? setNone(e.target.checked) : toggleCondition(c.value, e.target.checked))}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 shrink-0 rounded-md border-2 inline-flex items-center justify-center ${checked ? 'border-ink bg-ink text-white' : 'border-ink/40 bg-white'}`}
                    >
                      {checked && <Check size={16} strokeWidth={3} />}
                    </span>
                    <span className="font-bold text-[17px] text-ink leading-snug">{c.label}</span>
                  </label>
                )
              })}
            </div>
            <FieldError id="pr-cond-error">{msg('conditions', err.conditions)}</FieldError>
          </InputScreen>
        )
      }

      case 'waist': {
        const waistErr = msg('waistCm', err.waistCm)
        const unitLabel = units.waist === 'cm' ? t('prakriti.about.heightUnits.cm') : t('prakriti.about.inches')
        return (
          <InputScreen
            {...inputProps}
            title={t('prakriti.flow.waistPrompt')}
            help={t('prakriti.about.waistHelp')}
            onSkip={() => {
              const f = update((x) => ({ ...x, waistCm: '', units: { ...x.units, waistIn: '' } }))
              advanceFrom('waist', f)
            }}
          >
            <div role="group" aria-labelledby="pr-waist-label">
              <div className="flex items-end justify-between gap-3 mb-1.5">
                <span id="pr-waist-label" className="d2-label !mb-0">
                  {t('prakriti.about.waist')}
                </span>
                <UnitToggle
                  name="pr-waist-unit"
                  label={t('prakriti.about.waist')}
                  value={units.waist}
                  onChange={setWaistUnit}
                  options={[
                    { value: 'cm', label: t('prakriti.about.heightUnits.cm') },
                    { value: 'in', label: t('prakriti.about.inches') },
                  ]}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="pr-waist"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={`${t('prakriti.about.waist')} (${unitLabel})`}
                  value={units.waist === 'cm' ? form.waistCm ?? '' : units.waistIn}
                  onChange={(e) => {
                    const v = sanitizeDecimal(e.target.value)
                    if (units.waist === 'cm') set({ waistCm: v })
                    else update((f) => ({ ...f, waistCm: inToCm(v), units: { ...f.units, waistIn: v } }))
                  }}
                  aria-invalid={!!waistErr || undefined}
                  aria-describedby={describedBy('pr-waist-tip', waistErr && 'pr-waist-error')}
                  className={inputCls(waistErr)}
                />
                <span className="font-bold w-10">{unitLabel}</span>
              </div>
              <FieldError id="pr-waist-error">{waistErr}</FieldError>
              <p id="pr-waist-tip" className="text-sm text-ink mt-3 bg-haldi-light/60 border border-ink/15 rounded-lg px-3 py-2">
                {t('prakriti.about.waistTip')}
              </p>
            </div>
          </InputScreen>
        )
      }

      case 'finish':
        return (
          <div className="flex flex-col gap-5">
            <CheckCircle2 size={44} aria-hidden="true" className="text-emerald-700" />
            <Heading hRef={headingRef}>{t('prakriti.flow.finishTitle')}</Heading>
            <p className="d2-lead">{t('prakriti.flow.finishText')}</p>
            <ul className="flex flex-col gap-2.5">
              {['prakriti', 'vikriti', 'body', 'plan'].map((k) => (
                <li key={k} className="flex gap-2.5 items-start text-ink font-semibold">
                  <Sparkles size={18} aria-hidden="true" className="text-emerald-700 shrink-0 mt-1" />
                  {t(`prakriti.home.whatYouGet.${k}`)}
                </li>
              ))}
            </ul>
            {authLoading ? (
              <p role="status" className="flex items-center gap-2 d2-muted font-semibold">
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                {t('prakriti.cloud.checkingLogin')}
              </p>
            ) : !user ? (
              /* Gate: account first, then the report */
              <div className="border-2 border-ink rounded-xl bg-haldi-light p-4 md:p-5 flex flex-col gap-3 mt-2">
                <p className="font-bold text-ink text-lg">{t('prakriti.cloud.gateTitle')}</p>
                <p className="text-ink">{t('prakriti.cloud.gateText')}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => setAuthView('signup')} className="d2-btn-dark w-full min-h-[56px] !text-lg">
                    <UserPlus size={20} aria-hidden="true" />
                    {t('prakriti.cloud.signUp')}
                  </button>
                  <button type="button" onClick={() => setAuthView('login')} className="d2-btn-outline w-full min-h-[56px] !text-lg bg-white">
                    <LogIn size={20} aria-hidden="true" />
                    {t('prakriti.cloud.logIn')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 mt-2">
                <p className="text-sm d2-muted">
                  {t('prakriti.cloud.loggedInAs', { name: profile?.full_name || user.email || '' })}
                </p>
                <label className="flex gap-3 items-start cursor-pointer rounded-xl border-2 border-ink bg-white p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-haldi">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked)
                      if (e.target.checked) setFinishError('')
                    }}
                    aria-describedby={finishError ? 'pr-finish-error' : undefined}
                    className="mt-1 w-5 h-5 shrink-0 accent-emerald-700"
                  />
                  <span className="text-ink leading-snug">{t('prakriti.cloud.consentLabel')}</span>
                </label>
                <button
                  type="button"
                  onClick={finish}
                  disabled={!consent || saving}
                  aria-disabled={!consent || saving}
                  className="d2-btn-haldi border-2 border-ink w-full min-h-[60px] !text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <Loader2 size={20} className="animate-spin" aria-hidden="true" />
                      {t('prakriti.cloud.saving')}
                    </>
                  ) : (
                    <>
                      {t('prakriti.nav.seeReport')}
                      <ArrowRight size={20} aria-hidden="true" />
                    </>
                  )}
                </button>
                {cloudError && !saving && (
                  <div role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 flex flex-col gap-2">
                    <p className="font-bold text-red-800 flex items-center gap-2">
                      <AlertCircle size={18} aria-hidden="true" className="shrink-0" />
                      {t('prakriti.cloud.saveFailedTitle')}
                    </p>
                    <p className="text-ink">{t(`prakriti.cloud.errors.${cloudError}`, { defaultValue: t('prakriti.cloud.errors.generic') })}</p>
                    <button type="button" onClick={finish} className="d2-btn-outline self-start bg-white min-h-[44px]">
                      <RotateCcw size={16} aria-hidden="true" />
                      {t('prakriti.cloud.tryAgain')}
                    </button>
                  </div>
                )}
              </div>
            )}
            {finishError && <FieldError id="pr-finish-error">{finishError}</FieldError>}
            <div className="border-t-2 border-ink/10 pt-4">
              <p className="text-sm d2-muted mb-2">{t('prakriti.flow.editAnswers')}</p>
              <div className="flex flex-wrap gap-2">
                {[
                  ['about', 'name'],
                  ['nature', `p:${PRAKRITI_ORDER[0]}`],
                  ['recent', `v:${VIKRITI_QUESTIONS[0].id}`],
                ].map(([key, to]) => {
                  const label = t(`prakriti.flow.sections.${key}`)
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => go(to, 'back')}
                      aria-label={t('prakriti.flow.editSection', { section: label })}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full border-2 border-ink/25 bg-white text-sm font-bold text-ink hover:border-ink"
                    >
                      <Pencil size={14} aria-hidden="true" />
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )

      default: {
        if (current.startsWith('p:')) {
          const q = P_BY_ID[current.slice(2)]
          return (
            <ChoiceScreen
            hRef={headingRef}
              name={q.id}
              title={tx(q.prompt, lang)}
              frame={t('prakriti.flow.natureFrame')}
              help={current === `p:${PRAKRITI_ORDER[0]}` ? t('prakriti.flow.tapHint') : undefined}
              options={[
                ...shuffledOptions(q).map((o) => ({ value: o.value, label: tx(o, lang) })),
                // Always last. Where a healthy person would have nothing to pick (stomach, skin…), this is a
                // plain "Normal — no trouble" answer; elsewhere "a bit of all three". Both score as 'M'.
                q.normal
                  ? { value: 'M', label: tx(q.normal, lang) }
                  : { value: 'M', label: t('prakriti.flow.mixedOption'), muted: true },
              ]}
              value={form.prakritiAnswers[q.id]}
              onSelect={choose((f, v) => ({ ...f, prakritiAnswers: { ...f.prakritiAnswers, [q.id]: v } }))}
            />
          )
        }
        const q = V_BY_ID[current.slice(2)]
        return (
          <ChoiceScreen
            hRef={headingRef}
            name={q.id}
            title={tx(q.prompt, lang)}
            area={tx(q.area, lang)}
            frame={t('prakriti.flow.recentFrame')}
            options={q.options.map((o) => ({ value: o.value, label: tx(o, lang) }))}
            value={form.vikritiAnswers[q.id]}
            onSelect={choose((f, v) => ({ ...f, vikritiAnswers: { ...f.vikritiAnswers, [q.id]: v } }))}
          />
        )
      }
    }
  }

  const isChoice = !['name', 'age', 'body', 'conditions', 'waist', 'finish'].includes(current)
  const canSkipAhead = isChoice && isComplete(current, form)
  const liveText = current === 'finish' ? t('prakriti.flow.finishTitle') : t('prakriti.flow.liveQuestion', { n: questionNo, section: sectionLabel })
  const anim = dir
    ? `motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300 ${
        dir === 'fwd' ? 'motion-safe:slide-in-from-right-6' : 'motion-safe:slide-in-from-left-6'
      }`
    : ''

  return (
    <div className="bg-paper text-ink min-h-screen">
      {/* Compact header so the question starts above the fold on phones */}
      <section className="bg-paper border-b-2 border-ink pt-[4.75rem] md:pt-28 pb-3 md:pb-4 d2-x">
        <div className="d2-form-col max-w-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-ink text-[1.3rem] md:text-3xl leading-none">{t('prakriti.home.title')}</h1>
            <button
              type="button"
              onClick={saveAndExit}
              className="min-h-[44px] px-1 text-sm font-bold text-ink underline underline-offset-4 decoration-2 hover:text-emerald-800"
            >
              {t('prakriti.nav.saveAndExit')}
            </button>
          </div>
          <QuizProgress
            section={sectionLabel}
            questionText={current === 'finish' ? undefined : t('prakriti.flow.question', { n: questionNo })}
            percent={percent}
            percentText={t('prakriti.progress.percent', { percent })}
          />
        </div>
      </section>

      <section className="d2-x pt-2 pb-12 md:pt-4 md:pb-20">
        <div className="d2-form-col max-w-2xl">
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {liveText}
          </p>

          {/* Back / Next row */}
          <div className="flex items-center justify-between min-h-[44px] mb-1">
            {idx > 0 ? (
              <button type="button" onClick={back} className="inline-flex items-center gap-1.5 min-h-[44px] pr-3 text-sm font-bold text-ink/75 hover:text-ink">
                <ArrowLeft size={16} aria-hidden="true" />
                {t('prakriti.nav.back')}
              </button>
            ) : (
              <Link to="/prakriti" className="inline-flex items-center gap-1.5 min-h-[44px] pr-3 text-sm font-bold text-ink/75 hover:text-ink">
                <ArrowLeft size={16} aria-hidden="true" />
                {t('prakriti.nav.back')}
              </Link>
            )}
            {canSkipAhead && (
              <button
                type="button"
                onClick={() => advanceFrom(current, formRef.current)}
                className="inline-flex items-center gap-1.5 min-h-[44px] pl-3 text-sm font-bold text-ink/75 hover:text-ink"
              >
                {t('prakriti.nav.next')}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          {idx === 0 && <SaveProgressHint onLogin={() => setAuthView('login')} className="mb-2" />}

          {skipNote > 0 && current.startsWith('v:') && (
            <p role="status" className="mb-4 flex gap-2.5 items-start rounded-xl border-2 border-emerald-700 bg-emerald-50 px-4 py-3 text-ink font-semibold">
              <Sparkles size={18} aria-hidden="true" className="text-emerald-700 shrink-0 mt-0.5" />
              {t('prakriti.flow.skippedNote', { count: skipNote })}
            </p>
          )}

          <div key={current} className={anim}>
            {renderScreen()}
          </div>
        </div>
      </section>
      <AuthModal key={authView ?? 'closed'} isOpen={!!authView} initialView={authView ?? 'login'} onClose={() => setAuthView(null)} />
    </div>
  )
}

export default PrakritiAssess
