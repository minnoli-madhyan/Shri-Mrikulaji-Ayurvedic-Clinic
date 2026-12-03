// Body-composition estimates for Prakriti Check.
// Every value here is an estimate; the UI labels it as such.
//
// Judgement calls (spec silent):
// - Formulas use the unrounded BMI / LBM / BMR; only outputs are rounded.
// - Band look-ups (BMI, BF, waist ratio) use the rounded value that is shown
//   to the user, so the displayed number and its band always agree.
// - Gaps in the spec's band tables (e.g. BF 19–20 for men) are closed by
//   treating each upper bound as "below the next band's start".
// - FFMI is rounded to 1 dp; waist-to-height ratio to 2 dp.
// - fatLoss target is capped at TDEE: for very small/old bodies the floors
//   (BMR, 1200/1500) can exceed TDEE, and a fat-loss target above maintenance
//   would be nonsense.
// - bodyFat.low is never below 0.

import { NOTES } from '../content/recommendations.js'

/** @typedef {'sedentary'|'light'|'moderate'|'very'|'extra'} Activity */
/** @typedef {'maintain'|'fatLoss'|'leanMass'|'digestion'} Goal */

export const ACTIVITY_FACTORS = Object.freeze({
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
})

/** @param {number} x @param {number} dp */
export function roundTo(x, dp) {
  const f = 10 ** dp
  return Math.round((x + Math.sign(x) * Number.EPSILON) * f) / f
}

/** Round to 1 decimal place. @param {number} x */
export const round1 = (x) => roundTo(x, 1)

/** Round kcal to the nearest 10. @param {number} x */
export const roundKcal = (x) => Math.round(x / 10) * 10

/** @param {number} heightCm */
const m2 = (heightCm) => (heightCm / 100) ** 2

/** Raw BMI (kg/m²). @param {number} weightKg @param {number} heightCm */
export function calcBmi(weightKg, heightCm) {
  return weightKg / m2(heightCm)
}

/** Asian-Indian BMI band. @param {number} bmi @returns {'under'|'normal'|'overweight'|'obese1'|'obese2'} */
export function bmiAsianBand(bmi) {
  if (bmi < 18.5) return 'under'
  if (bmi < 23) return 'normal'
  if (bmi < 25) return 'overweight'
  if (bmi < 30) return 'obese1'
  return 'obese2'
}

/** WHO BMI band. @param {number} bmi @returns {'under'|'normal'|'overweight'|'obese'} */
export function bmiWhoBand(bmi) {
  if (bmi < 18.5) return 'under'
  if (bmi < 25) return 'normal'
  if (bmi < 30) return 'overweight'
  return 'obese'
}

/**
 * Deurenberg body-fat %, clamped to 3–60 (unrounded).
 * @param {number} bmi @param {number} age @param {'male'|'female'} sex
 */
export function bodyFatPercent(bmi, age, sex) {
  const raw = 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4
  return Math.min(60, Math.max(3, raw))
}

/** @param {number} bf @param {'male'|'female'} sex @returns {'veryLow'|'fit'|'acceptable'|'high'} */
export function bodyFatBand(bf, sex) {
  const [fit, acceptable, high] = sex === 'male' ? [8, 20, 25] : [15, 27, 32]
  if (bf < fit) return 'veryLow'
  if (bf < acceptable) return 'fit'
  if (bf < high) return 'acceptable'
  return 'high'
}

/** Boer lean body mass (kg, unrounded). @param {number} weightKg @param {number} heightCm @param {'male'|'female'} sex */
export function leanBodyMass(weightKg, heightCm, sex) {
  return sex === 'male'
    ? 0.407 * weightKg + 0.267 * heightCm - 19.2
    : 0.252 * weightKg + 0.473 * heightCm - 48.3
}

/** Fat-free mass index (unrounded). @param {number} lbmKg @param {number} heightCm */
export function calcFfmi(lbmKg, heightCm) {
  return lbmKg / m2(heightCm)
}

