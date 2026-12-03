import { describe, it, expect } from 'vitest'
import { runAssessment, validateInput, normalizeInput, nextPrakritiQuestion, REQUIRED_PRAKRITI } from './index.js'
import { ITEMS } from '../content/recommendations.js'

function build(heavy, light) {
  const out = {}
  const fill = (counts, start) => {
    const seq = [...Array(counts.V ?? 0).fill('V'), ...Array(counts.P ?? 0).fill('P'), ...Array(counts.K ?? 0).fill('K')]
    seq.forEach((d, i) => (out[`q${start + i}`] = d))
  }
  fill(heavy, 1)
  fill(light, 11)
  return out
}
const vik = (...vals) => Object.fromEntries(vals.map((v, i) => [`v${i + 1}`, v]))

const NOW = new Date('2026-12-02T10:00:00.000Z')

// Lean young man, vata-dominant, wants to gain muscle.
const RAVI = {
  profileName: 'Ravi',
  age: 28,
  sex: 'male',
  heightCm: 178,
  weightKg: 62,
  waistCm: 76,
  activity: 'light',
  goal: 'leanMass',
  diet: 'veg',
  pregnantOrBreastfeeding: false,
  conditions: [],
  prakritiAnswers: build({ V: 8, P: 2 }, { V: 8, P: 4, K: 2 }),
  vikritiAnswers: vik('V', 'V', '0', '0', 'P', '0'),
}

// Heavier middle-aged woman, kapha, diabetic, Jain, wants fat loss.
const SUNITA = {
  profileName: 'Sunita',
  age: 52,
  sex: 'female',
  heightCm: 158,
  weightKg: 74,
  waistCm: 98,
  activity: 'moderate',
  goal: 'fatLoss',
  diet: 'jain',
  pregnantOrBreastfeeding: false,
  conditions: ['diabetes'],
  prakritiAnswers: build({ P: 2, K: 8 }, { V: 4, P: 2, K: 8 }),
  vikritiAnswers: vik('K', 'K', 'K', 'K', '0', 'P'),
}

const isItemList = (list) => Array.isArray(list) && list.every((id) => typeof id === 'string' && ITEMS[id])

function expectShape(r) {
  expect(Object.keys(r).sort()).toEqual(
    ['agni', 'body', 'createdAt', 'dhatu', 'id', 'input', 'plan', 'prakriti', 'safety', 'sharira', 'version', 'vikriti'].sort(),
  )
  expect(Object.keys(r.body).sort()).toEqual(
    ['bmi', 'bmiAsian', 'bmiWho', 'bmr', 'bodyFat', 'calorieTarget', 'fatMassKg', 'ffmi', 'healthyWeight', 'lbmKg', 'tdee', 'waistRatio'].sort(),
  )
  expect(Object.keys(r.body.bodyFat).sort()).toEqual(['band', 'high', 'low', 'value'])
  expect(Object.keys(r.body.calorieTarget).sort()).toEqual(['blocked', 'kcal', 'note', 'reason'])
  expect(Object.keys(r.prakriti).filter((k) => k !== 'adaptive').sort()).toEqual(['answeredCount', 'order', 'pct', 'skippedCount', 'type'])
  expect(r.prakriti.answeredCount + r.prakriti.skippedCount).toBe(24)
  expect(r.prakriti.adaptive).toBe(r.prakriti.skippedCount > 0 ? true : undefined)
  expect(r.prakriti.pct.V + r.prakriti.pct.P + r.prakriti.pct.K).toBe(100)
  expect(Object.keys(r.vikriti).sort()).toEqual(['aggravated', 'counts', 'primaryAggravated', 'sama', 'status'])
  expect(Object.keys(r.dhatu).sort()).toEqual(['asthi', 'mamsa', 'meda', 'rasa', 'thinFat'])
  expect(Object.keys(r.safety).sort()).toEqual(['cautions', 'redFlags'])
  expect(Object.keys(r.plan).sort()).toEqual(['ahara', 'dinacharya', 'focusDosha', 'notes', 'vihara'])
  expect(Object.keys(r.plan.ahara).sort()).toEqual(['favour', 'limit', 'tastes'])
  for (const list of [r.plan.ahara.tastes, r.plan.ahara.favour, r.plan.ahara.limit, r.plan.vihara, r.plan.dinacharya, r.plan.notes]) {
    expect(isItemList(list)).toBe(true)
  }
  expect(r.plan.notes.at(-1)).toBe('note.closing')
  expect(JSON.parse(JSON.stringify(r))).toEqual(r) // serialisable for localStorage
}

