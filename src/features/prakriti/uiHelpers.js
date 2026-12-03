// Small non-React helpers shared by the Prakriti Check screens.
import { ITEMS } from './content/recommendations.js'
import { CONDITIONS } from './content/questions.js'

/** 'hi' | 'en' from an i18next language code. */
export const langOf = (i18n) => (i18n?.language?.split('-')[0] === 'hi' ? 'hi' : 'en')

/** Text of an {en, hi} object in the current language. */
export const tx = (obj, lang) => (obj ? obj[lang] ?? obj.en ?? '' : '')

/** Text of a recommendation item id. Unknown ids fall back to the id itself. */
export const itemText = (id, lang) => (ITEMS[id] ? tx(ITEMS[id], lang) : id)

export const conditionLabel = (id, lang) => tx(CONDITIONS.find((c) => c.value === id), lang) || id

export const locale = (lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN')

export function formatDate(iso, lang) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatNumber(n, lang, dp = 1) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '–'
  return n.toLocaleString(locale(lang), { maximumFractionDigits: dp })
}

/** Engine limits (spec "Input model"); used for {{min}}/{{max}} in messages. */
export const LIMITS = Object.freeze({
  age: { min: 18, max: 90 },
  heightCm: { min: 120, max: 220 },
  weightKg: { min: 30, max: 200 },
  waistCm: { min: 50, max: 180 },
})

// ── Unit conversion ──
export const CM_PER_IN = 2.54
export const KG_PER_LB = 0.45359237

const r1 = (x) => Math.round(x * 10) / 10

export function ftInToCm(ft, inch) {
  const f = Number(ft || 0)
  const i = Number(inch || 0)
  if (!Number.isFinite(f) || !Number.isFinite(i) || (ft === '' && inch === '')) return ''
  return String(r1((f * 12 + i) * CM_PER_IN))
}

export function cmToFtIn(cm) {
  const n = Number(cm)
  if (cm === '' || cm == null || !Number.isFinite(n) || n <= 0) return { ft: '', inch: '' }
  const totalIn = Math.round(n / CM_PER_IN)
  return { ft: String(Math.floor(totalIn / 12)), inch: String(totalIn % 12) }
}

export const lbsToKg = (lbs) => (lbs === '' || !Number.isFinite(Number(lbs)) ? '' : String(r1(Number(lbs) * KG_PER_LB)))
export const kgToLbs = (kg) => (kg === '' || kg == null || !Number.isFinite(Number(kg)) ? '' : String(Math.round(Number(kg) / KG_PER_LB)))
export const inToCm = (inch) => (inch === '' || !Number.isFinite(Number(inch)) ? '' : String(r1(Number(inch) * CM_PER_IN)))
export const cmToIn = (cm) => (cm === '' || cm == null || !Number.isFinite(Number(cm)) ? '' : String(r1(Number(cm) / CM_PER_IN)))

/** Range shown in the unit the user is typing in. */
export function rangeFor(field, unit) {
  const { min, max } = LIMITS[field]
  if (field === 'heightCm' && unit === 'ftIn') {
    const lo = Math.ceil(min / CM_PER_IN)
    const hi = Math.floor(max / CM_PER_IN)
    return { min: `${Math.floor(lo / 12)}′${lo % 12}″`, max: `${Math.floor(hi / 12)}′${hi % 12}″` }
  }
  if (field === 'weightKg' && unit === 'lbs') return { min: Math.ceil(min / KG_PER_LB), max: Math.floor(max / KG_PER_LB) }
  if (field === 'waistCm' && unit === 'in') return { min: Math.ceil(min / CM_PER_IN), max: Math.floor(max / CM_PER_IN) }
  return { min, max }
}
