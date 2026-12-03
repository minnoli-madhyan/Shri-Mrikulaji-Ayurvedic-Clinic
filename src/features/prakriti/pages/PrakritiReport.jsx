// /prakriti/report/:id — the saved report.
// Looks on this device first; otherwise (logged in) loads it from the account — the owner's
// own report, or any report for clinic staff (RLS). Staff see a "Patient: name · phone" line.
import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, ArrowLeft, CalendarCheck, Loader2, LogIn, Printer, Trash2, UserRound } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import AuthModal from '../../../components/AuthModal'
import PageHeader from '../../../components/PageHeader'
import SafetyBanner from '../components/SafetyBanner'
import DoshaBars from '../components/DoshaBars'
import MetricCard from '../components/MetricCard'
import PlanTabs from '../components/PlanTabs'
import PrintReport from '../components/PrintReport'
import { deleteReport, getReport, isValidReport } from '../storage'
import { deleteCloudReport, getCloudReport, getReportPatient } from '../cloud'
import { NOTES } from '../content/recommendations'
import { BOOKING_NOTE_KEY } from '../bookingNote'
import { formatDate, formatNumber, itemText, langOf } from '../uiHelpers'

const BMI_TONE = { under: 'warn', normal: 'good', overweight: 'warn', obese: 'bad', obese1: 'bad', obese2: 'bad' }
const BF_TONE = { veryLow: 'warn', fit: 'good', acceptable: 'neutral', high: 'bad' }
const WAIST_TONE = { ok: 'good', increased: 'warn', high: 'bad' }
const DHATU_TONE = { kshaya: 'bg-haldi-light border-haldi-dark', sama: 'bg-emerald-100 border-emerald-700', vriddhi: 'bg-red-50 border-red-700' }

