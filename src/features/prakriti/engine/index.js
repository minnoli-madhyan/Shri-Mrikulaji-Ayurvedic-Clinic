// Prakriti Check engine entry point.
import { computeBodyMetrics, calorieTarget } from './bodyComposition.js'
import { scorePrakriti, PRAKRITI_IDS } from './prakriti.js'
import { scoreVikriti, VIKRITI_IDS } from './vikriti.js'
import { assessDhatu } from './dhatu.js'
import { assessSafety, CONDITIONS } from './safety.js'
import { buildPlan } from './plan.js'
import { isPrakritiDone, answeredPrakritiIds } from './adaptive.js'

export * from './bodyComposition.js'
export * from './prakriti.js'
export * from './vikriti.js'
export * from './dhatu.js'
export * from './safety.js'
export * from './plan.js'
export * from './adaptive.js'

export const REPORT_VERSION = 1
export const ACTIVITIES = Object.freeze(['sedentary', 'light', 'moderate', 'very', 'extra'])
export const GOALS = Object.freeze(['maintain', 'fatLoss', 'leanMass', 'digestion'])
export const DIETS = Object.freeze(['veg', 'egg', 'nonveg', 'jain'])
export const SEXES = Object.freeze(['male', 'female'])

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

/** Numeric strings (from form inputs) are accepted. */
function toNumber(v) {
  if (typeof v === 'number') return v
  if (typeof v === 'string' && v.trim() !== '') return Number(v)
  return NaN
}

/**
 * Validate an input object. Error codes per field:
 * `required` (missing), `range` (out of range / not a number / non-integer age),
 * `underAge` (age < 18), `invalid` (bad enum / type), `tooLong` (profileName > 40),
 * `incomplete` (Prakriti not yet settled — see adaptive.js — or a Vikriti answer missing / invalid).
 * Prakriti is complete when all 8 required questions are answered and the remaining ones
 * can no longer change the type (or all 24 are answered). Any given answer must be V / P / K.
 * @param {any} input
 * @returns {{ok:boolean, errors:Record<string,string>}}
 */
export function validateInput(input) {
  /** @type {Record<string,string>} */
  const errors = {}
  const i = input ?? {}

  if (i.profileName != null && (typeof i.profileName !== 'string' || i.profileName.length > 40)) {
    errors.profileName = typeof i.profileName === 'string' ? 'tooLong' : 'invalid'
  }

  if (isBlank(i.age)) errors.age = 'required'
  else {
    const age = toNumber(i.age)
    if (!Number.isFinite(age)) errors.age = 'range'
    else if (age < 18) errors.age = 'underAge'
    else if (age > 90 || !Number.isInteger(age)) errors.age = 'range'
  }

  checkEnum(errors, 'sex', i.sex, SEXES)
  checkNumber(errors, 'heightCm', i.heightCm, 120, 220)
  checkNumber(errors, 'weightKg', i.weightKg, 30, 200)
  if (!isBlank(i.waistCm)) checkNumber(errors, 'waistCm', i.waistCm, 50, 180)
  checkEnum(errors, 'activity', i.activity, ACTIVITIES)
  checkEnum(errors, 'goal', i.goal, GOALS)
  checkEnum(errors, 'diet', i.diet, DIETS)

  if (i.pregnantOrBreastfeeding != null && typeof i.pregnantOrBreastfeeding !== 'boolean') {
    errors.pregnantOrBreastfeeding = 'invalid'
  }
  if (i.conditions != null && (!Array.isArray(i.conditions) || i.conditions.some((c) => !CONDITIONS.includes(c)))) {
    errors.conditions = 'invalid'
  }

  if (!prakritiComplete(i.prakritiAnswers)) errors.prakritiAnswers = 'incomplete'
  if (!allAnswered(i.vikritiAnswers, VIKRITI_IDS, ['0', 'V', 'P', 'K'])) errors.vikritiAnswers = 'incomplete'

  return { ok: Object.keys(errors).length === 0, errors }
}

