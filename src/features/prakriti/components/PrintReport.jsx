// Printable / "Save as PDF" layout of a Prakriti Check report: a compact 2-page A4 document.
// Hidden on screen (print.css); in print it replaces the screen report.
import React from 'react'
import { useTranslation } from 'react-i18next'
import { NOTES } from '../content/recommendations'
import { conditionLabel, formatDate, formatNumber, itemText, langOf } from '../uiHelpers'
import '../print.css'

const DOSHAS = ['V', 'P', 'K']
const DHATUS = ['meda', 'mamsa', 'asthi', 'rasa']
const VIKRITI_MAX = 6

/** CSS string literal (for `content:` in the injected @page rules). */
const cssString = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ')}"`

const List = ({ ids, lang, empty, variant = '' }) =>
  ids.length === 0 ? (
    <p className="pr-small">{empty}</p>
  ) : (
    <ul className={`pr-list ${variant}`}>
      {ids.map((id) => (
        <li key={id}>{itemText(id, lang)}</li>
      ))}
    </ul>
  )

const Cell = ({ k, v, s }) => (
  <div className="pr-cell">
    <p className="pr-k">{k}</p>
    <p className="pr-v">{v}</p>
    {s && <p className="pr-s">{s}</p>}
  </div>
)

/** @param {{report: any}} props */
const PrintReport = ({ report }) => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const { body, prakriti, vikriti, dhatu, agni, sharira, safety, plan, input = {} } = report
  const R = (k, o) => t(`prakriti.report.${k}`, o)
  const n = (v, dp) => formatNumber(v, lang, dp)

  const typeName = R(`prakritiTypes.${prakriti.type}.name`)
  const doshaName = (d) => R(`doshas.${d}`)
  const aggravatedNames = (vikriti.aggravated ?? []).map(doshaName).join(', ')
  const date = formatDate(report.createdAt, lang)
  const ct = body.calorieTarget
  const empty = R('plan.empty')

  const flagText = (id) =>
    id.startsWith('condition:')
      ? R('safety.redFlags.condition', { condition: conditionLabel(id.slice('condition:'.length), lang) })
      : R(`safety.redFlags.${id}`)

  const profileBits = []
  if (input.age && input.sex && input.heightCm && input.weightKg) {
    profileBits.push(
      R('print.profile', {
        age: input.age,
        sex: t(`prakriti.about.${input.sex}`),
        height: n(Number(input.heightCm), 0),
        weight: n(Number(input.weightKg)),
      }),
    )
  }
  if (input.waistCm) profileBits.push(R('print.waist', { waist: n(Number(input.waistCm), 0) }))

  // Page setup + repeating footer (page margin boxes, Chrome 131+). Injected only while this page is mounted.
  const pageCss = `@page {
  size: A4;
  margin: 12mm 12mm 14mm;
  @bottom-left {
    content: ${cssString(`${R('print.clinicName')} · ${R('print.footer')}`)};
    font-family: Mukta, 'Noto Sans Devanagari', sans-serif; font-size: 7.5pt; color: #4a453d;
    vertical-align: middle; width: 82%;
  }
  @bottom-right {
    content: ${cssString(`${R('print.page')} `)} counter(page) " / " counter(pages);
    font-family: Mukta, 'Noto Sans Devanagari', sans-serif; font-size: 7.5pt; color: #4a453d;
    vertical-align: middle;
  }
}`

  // Page 1 has roughly 30 mm to spare (Hindi, typical report). Estimate the extra height of the
  // optional blocks; if they would not fit, the Dhatu table moves to page 2 (above the plan),
  // so the report stays at 2 pages instead of breaking onto a third.
  const extraMm =
    (safety.redFlags.length > 0 ? 18 + 5 * safety.redFlags.length : 0) +
    (safety.cautions.includes('age65') ? 10 : 0) +
    (ct.blocked ? 10 : 0) +
    (dhatu.thinFat ? 8 : 0)
  const dhatuOnPage2 = extraMm > 30

  const runHead = (
    <div className="pr-runhead">
      <span>
        <strong>{R('print.clinicName')}</strong> · {R('print.title')}
      </span>
      <span>
        {input.profileName ? `${input.profileName} · ` : ''}
        {date}
      </span>
    </div>
  )

  const hasSafety =safety.redFlags.length > 0 || safety.cautions.includes('age65')

  return (
    <div className="pr-print" lang={lang}>
      <style media="print">{pageCss}</style>

      {/* ── Page 1 ── */}
      <div className="pr-head pr-block">
        <img className="pr-logo" src="/images/SMAC_logo.webp" alt="" />
        <div className="pr-clinic">
          <p className="pr-clinic-name">{R('print.clinicName')}</p>
          <p className="pr-clinic-sub">{R('print.clinicAddress')}</p>
        </div>
        <div className="pr-meta">
          <h1 className="pr-title">{R('print.title')}</h1>
          {input.profileName && (
            <p className="pr-meta-line">
              {R('print.name')}: <span className="pr-b">{input.profileName}</span>
            </p>
          )}
          <p className="pr-meta-line">
            {R('print.date')}: <span className="pr-b">{date}</span>
          </p>
          <span className="pr-tag">{R('print.notDiagnosis')}</span>
        </div>
      </div>
      {profileBits.length > 0 && <p className="pr-profile">{profileBits.join(' · ')}</p>}

      {hasSafety && (
        <div className="pr-block">
          {safety.redFlags.length > 0 && (
            <section className="pr-safety">
              <h2 className="pr-safety-title">{R('safety.bannerTitle')}</h2>
              <p>{R('safety.bannerText')}</p>
              <ul>
                {safety.redFlags.map((id) => (
                  <li key={id}>{flagText(id)}</li>
                ))}
              </ul>
            </section>
          )}
          {safety.cautions.includes('age65') && <p className="pr-caution">{R('safety.age65')}</p>}
        </div>
      )}

      {/* Summary */}
      <section className="pr-sec pr-block">
        <h2 className="pr-h2">{R('sections.summary')}</h2>
        <div className="pr-summary">
          <div className="pr-box pr-box--key">
            <p className="pr-label">{R('sections.prakriti')}</p>
            <p className="pr-value pr-value--big">{typeName}</p>
            <p className="pr-small">{R(`prakritiTypes.${prakriti.type}.desc`)}</p>
            {prakriti.adaptive && Number.isFinite(prakriti.answeredCount) && (
              <p className="pr-small">
                {R('adaptiveNote', { answered: prakriti.answeredCount, total: prakriti.answeredCount + (prakriti.skippedCount ?? 0) })}
              </p>
            )}
          </div>
          <div className="pr-box">
            <p className="pr-label">{R('sections.vikriti')}</p>
            {vikriti.sama ? (
              <>
                <p className="pr-value">{R('vikriti.samaTitle')}</p>
                <p className="pr-small">{R('vikriti.samaText')}</p>
              </>
            ) : (
              <>
                <p className="pr-value">{aggravatedNames}</p>
                <p className="pr-small">{R('vikriti.aggravatedText', { doshas: aggravatedNames })}</p>
              </>
            )}
          </div>
          <div className="pr-box">
            <p className="pr-label">{R('agni.title')}</p>
            <p className="pr-value">{R(`agni.types.${agni}.name`)}</p>
            <p className="pr-small">{R(`agni.types.${agni}.desc`)}</p>
          </div>
          <div className="pr-box">
            <p className="pr-label">{R('sharira.title')}</p>
            <p className="pr-value">{R(`sharira.types.${sharira}.name`)}</p>
            <p className="pr-small">{R(`sharira.types.${sharira}.desc`)}</p>
          </div>
        </div>
      </section>

      {/* Dosha table */}
      <section className="pr-sec pr-block">
        <h2 className="pr-h2">
          {R('compare.prakriti')} · {R('compare.vikriti')}
        </h2>
        <table className="pr-table">
          <thead>
            <tr>
              <th style={{ width: '16%' }}>{R('print.dosha')}</th>
              <th style={{ width: '34%' }}>{R('compare.prakriti')}</th>
              <th style={{ width: '32%' }}>{R('compare.vikriti')}</th>
              <th>{R('print.status')}</th>
            </tr>
          </thead>
          <tbody>
            {DOSHAS.map((d) => {
              const p = prakriti.pct?.[d] ?? 0
              const c = vikriti.counts?.[d] ?? 0
              const st = vikriti.status?.[d] ?? 'normal'
              return (
                <tr key={d}>
                  <td className="pr-b">{doshaName(d)}</td>
                  <td>
                    <span className="pr-bar" aria-hidden="true">
                      <span style={{ width: `${p}%` }} />
                    </span>
                    <span className="pr-num">{p}%</span>
                  </td>
                  <td>
                    <span className="pr-dots" aria-hidden="true">
                      {Array.from({ length: VIKRITI_MAX }, (_, i) => (
                        <span key={i} className={i < c ? 'on' : ''} />
                      ))}
                    </span>
                    <span className="pr-num">
                      {c}/{VIKRITI_MAX}
                    </span>
                  </td>
                  <td className={`pr-status pr-status--${st}`}>{R(`vikriti.status.${st}`)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="pr-small pr-note">{R('compare.vikritiNote')}</p>
      </section>

      {/* Body estimates */}
      <section className="pr-sec pr-block">
        <h2 className="pr-h2">
          {R('sections.body')}
        </h2>
        <div className="pr-grid3">
          <Cell
            k={R('metrics.bmi')}
            v={n(body.bmi)}
            s={`${R('bmiScale.asian')}: ${R(`bmiBands.${body.bmiAsian}`)} · ${R('bmiScale.who')}: ${R(`bmiBands.${body.bmiWho}`)}`}
          />
          <Cell
            k={R('metrics.bodyFat')}
            v={R('metrics.percent', { value: n(body.bodyFat.value) })}
            s={`${R('metrics.bodyFatRange', { low: n(body.bodyFat.low), high: n(body.bodyFat.high) })} · ${R(`bfBands.${body.bodyFat.band}`)}`}
          />
          <Cell k={R('metrics.healthyWeight')} v={R('metrics.healthyWeightRange', { min: n(body.healthyWeight.min), max: n(body.healthyWeight.max) })} />
          <Cell k={R('metrics.lbm')} v={R('metrics.kg', { value: n(body.lbmKg) })} />
          <Cell k={R('metrics.fatMass')} v={R('metrics.kg', { value: n(body.fatMassKg) })} />
          <Cell k={R('metrics.ffmi')} v={n(body.ffmi)} />
          <Cell k={R('metrics.bmr')} v={R('metrics.kcal', { value: n(body.bmr, 0) })} />
          <Cell k={R('metrics.tdee')} v={R('metrics.kcal', { value: n(body.tdee, 0) })} />
          {body.waistRatio ? (
            <Cell k={R('metrics.waistRatio')} v={n(body.waistRatio.value, 2)} s={R(`waistBands.${body.waistRatio.band}`)} />
          ) : (
            <div className="pr-cell" />
          )}
        </div>

        <div className="pr-calorie">
          <div className="pr-calorie-main">
            <p className="pr-label">{R('calorie.title')}</p>
            <p className="pr-calorie-kcal">{R('calorie.perDay', { kcal: n(ct.kcal, 0) })}</p>
            <p className="pr-small">{R(`calorie.goals.${body.calorieTarget?.blocked ? "maintain" : input.goal}`, { defaultValue: '' })}</p>
          </div>
          {ct.blocked ? (
            <div className="pr-calorie-note">
              <p className="pr-b">{R('calorie.blockedTitle')}</p>
              {ct.reason && <p>{itemText(ct.reason, lang)}</p>}
              <p>{R('calorie.blockedText')}</p>
            </div>
          ) : (
            ct.note && <p className="pr-calorie-note">{itemText(ct.note, lang)}</p>
          )}
        </div>
        <p className="pr-small pr-note">
          {R('print.estimatesNote')} {itemText(NOTES.bfEstimate, lang)}
        </p>
      </section>

      {/* Dhatu (moves to page 2 when the safety box leaves no room on page 1) */}
      <section className={dhatuOnPage2 ? 'pr-page2 pr-block' : 'pr-sec pr-block'}>
        {dhatuOnPage2 && runHead}
        <h2 className="pr-h2">{R('print.dhatuTitle')}</h2>
        <table className="pr-table">
          <thead>
            <tr>
              <th style={{ width: '30%' }}>{R('print.dhatuCol')}</th>
              <th style={{ width: '14%' }}>{R('print.status')}</th>
              <th>{R('print.noteCol')}</th>
            </tr>
          </thead>
          <tbody>
            {DHATUS.map((d) => (
              <tr key={d}>
                <td className="pr-b">{R(`dhatu.names.${d}`)}</td>
                <td className={`pr-status pr-status--${dhatu[d]}`}>{R(`dhatu.status.${dhatu[d]}`)}</td>
                <td>{R(`dhatu.${d}.${dhatu[d]}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {dhatu.thinFat && <p className="pr-callout">{R('dhatu.thinFat')}</p>}
      </section>

      {/* ── Page 2: plan ── */}
      <section className={dhatuOnPage2 ? 'pr-plan pr-sec' : 'pr-plan pr-page2'}>
        {!dhatuOnPage2 && runHead}

        <h2 className="pr-h2">{R('sections.plan')}</h2>
        <p className="pr-focus">{R('plan.focus', { dosha: R(`plan.focusNames.${plan.focusDosha}`) })}</p>

        <div className="pr-panel pr-block">
          <h3 className="pr-h3">{R('plan.tabs.diet')}</h3>
          <div className="pr-cols3">
            <div>
              <p className="pr-label">{R('plan.tastesTitle')}</p>
              <List ids={plan.ahara.tastes} lang={lang} empty={empty} variant="pr-list--taste" />
            </div>
            <div>
              <p className="pr-label">{R('plan.favour')}</p>
              <List ids={plan.ahara.favour} lang={lang} empty={empty} />
            </div>
            <div>
              <p className="pr-label">{R('plan.limit')}</p>
              <List ids={plan.ahara.limit} lang={lang} empty={empty} variant="pr-list--limit" />
            </div>
          </div>
        </div>

        <div className="pr-cols2" style={{ marginTop: '3mm' }}>
          <div className="pr-panel pr-block">
            <h3 className="pr-h3">{R('plan.exerciseTitle')}</h3>
            <List ids={plan.vihara} lang={lang} empty={empty} />
          </div>
          <div className="pr-panel pr-block">
            <h3 className="pr-h3">{R('plan.routineTitle')}</h3>
            <List ids={plan.dinacharya} lang={lang} empty={empty} />
          </div>
        </div>

        {plan.notes.length > 0 && (
          <div className="pr-panel pr-block" style={{ marginTop: '3mm' }}>
            <h3 className="pr-h3">{R('plan.notesTitle')}</h3>
            <ul className="pr-list pr-notes">
              {plan.notes.map((id, i) => (
                <li key={id} className={i === plan.notes.length - 1 ? 'pr-closing' : undefined}>
                  {itemText(id, lang)}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pr-block">
          <p className="pr-book">{R('print.book')}</p>
          <p className="pr-small pr-disclaimer">{t('prakriti.home.disclaimer')}</p>
        </div>
      </section>
    </div>
  )
}

export default PrintReport