describe('runAssessment end-to-end', () => {
  it('Ravi: lean vata man gaining muscle', () => {
    const r = runAssessment(RAVI, { now: NOW, id: 'r1' })
    expectShape(r)
    expect(r.id).toBe('r1')
    expect(r.createdAt).toBe('2026-12-02T10:00:00.000Z')
    expect(r.version).toBe(1)
    expect(r.body).toEqual({
      bmi: 19.6,
      bmiAsian: 'normal',
      bmiWho: 'normal',
      bodyFat: { value: 13.7, low: 8.7, high: 18.7, band: 'fit' },
      lbmKg: 53.6,
      fatMassKg: 8.4,
      ffmi: 16.9,
      bmr: 1600,
      tdee: 2200,
      calorieTarget: { kcal: 2500, blocked: false, reason: null, note: null },
      healthyWeight: { min: 58.6, max: 72.6 },
      waistRatio: { value: 0.43, band: 'ok' },
    })
    expect(r.prakriti).toEqual({ pct: { V: 69, P: 24, K: 7 }, type: 'vata', order: ['V', 'P', 'K'], answeredCount: 24, skippedCount: 0 })
    expect(r.vikriti).toMatchObject({ sama: false, aggravated: ['V'], primaryAggravated: 'V' })
    expect(r.dhatu).toEqual({ meda: 'sama', mamsa: 'kshaya', asthi: 'kshaya', rasa: 'kshaya', thinFat: false })
    expect(r.agni).toBe('vishama')
    expect(r.sharira).toBe('madhyama')
    expect(r.safety).toEqual({ redFlags: [], cautions: [] })
    expect(r.plan.focusDosha).toBe('vata')
    expect(r.plan.ahara.favour).not.toContain('food.eggs')
    expect(r.plan.ahara.favour).not.toContain('food.meatSoup')
    expect(r.plan.ahara.favour).toContain('food.ghee')
    expect(r.plan.vihara).toEqual(['vihara.strength3x', 'vihara.groundingYoga', 'vihara.nadiShodhana', 'vihara.note.vata'])
    expect(r.plan.notes).toEqual(['note.closing'])
  })

  it('Sunita: kapha woman, diabetic, Jain, wants fat loss', () => {
    const r = runAssessment(SUNITA, { now: NOW, id: 's1' })
    expectShape(r)
    expect(r.body).toMatchObject({
      bmi: 29.6,
      bmiAsian: 'obese1',
      bmiWho: 'overweight',
      bodyFat: { value: 42.1, band: 'high' },
      ffmi: 18.1,
      bmr: 1310,
      tdee: 2030,
      calorieTarget: { kcal: 2030, blocked: true, reason: 'note.blocked.condition', note: null },
      waistRatio: { value: 0.62, band: 'high' },
    })
    expect(r.safety.redFlags).toEqual(['waistHigh', 'condition:diabetes'])
    expect(r.prakriti.type).toBe('kapha')
    expect(r.vikriti).toMatchObject({ counts: { V: 0, P: 1, K: 4 }, status: { K: 'high' }, primaryAggravated: 'K' })
    expect(r.dhatu).toMatchObject({ meda: 'vriddhi', mamsa: 'vriddhi', rasa: 'vriddhi', thinFat: false })
    expect(r.agni).toBe('manda')
    expect(r.sharira).toBe('sthulata')
    expect(r.plan.focusDosha).toBe('kapha')
    expect(r.plan.vihara).toEqual(['vihara.briskCardio', 'vihara.suryaNamaskar', 'vihara.note.kapha'])
    expect(r.plan.ahara.favour).not.toContain('food.garlicOnion')
    expect(r.plan.ahara.favour).not.toContain('food.leanNonveg')
    expect(r.plan.ahara.limit).toContain('limit.sugar')
  })

  it('is deterministic given now and id', () => {
    expect(runAssessment(RAVI, { now: NOW, id: 'x' })).toEqual(runAssessment(RAVI, { now: NOW, id: 'x' }))
  })

  it('generates an id and timestamp by default', () => {
    const r = runAssessment(RAVI)
    expect(typeof r.id).toBe('string')
    expect(r.id.length).toBeGreaterThan(0)
    expect(Number.isNaN(Date.parse(r.createdAt))).toBe(false)
  })

  it('throws with field errors on invalid input', () => {
    try {
      runAssessment({ ...RAVI, age: 15 })
      expect.unreachable()
    } catch (e) {
      expect(e.errors).toEqual({ age: 'underAge' })
    }
  })

  it('accepts numeric strings from form fields', () => {
    const r = runAssessment({ ...RAVI, age: '28', heightCm: '178', weightKg: '62', waistCm: '' }, { now: NOW, id: 'n' })
    expect(r.input.age).toBe(28)
    expect(r.input.waistCm).toBeNull()
    expect(r.body.waistRatio).toBeNull()
  })
})