function checkEnum(errors, field, value, allowed) {
  if (isBlank(value)) errors[field] = 'required'
  else if (!allowed.includes(value)) errors[field] = 'invalid'
}

function checkNumber(errors, field, value, min, max) {
  if (isBlank(value)) {
    errors[field] = 'required'
    return
  }
  const n = toNumber(value)
  if (!Number.isFinite(n) || n < min || n > max) errors[field] = 'range'
}

function prakritiComplete(answers) {
  if (!answers || typeof answers !== 'object') return false
  // A present-but-invalid answer (e.g. '0') is an error, not a skip.
  if (PRAKRITI_IDS.some((id) => answers[id] != null && !['V', 'P', 'K', 'M'].includes(answers[id]))) return false
  return isPrakritiDone(answers)
}

function allAnswered(answers, ids, allowed) {
  return !!answers && typeof answers === 'object' && ids.every((id) => allowed.includes(answers[id]))
}

/**
 * Normalised copy of a valid input (numbers coerced, defaults filled,
 * pregnancy forced false for men, conditions de-duplicated).
 * @param {any} input
 */
export function normalizeInput(input) {
  return {
    profileName: typeof input.profileName === 'string' ? input.profileName.trim() : '',
    age: toNumber(input.age),
    sex: input.sex,
    heightCm: toNumber(input.heightCm),
    weightKg: toNumber(input.weightKg),
    waistCm: isBlank(input.waistCm) ? null : toNumber(input.waistCm),
    activity: input.activity,
    goal: input.goal,
    diet: input.diet,
    pregnantOrBreastfeeding: input.sex === 'female' && input.pregnantOrBreastfeeding === true,
    conditions: CONDITIONS.filter((c) => (input.conditions ?? []).includes(c)),
    // Only answered questions are kept (adaptive Prakriti may skip some).
    prakritiAnswers: Object.fromEntries(answeredPrakritiIds(input.prakritiAnswers).map((id) => [id, input.prakritiAnswers[id]])),
    vikritiAnswers: Object.fromEntries(VIKRITI_IDS.map((id) => [id, input.vikritiAnswers[id]])),
  }
}

function defaultId() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)
}

/**
 * Run the full assessment. Throws an Error with `.errors` (validateInput codes) on invalid input.
 * @param {any} rawInput
 * @param {{now?:Date, id?:string}} [options]
 */
export function runAssessment(rawInput, { now = new Date(), id = defaultId() } = {}) {
  const { ok, errors } = validateInput(rawInput)
  if (!ok) {
    const err = new Error('Invalid Prakriti Check input')
    // @ts-ignore attach field errors for the UI
    err.errors = errors
    throw err
  }
  const input = normalizeInput(rawInput)

  const metrics = computeBodyMetrics(input)
  const safety = assessSafety(input, metrics)
  const { _raw, ...bodyMetrics } = metrics
  const body = {
    ...bodyMetrics,
    calorieTarget: calorieTarget(input, {
      bmi: metrics.bmi,
      bmrRaw: _raw.bmr,
      tdeeRaw: _raw.tdee,
      redFlags: safety.redFlags,
    }),
  }

  const answeredCount = answeredPrakritiIds(input.prakritiAnswers).length
  const skippedCount = PRAKRITI_IDS.length - answeredCount
  const prakriti = {
    ...scorePrakriti(input.prakritiAnswers),
    answeredCount,
    skippedCount,
    ...(skippedCount > 0 ? { adaptive: true } : {}),
  }
  const vikriti = scoreVikriti(input.vikritiAnswers, prakriti.pct)
  const { dhatu, agni, sharira } = assessDhatu(input, body)
  const plan = buildPlan(input, { prakriti, vikriti, sharira, dhatu, safety })

  return {
    id,
    createdAt: now.toISOString(),
    version: REPORT_VERSION,
    input,
    body,
    prakriti,
    vikriti,
    dhatu,
    agni,
    sharira,
    safety,
    plan,
  }
}