/** Mifflin-St Jeor BMR (kcal, unrounded). */
export function calcBmr(weightKg, heightCm, age, sex) {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

/** @param {number} bmr @param {Activity} activity */
export function calcTdee(bmr, activity) {
  const f = ACTIVITY_FACTORS[activity]
  if (!f) throw new Error(`Unknown activity: ${activity}`)
  return bmr * f
}

/** Healthy weight range for BMI 18.5–22.9 (kg, 1 dp). @param {number} heightCm */
export function healthyWeight(heightCm) {
  return { min: round1(18.5 * m2(heightCm)), max: round1(22.9 * m2(heightCm)) }
}

/** @param {number} ratio @returns {'ok'|'increased'|'high'} */
export function waistBand(ratio) {
  if (ratio < 0.5) return 'ok'
  if (ratio < 0.6) return 'increased'
  return 'high'
}

/**
 * Waist-to-height ratio, or null when waist is not given.
 * @param {number|null|undefined} waistCm @param {number} heightCm
 * @returns {{value:number, band:'ok'|'increased'|'high'}|null}
 */
export function waistRatio(waistCm, heightCm) {
  if (waistCm == null) return null
  const value = roundTo(waistCm / heightCm, 2)
  return { value, band: waistBand(value) }
}

/**
 * Metrics that do not depend on safety flags.
 * @param {{age:number, sex:'male'|'female', heightCm:number, weightKg:number, waistCm?:number|null, activity:Activity}} input
 */
export function computeBodyMetrics(input) {
  const { age, sex, heightCm, weightKg, waistCm, activity } = input
  const bmiRaw = calcBmi(weightKg, heightCm)
  const bmi = round1(bmiRaw)
  const bfValue = round1(bodyFatPercent(bmiRaw, age, sex))
  const lbmRaw = leanBodyMass(weightKg, heightCm, sex)
  const bmrRaw = calcBmr(weightKg, heightCm, age, sex)
  const tdeeRaw = calcTdee(bmrRaw, activity)
  return {
    bmi,
    bmiAsian: bmiAsianBand(bmi),
    bmiWho: bmiWhoBand(bmi),
    bodyFat: {
      value: bfValue,
      low: Math.max(0, round1(bfValue - 5)),
      high: round1(bfValue + 5),
      band: bodyFatBand(bfValue, sex),
    },
    lbmKg: round1(lbmRaw),
    fatMassKg: round1(weightKg - lbmRaw),
    ffmi: round1(calcFfmi(lbmRaw, heightCm)),
    bmr: roundKcal(bmrRaw),
    tdee: roundKcal(tdeeRaw),
    healthyWeight: healthyWeight(heightCm),
    waistRatio: waistRatio(waistCm, heightCm),
    // unrounded values for downstream maths (stripped from the report)
    _raw: { bmr: bmrRaw, tdee: tdeeRaw },
  }
}

/**
 * Calorie target per goal.
 * Blocked-reason priority (one reason only): pregnancy → condition → underweight → other red flag.
 * @param {{goal:Goal, sex:'male'|'female', pregnantOrBreastfeeding?:boolean, conditions?:string[]}} input
 * @param {{bmi:number, bmrRaw:number, tdeeRaw:number, redFlags:string[]}} ctx
 * @returns {{kcal:number, blocked:boolean, reason:string|null, note:string|null}}
 */
export function calorieTarget(input, { bmi, bmrRaw, tdeeRaw, redFlags }) {
  const tdee = roundKcal(tdeeRaw)
  const result = (kcal, extra = {}) => ({ kcal, blocked: false, reason: null, note: null, ...extra })

  if (input.goal === 'fatLoss') {
    const reason = fatLossBlockReason(input, bmi, redFlags)
    if (reason) return result(tdee, { blocked: true, reason })
    const floor = input.sex === 'female' ? 1200 : 1500
    const target = Math.min(tdeeRaw, Math.max(tdeeRaw - 400, bmrRaw, floor))
    return result(roundKcal(target))
  }
  if (input.goal === 'leanMass') {
    if (bmi >= 25) return result(tdee, { note: NOTES.recomposition })
    return result(roundKcal(tdeeRaw + 300))
  }
  // maintain, digestion
  return result(tdee)
}

function fatLossBlockReason(input, bmi, redFlags) {
  const b = NOTES.blocked
  if (input.sex === 'female' && input.pregnantOrBreastfeeding) return b.pregnancy
  if ((input.conditions ?? []).length > 0) return b.condition
  if (bmi < 18.5) return b.underweight
  if (redFlags.length > 0) return b.redFlag
  return null
}