describe('validateInput', () => {
  it('accepts valid input', () => {
    expect(validateInput(RAVI)).toEqual({ ok: true, errors: {} })
    expect(validateInput(SUNITA).ok).toBe(true)
  })
  it('waist is optional', () => {
    expect(validateInput({ ...RAVI, waistCm: null }).ok).toBe(true)
    expect(validateInput({ ...RAVI, waistCm: undefined }).ok).toBe(true)
  })
  it('under-age', () => {
    expect(validateInput({ ...RAVI, age: 17 }).errors).toEqual({ age: 'underAge' })
  })
  it('out of range', () => {
    const r = validateInput({ ...RAVI, age: 91, heightCm: 119, weightKg: 201, waistCm: 49 })
    expect(r.ok).toBe(false)
    expect(r.errors).toEqual({ age: 'range', heightCm: 'range', weightKg: 'range', waistCm: 'range' })
    expect(validateInput({ ...RAVI, age: 30.5 }).errors).toEqual({ age: 'range' })
    expect(validateInput({ ...RAVI, heightCm: 'abc' }).errors).toEqual({ heightCm: 'range' })
  })
  it('range edges are inclusive', () => {
    expect(validateInput({ ...RAVI, age: 18, heightCm: 120, weightKg: 30, waistCm: 50 }).ok).toBe(true)
    expect(validateInput({ ...RAVI, age: 90, heightCm: 220, weightKg: 200, waistCm: 180 }).ok).toBe(true)
  })
  it('required fields', () => {
    expect(validateInput({}).errors).toMatchObject({
      age: 'required',
      sex: 'required',
      heightCm: 'required',
      weightKg: 'required',
      activity: 'required',
      goal: 'required',
      diet: 'required',
      prakritiAnswers: 'incomplete',
      vikritiAnswers: 'incomplete',
    })
    expect(validateInput(undefined).ok).toBe(false)
  })
  it('invalid enums, conditions and name', () => {
    const r = validateInput({ ...RAVI, sex: 'x', activity: 'couch', conditions: ['flu'], profileName: 'a'.repeat(41) })
    expect(r.errors).toEqual({ sex: 'invalid', activity: 'invalid', conditions: 'invalid', profileName: 'tooLong' })
  })
  it('incomplete Prakriti answers', () => {
    const { q1: _q1, ...noRequired } = RAVI.prakritiAnswers
    expect(validateInput({ ...RAVI, prakritiAnswers: noRequired }).errors).toEqual({ prakritiAnswers: 'incomplete' })
    // Only the 8 required answered: the type could still change.
    const req = Object.fromEntries(REQUIRED_PRAKRITI.map((id) => [id, RAVI.prakritiAnswers[id]]))
    expect(validateInput({ ...RAVI, prakritiAnswers: req }).errors).toEqual({ prakritiAnswers: 'incomplete' })
    expect(validateInput({ ...RAVI, prakritiAnswers: { ...RAVI.prakritiAnswers, q20: 'X' } }).errors).toEqual({
      prakritiAnswers: 'incomplete',
    })
    expect(validateInput({ ...RAVI, prakritiAnswers: { ...RAVI.prakritiAnswers, q3: '0' } }).errors).toEqual({
      prakritiAnswers: 'incomplete',
    })
  })
  it('incomplete Vikriti answers', () => {
    expect(validateInput({ ...RAVI, vikritiAnswers: vik('0', '0', '0', '0', '0') }).errors).toEqual({
      vikritiAnswers: 'incomplete',
    })
  })
})

describe('adaptive Prakriti in the report', () => {
  // Answer in engine order until it says done: Ravi's strong vata lead settles before all 24.
  function adaptiveAnswers(full) {
    const a = {}
    let q
    while ((q = nextPrakritiQuestion(a))) a[q] = full[q]
    return a
  }
  it('fewer than 24 answers are valid once the type is settled', () => {
    const a = adaptiveAnswers(RAVI.prakritiAnswers)
    const n = Object.keys(a).length
    expect(n).toBeLessThan(24)
    expect(validateInput({ ...RAVI, prakritiAnswers: a }).ok).toBe(true)
    const r = runAssessment({ ...RAVI, prakritiAnswers: a }, { now: NOW, id: 'a1' })
    expectShape(r)
    expect(r.prakriti).toMatchObject({ type: 'vata', answeredCount: n, skippedCount: 24 - n, adaptive: true })
    expect(r.prakriti.type).toBe(runAssessment(RAVI, { now: NOW, id: 'a2' }).prakriti.type)
    expect(Object.keys(r.input.prakritiAnswers)).toHaveLength(n)
    // Dhatu / Agni read only required questions, so they match the full answer set.
    const full = runAssessment(RAVI, { now: NOW, id: 'a3' })
    expect(r.agni).toBe(full.agni)
    expect(r.dhatu.asthi).toBe(full.dhatu.asthi)
    expect(r.dhatu.rasa).toBe(full.dhatu.rasa)
  })
})

describe('normalizeInput', () => {
  it('forces pregnancy false for men and orders conditions', () => {
    const n = normalizeInput({ ...RAVI, pregnantOrBreastfeeding: true, conditions: ['thyroid', 'diabetes'] })
    expect(n.pregnantOrBreastfeeding).toBe(false)
    expect(n.conditions).toEqual(['diabetes', 'thyroid'])
  })
})