/** "Prakriti-Report-<name>-<YYYY-MM-DD>" (name part dropped when not set). */
function printFileName(report) {
  const d = new Date(report.createdAt)
  const pad = (x) => String(x).padStart(2, '0')
  const day = Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const name = (report.input?.profileName ?? '')
    .trim()
    .replace(/[\\/:*?"<>|.]+/g, '')
    .replace(/\s+/g, '-')
  return ['Prakriti-Report', name, day].filter(Boolean).join('-')
}

const SectionTitle =({ id, children }) => (
  <h2 id={id} className="d2-h2 mb-5">
    {children}
  </h2>
)

const PrakritiReport = () => {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const { user, loading: authLoading } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Fallback to router state so a report still shows if storage was unavailable.
  const stateReport = location.state?.report
  const localReport = useMemo(() => {
    const saved = getReport(id)
    if (saved) return saved
    return stateReport && stateReport.id === id ? stateReport : null
  }, [id, stateReport])

  // Not on this device → the account (owner or staff).
  const cloudKey = !localReport && user ? `${id}:${user.id}` : null
  const [cloud, setCloud] = useState({ key: null }) // { key, report, ownerId, patient, error }
  useEffect(() => {
    if (!cloudKey) return undefined
    let off = false
    const uid = cloudKey.slice(cloudKey.indexOf(':') + 1)
    ;(async () => {
      const { data, error } = await getCloudReport(id)
      let next = { key: cloudKey, report: null, ownerId: null, patient: null, error }
      if (data) {
        if (!isValidReport(data.report)) next.error = { code: 'invalid' }
        else {
          next = { ...next, report: data.report, ownerId: data.userId }
          if (data.userId !== uid) next.patient = (await getReportPatient(id)).data
        }
      }
      if (!off) setCloud(next)
    })()
    return () => {
      off = true
    }
  }, [cloudKey, id])

  const cloudReady = cloudKey !== null && cloud.key === cloudKey
  const report = localReport ?? (cloudReady ? cloud.report : null)
  const isOwnCloud = cloudReady && !!user && cloud.ownerId === user.id
  const patient = cloudReady && cloud.ownerId && user && cloud.ownerId !== user.id ? cloud.patient ?? {} : null


  // Give the saved PDF a useful file name (Chrome uses document.title), restored after printing.
  useEffect(() => {
    if (!report) return undefined
    let saved = null
    const onBefore = () => {
      saved = document.title
      document.title = printFileName(report)
    }
    const onAfter = () => {
      if (saved !== null) document.title = saved
      saved = null
    }
    window.addEventListener('beforeprint', onBefore)
    window.addEventListener('afterprint', onAfter)
    return () => {
      window.removeEventListener('beforeprint', onBefore)
      window.removeEventListener('afterprint', onAfter)
    }
  }, [report])

  if (!report && (authLoading || (cloudKey && !cloudReady))) {
    return (
      <div className="bg-paper text-ink">
        <PageHeader title={t('prakriti.report.title')}>
          <p role="status" className="flex items-center gap-2 font-semibold">
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            {t('prakriti.cloud.loadingReport')}
          </p>
        </PageHeader>
        <div className="h-16" />
      </div>
    )
  }

  if (!report && !user) {
    return (
      <div className="bg-paper text-ink">
        <PageHeader title={t('prakriti.cloud.loginToView')} subtitle={t('prakriti.cloud.loginToViewText')}>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setAuthOpen(true)} className="d2-btn-dark">
              <LogIn size={18} aria-hidden="true" />
              {t('prakriti.cloud.logIn')}
            </button>
            <Link to="/prakriti" className="d2-btn-outline">
              <ArrowLeft size={18} aria-hidden="true" />
              {t('prakriti.report.actions.back')}
            </Link>
          </div>
        </PageHeader>
        <div className="h-16" />
        <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      </div>
    )
  }

  if (!report) {
    const cloudErr = cloudReady && cloud.error && cloud.error.code !== 'notFound' ? cloud.error.code : null
    return (
      <div className="bg-paper text-ink">
        <PageHeader title={t('prakriti.report.notFound')} subtitle={t('prakriti.report.notFoundText')}>
          {cloudErr && (
            <p role="alert" className="flex items-start gap-2 font-semibold text-red-700">
              <AlertTriangle size={18} aria-hidden="true" className="shrink-0 mt-0.5" />
              {t(`prakriti.cloud.errors.${cloudErr}`, { defaultValue: t('prakriti.cloud.errors.generic') })}
            </p>
          )}
          <Link to="/prakriti" className="d2-btn-dark self-start">
            <ArrowLeft size={18} aria-hidden="true" />
            {t('prakriti.report.actions.back')}
          </Link>
        </PageHeader>
        <div className="h-16" />
      </div>
    )
  }

  const { body, prakriti, vikriti, dhatu, agni, sharira, safety, plan, input } = report
  const typeName = t(`prakriti.report.prakritiTypes.${prakriti.type}.name`)
  const doshaName = (d) => t(`prakriti.report.doshas.${d}`)
  const aggravatedNames = (vikriti.aggravated ?? []).map(doshaName).join(', ')
  const kg = (v) => t('prakriti.report.metrics.kg', { value: formatNumber(v, lang) })
  const kcal = (v) => t('prakriti.report.metrics.kcal', { value: formatNumber(v, lang, 0) })
  const estimate = t('prakriti.report.estimate')

  const bookingNote = t('prakriti.report.bookingNote', {
    type: typeName,
    vikriti: vikriti.sama || !aggravatedNames ? t('prakriti.report.bookingNoteSama') : aggravatedNames,
    bmi: formatNumber(body.bmi, 'en'),
    interpolation: { escapeValue: false },
  })

  const onBook = () => {
    try {
      sessionStorage.setItem(BOOKING_NOTE_KEY, bookingNote)
    } catch {
      /* storage unavailable: booking still works without the note */
    }
    navigate('/appointment')
  }

  // Delete: this device + the user's account copy (RLS only lets owners / admins delete).
  const canDelete = !!localReport || isOwnCloud
  const onDelete = async () => {
    if (!window.confirm(t(user ? 'prakriti.cloud.confirmDelete' : 'prakriti.report.actions.confirmDelete'))) return
    if (user) {
      setDeleting(true)
      const { error } = await deleteCloudReport(report.id)
      setDeleting(false)
      // notFound = it was only on this device (or already gone) — fine for a local report.
      if (error && !(error.code === 'notFound' && localReport)) {
        window.alert(t(`prakriti.cloud.errors.${error.code}`, { defaultValue: t('prakriti.cloud.deleteFailed') }))
        return
      }
    }
    deleteReport(report.id)
    navigate('/prakriti')
  }

  const ct = body.calorieTarget

  return (
    <>
      <div className="bg-paper text-ink prakriti-report pr-screen">
        <PageHeader badge={t('prakriti.report.selfAssessment')} title={t('prakriti.report.title')}>
          {patient && (
            <p className="inline-flex self-start items-center gap-2 text-base font-bold text-ink bg-haldi-light border-2 border-ink rounded-lg px-3 py-1.5">
              <UserRound size={18} aria-hidden="true" />
              {t('prakriti.cloud.patientLine', {
                name: patient.full_name || '—',
                phone: patient.phone || patient.email || '—',
                interpolation: { escapeValue: false },
              })}
            </p>
          )}
          <p className="text-base font-semibold text-ink flex flex-wrap gap-x-4 gap-y-1">
            <span>{t('prakriti.report.generatedOn', { date: formatDate(report.createdAt, lang) })}</span>
            {input?.profileName && <span>{t('prakriti.report.forName', { name: input.profileName })}</span>}
          </p>
        </PageHeader>

        <div className="d2-x d2-section flex flex-col gap-12 md:gap-16">
          {/* Safety first */}
          <SafetyBanner redFlags={safety.redFlags} cautions={safety.cautions} />

          {/* Summary */}
          <section aria-labelledby="rp-summary">
            <SectionTitle id="rp-summary">{t('prakriti.report.sections.summary')}</SectionTitle>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <div className="bg-emerald-700 text-white rounded-xl border-2 border-ink p-5 md:p-7 flex flex-col gap-3 print-keep">
                <p className="text-sm font-bold uppercase tracking-wider text-emerald-100">{t('prakriti.report.sections.prakriti')}</p>
                <p className="font-display text-haldi text-5xl md:text-6xl leading-none">{typeName}</p>
                <p className="text-lg text-white/95">{t(`prakriti.report.prakritiTypes.${prakriti.type}.desc`)}</p>
                <p className="mt-1 inline-flex self-start bg-haldi text-ink font-bold rounded-md px-3 py-1.5">
                  {t('prakriti.report.plan.focus', { dosha: t(`prakriti.report.plan.focusNames.${plan.focusDosha}`) })}
                </p>
              </div>
              <div className="grid gap-4">
                <div className="d2-card p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700">{t('prakriti.report.sections.vikriti')}</h3>
                  {vikriti.sama ? (
                    <>
                      <p className="font-bold text-xl mt-1">{t('prakriti.report.vikriti.samaTitle')}</p>
                      <p className="d2-muted mt-1">{t('prakriti.report.vikriti.samaText')}</p>
                    </>
                  ) : (
                    <p className="text-lg mt-1 font-semibold">{t('prakriti.report.vikriti.aggravatedText', { doshas: aggravatedNames })}</p>
                  )}
                </div>
                <div className="d2-card p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700">{t('prakriti.report.agni.title')}</h3>
                  <p className="font-bold text-xl mt-1">{t(`prakriti.report.agni.types.${agni}.name`)}</p>
                  <p className="d2-muted mt-1">{t(`prakriti.report.agni.types.${agni}.desc`)}</p>
                </div>
                <div className="d2-card p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700">{t('prakriti.report.sharira.title')}</h3>
                  <p className="font-bold text-xl mt-1">{t(`prakriti.report.sharira.types.${sharira}.name`)}</p>
                  <p className="d2-muted mt-1">{t(`prakriti.report.sharira.types.${sharira}.desc`)}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Prakriti vs Vikriti */}
          <section aria-labelledby="rp-doshas">
            <SectionTitle id="rp-doshas">
              {t('prakriti.report.compare.prakriti')} · {t('prakriti.report.compare.vikriti')}
            </SectionTitle>
            <div className="d2-card p-5 md:p-7">
              <DoshaBars pct={prakriti.pct} counts={vikriti.counts} status={vikriti.status} />
              {prakriti.adaptive && Number.isFinite(prakriti.answeredCount) && (
                <p className="mt-4 text-sm d2-muted">
                  {t('prakriti.report.adaptiveNote', { answered: prakriti.answeredCount, total: prakriti.answeredCount + (prakriti.skippedCount ?? 0) })}
                </p>
              )}
            </div>
          </section>

          {/* Body estimates */}
          <section aria-labelledby="rp-body">
            <SectionTitle id="rp-body">{t('prakriti.report.sections.body')}</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                label={t('prakriti.report.metrics.bmi')}
                value={formatNumber(body.bmi, lang)}
                estimateLabel={estimate}
                bands={[
                  { text: `${t('prakriti.report.bmiScale.asian')}: ${t(`prakriti.report.bmiBands.${body.bmiAsian}`)}`, tone: BMI_TONE[body.bmiAsian] },
                  { text: `${t('prakriti.report.bmiScale.who')}: ${t(`prakriti.report.bmiBands.${body.bmiWho}`)}`, tone: 'neutral' },
                ]}
              />
              <MetricCard
                label={t('prakriti.report.metrics.bodyFat')}
                value={t('prakriti.report.metrics.percent', { value: formatNumber(body.bodyFat.value, lang) })}
                estimateLabel={estimate}
                bands={[{ text: t(`prakriti.report.bfBands.${body.bodyFat.band}`), tone: BF_TONE[body.bodyFat.band] }]}
              >
                <span className="font-semibold text-ink">
                  {t('prakriti.report.metrics.bodyFatRange', {
                    low: formatNumber(body.bodyFat.low, lang),
                    high: formatNumber(body.bodyFat.high, lang),
                  })}
                </span>
                <span>{itemText(NOTES.bfEstimate, lang)}</span>
              </MetricCard>
              <MetricCard label={t('prakriti.report.metrics.healthyWeight')} value={t('prakriti.report.metrics.healthyWeightRange', { min: formatNumber(body.healthyWeight.min, lang), max: formatNumber(body.healthyWeight.max, lang) })} estimateLabel={estimate} />
              <MetricCard label={t('prakriti.report.metrics.lbm')} value={kg(body.lbmKg)} estimateLabel={estimate} />
              <MetricCard label={t('prakriti.report.metrics.fatMass')} value={kg(body.fatMassKg)} estimateLabel={estimate} />
              <MetricCard label={t('prakriti.report.metrics.ffmi')} value={formatNumber(body.ffmi, lang)} estimateLabel={estimate} />
              <MetricCard label={t('prakriti.report.metrics.bmr')} value={kcal(body.bmr)} estimateLabel={estimate} />
              <MetricCard label={t('prakriti.report.metrics.tdee')} value={kcal(body.tdee)} estimateLabel={estimate} />
              {body.waistRatio && (
                <MetricCard
                  label={t('prakriti.report.metrics.waistRatio')}
                  value={formatNumber(body.waistRatio.value, lang, 2)}
                  estimateLabel={estimate}
                  bands={[{ text: t(`prakriti.report.waistBands.${body.waistRatio.band}`), tone: WAIST_TONE[body.waistRatio.band] }]}
                />
              )}
            </div>

            {/* Calorie target */}
            <div className="mt-4 border-2 border-ink rounded-xl bg-white p-5 md:p-7 flex flex-col md:flex-row md:items-center gap-4 md:gap-8 break-inside-avoid">
              <div className="shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-lg text-ink">{t('prakriti.report.calorie.title')}</h3>
                  <span className="text-xs font-bold uppercase tracking-wide border border-ink/40 rounded px-1.5 py-0.5 text-[#5C564B]">{estimate}</span>
                </div>
                <p className="font-display text-5xl text-ink leading-none mt-2">{t('prakriti.report.calorie.perDay', { kcal: formatNumber(ct.kcal, lang, 0) })}</p>
                <p className="d2-muted mt-1.5">{t(`prakriti.report.calorie.goals.${body.calorieTarget?.blocked ? "maintain" : input.goal}`)}</p>
              </div>
              {ct.blocked ? (
                <div className="border-2 border-haldi-dark bg-haldi-light rounded-xl p-4 flex-1">
                  <p className="font-bold text-ink">{t('prakriti.report.calorie.blockedTitle')}</p>
                  {ct.reason && <p className="text-ink mt-1">{itemText(ct.reason, lang)}</p>}
                  <p className="text-ink mt-1">{t('prakriti.report.calorie.blockedText')}</p>
                </div>
              ) : (
                ct.note && <p className="flex-1 border-l-4 border-haldi pl-4 text-ink text-lg">{itemText(ct.note, lang)}</p>
              )}
            </div>
          </section>

          {/* Dhatu & Agni */}
          <section aria-labelledby="rp-dhatu">
            <SectionTitle id="rp-dhatu">{t('prakriti.report.sections.dhatuAgni')}</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {['meda', 'mamsa', 'asthi', 'rasa'].map((d) => (
                <div key={d} className="d2-card p-5 flex flex-col gap-2 break-inside-avoid">
                  <h3 className="font-bold text-lg text-ink leading-snug">{t(`prakriti.report.dhatu.names.${d}`)}</h3>
                  <span className={`self-start text-sm font-bold border rounded-md px-2 py-0.5 text-ink ${DHATU_TONE[dhatu[d]] ?? ''}`}>
                    {t(`prakriti.report.dhatu.status.${dhatu[d]}`)}
                  </span>
                  <p className="d2-muted">{t(`prakriti.report.dhatu.${d}.${dhatu[d]}`)}</p>
                </div>
              ))}
            </div>
            {dhatu.thinFat && <p className="mt-4 border-2 border-ink bg-haldi-light rounded-xl p-4 font-semibold text-ink">{t('prakriti.report.dhatu.thinFat')}</p>}
            <div className="mt-4 d2-card p-5 md:p-6 break-inside-avoid">
              <h3 className="font-bold text-lg text-ink">{t('prakriti.report.agni.title')}</h3>
              <p className="font-display text-3xl text-ink mt-1 leading-tight">{t(`prakriti.report.agni.types.${agni}.name`)}</p>
              <p className="d2-muted mt-1">{t(`prakriti.report.agni.types.${agni}.desc`)}</p>
            </div>
          </section>

          {/* Plan */}
          <section aria-labelledby="rp-plan">
            <SectionTitle id="rp-plan">{t('prakriti.report.sections.plan')}</SectionTitle>
            <p className="d2-lead mb-4">{t('prakriti.report.plan.focus', { dosha: t(`prakriti.report.plan.focusNames.${plan.focusDosha}`) })}</p>
            <PlanTabs plan={plan} />
            {plan.notes.length > 0 && (
              <div className="mt-6 border-2 border-ink rounded-xl bg-white p-5 md:p-6 break-inside-avoid">
                <h3 className="font-bold text-lg text-ink mb-3">{t('prakriti.report.plan.notesTitle')}</h3>
                <ul className="flex flex-col gap-2.5">
                  {plan.notes.map((n, i) => (
                    <li
                      key={n}
                      className={`flex gap-2.5 text-ink leading-snug ${i === plan.notes.length - 1 ? 'font-bold border-t-2 border-ink/10 pt-3 mt-1' : ''}`}
                    >
                      <span aria-hidden="true" className="mt-2 w-2 h-2 rounded-full bg-haldi-dark shrink-0" />
                      {itemText(n, lang)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Actions */}
          <section className="border-t-2 border-ink pt-8 flex flex-col gap-4 print:hidden" aria-label={t('prakriti.report.actions.book')}>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onBook} className="d2-btn-green">
                <CalendarCheck size={18} aria-hidden="true" />
                {t('prakriti.report.actions.book')}
              </button>
              <button type="button" onClick={() => window.print()} className="d2-btn-outline">
                <Printer size={18} aria-hidden="true" />
                {t('prakriti.report.actions.print')}
              </button>
              {canDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={deleting}
                  className="d2-btn border-2 border-red-700 text-red-800 bg-white hover:bg-red-50 disabled:opacity-50"
                >
                  {deleting ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Trash2 size={18} aria-hidden="true" />}
                  {t('prakriti.report.actions.delete')}
                </button>
              )}
            </div>
            <p className="d2-muted">{t('prakriti.report.actions.bookHint')}</p>
            <Link to="/prakriti" className="self-start min-h-[44px] inline-flex items-center gap-2 font-bold text-ink underline underline-offset-4 decoration-2">
              <ArrowLeft size={18} aria-hidden="true" />
              {t('prakriti.report.actions.back')}
            </Link>
          </section>

          <p className="text-sm d2-muted">{t('prakriti.home.disclaimer')}</p>
        </div>
      </div>
      <PrintReport report={report} />
    </>
  )
}

export default PrakritiReport
