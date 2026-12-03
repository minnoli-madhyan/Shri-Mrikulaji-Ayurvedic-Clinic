import { describe, it, expect } from 'vitest'
import {
  round1,
  roundKcal,
  calcBmi,
  bmiAsianBand,
  bmiWhoBand,
  bodyFatPercent,
  bodyFatBand,
  leanBodyMass,
  calcFfmi,
  calcBmr,
  calcTdee,
  healthyWeight,
  waistRatio,
  waistBand,
  computeBodyMetrics,
  calorieTarget,
} from './bodyComposition.js'

// Hand-computed reference people
// Male: 30 y, 175 cm, 70 kg → m² = 3.0625
// Female: 40 y, 160 cm, 65 kg → m² = 2.56
const MALE = { age: 30, sex: 'male', heightCm: 175, weightKg: 70, waistCm: 80, activity: 'moderate' }
const FEMALE = { age: 40, sex: 'female', heightCm: 160, weightKg: 65, waistCm: null, activity: 'sedentary' }

describe('rounding', () => {
  it('rounds to 1 dp', () => {
    expect(round1(22.857142)).toBe(22.9)
    expect(round1(1.25)).toBe(1.3)
    expect(round1(18.14)).toBe(18.1)
  })
  it('rounds kcal to nearest 10', () => {
    expect(roundKcal(1645)).toBe(1650)
    expect(roundKcal(1644.9)).toBe(1640)
    expect(roundKcal(2555.5625)).toBe(2560)
  })
})

describe('BMI', () => {
  it('male: 70 / 1.75² = 22.857', () => {
    expect(calcBmi(70, 175)).toBeCloseTo(22.857, 3)
  })
  it('female: 65 / 1.6² = 25.39', () => {
    expect(calcBmi(65, 160)).toBeCloseTo(25.390625, 6)
  })
  it('Asian-Indian bands at every edge', () => {
    expect(bmiAsianBand(18.4)).toBe('under')
    expect(bmiAsianBand(18.5)).toBe('normal')
    expect(bmiAsianBand(22.9)).toBe('normal')
    expect(bmiAsianBand(23)).toBe('overweight')
    expect(bmiAsianBand(24.9)).toBe('overweight')
    expect(bmiAsianBand(25)).toBe('obese1')
    expect(bmiAsianBand(29.9)).toBe('obese1')
    expect(bmiAsianBand(30)).toBe('obese2')
  })
  it('WHO bands at every edge', () => {
    expect(bmiWhoBand(18.4)).toBe('under')
    expect(bmiWhoBand(18.5)).toBe('normal')
    expect(bmiWhoBand(24.9)).toBe('normal')
    expect(bmiWhoBand(25)).toBe('overweight')
    expect(bmiWhoBand(29.9)).toBe('overweight')
    expect(bmiWhoBand(30)).toBe('obese')
  })
})

describe('Body fat (Deurenberg)', () => {
  it('male: 1.2·22.857 + 0.23·30 − 10.8 − 5.4 = 18.13', () => {
    expect(bodyFatPercent(calcBmi(70, 175), 30, 'male')).toBeCloseTo(18.1286, 3)
  })
  it('female: 1.2·25.391 + 0.23·40 − 5.4 = 34.27', () => {
    expect(bodyFatPercent(calcBmi(65, 160), 40, 'female')).toBeCloseTo(34.26875, 5)
  })
  it('clamps to 3 at the low end', () => {
    // 1.2·10 + 0.23·18 − 10.8 − 5.4 = −0.06
    expect(bodyFatPercent(10, 18, 'male')).toBe(3)
  })
  it('clamps to 60 at the high end', () => {
    // 1.2·50 + 0.23·90 − 5.4 = 75.3
    expect(bodyFatPercent(50, 90, 'female')).toBe(60)
  })
  it('male bands', () => {
    expect(bodyFatBand(7.9, 'male')).toBe('veryLow')
    expect(bodyFatBand(8, 'male')).toBe('fit')
    expect(bodyFatBand(19.9, 'male')).toBe('fit')
    expect(bodyFatBand(20, 'male')).toBe('acceptable')
    expect(bodyFatBand(24.9, 'male')).toBe('acceptable')
    expect(bodyFatBand(25, 'male')).toBe('high')
  })
  it('female bands', () => {
    expect(bodyFatBand(14.9, 'female')).toBe('veryLow')
    expect(bodyFatBand(15, 'female')).toBe('fit')
    expect(bodyFatBand(26.9, 'female')).toBe('fit')
    expect(bodyFatBand(27, 'female')).toBe('acceptable')
    expect(bodyFatBand(31.9, 'female')).toBe('acceptable')
    expect(bodyFatBand(32, 'female')).toBe('high')
  })
})

describe('LBM (Boer) and FFMI', () => {
  it('male: 0.407·70 + 0.267·175 − 19.2 = 56.015', () => {
    expect(leanBodyMass(70, 175, 'male')).toBeCloseTo(56.015, 6)
    expect(calcFfmi(56.015, 175)).toBeCloseTo(18.2906, 3)
  })
  it('female: 0.252·65 + 0.473·160 − 48.3 = 43.76', () => {
    expect(leanBodyMass(65, 160, 'female')).toBeCloseTo(43.76, 6)
    expect(calcFfmi(43.76, 160)).toBeCloseTo(17.09375, 6)
  })
})

describe('BMR (Mifflin-St Jeor) and TDEE', () => {
  it('male: 700 + 1093.75 − 150 + 5 = 1648.75', () => {
    expect(calcBmr(70, 175, 30, 'male')).toBeCloseTo(1648.75, 6)
  })
  it('female: 650 + 1000 − 200 − 161 = 1289', () => {
    expect(calcBmr(65, 160, 40, 'female')).toBeCloseTo(1289, 6)
  })
  it.each([
    ['sedentary', 1978.5, 1546.8],
    ['light', 2267.03125, 1772.375],
    ['moderate', 2555.5625, 1997.95],
    ['very', 2844.09375, 2223.525],
    ['extra', 3132.625, 2449.1],
  ])('TDEE %s', (activity, male, female) => {
    expect(calcTdee(1648.75, activity)).toBeCloseTo(male, 6)
    expect(calcTdee(1289, activity)).toBeCloseTo(female, 6)
  })
  it('rejects an unknown activity', () => {
    expect(() => calcTdee(1500, 'couch')).toThrow()
  })
})

describe('healthy weight and waist', () => {
  it('healthy range = 18.5 and 22.9 × m²', () => {
    expect(healthyWeight(175)).toEqual({ min: 56.7, max: 70.1 }) // 56.656, 70.131
    expect(healthyWeight(160)).toEqual({ min: 47.4, max: 58.6 }) // 47.36, 58.624
  })
  it('waist bands', () => {
    expect(waistBand(0.49)).toBe('ok')
    expect(waistBand(0.5)).toBe('increased')
    expect(waistBand(0.59)).toBe('increased')
    expect(waistBand(0.6)).toBe('high')
  })
  it('waist ratio rounds to 2 dp and is null without waist', () => {
    expect(waistRatio(80, 175)).toEqual({ value: 0.46, band: 'ok' })
    expect(waistRatio(90, 175)).toEqual({ value: 0.51, band: 'increased' })
    expect(waistRatio(105, 175)).toEqual({ value: 0.6, band: 'high' })
    expect(waistRatio(null, 175)).toBeNull()
    expect(waistRatio(undefined, 175)).toBeNull()
  })
})

describe('computeBodyMetrics (rounded report values)', () => {
  it('male reference', () => {
    const b = computeBodyMetrics(MALE)
    expect(b).toMatchObject({
      bmi: 22.9,
      bmiAsian: 'normal',
      bmiWho: 'normal',
      bodyFat: { value: 18.1, low: 13.1, high: 23.1, band: 'fit' },
      lbmKg: 56,
      fatMassKg: 14, // 13.985
      ffmi: 18.3,
      bmr: 1650,
      tdee: 2560,
      healthyWeight: { min: 56.7, max: 70.1 },
      waistRatio: { value: 0.46, band: 'ok' },
    })
  })
  it('female reference', () => {
    const b = computeBodyMetrics(FEMALE)
    expect(b).toMatchObject({
      bmi: 25.4,
      bmiAsian: 'obese1',
      bmiWho: 'overweight',
      bodyFat: { value: 34.3, low: 29.3, high: 39.3, band: 'high' },
      lbmKg: 43.8,
      fatMassKg: 21.2,
      ffmi: 17.1,
      bmr: 1290,
      tdee: 1550, // 1546.8
      waistRatio: null,
    })
  })
})

describe('calorieTarget', () => {
  const ctx = (over = {}) => ({ bmi: 22.9, bmrRaw: 1648.75, tdeeRaw: 2555.5625, redFlags: [], ...over })
  const base = { sex: 'male', pregnantOrBreastfeeding: false, conditions: [] }

  it('maintain and digestion = TDEE', () => {
    for (const goal of ['maintain', 'digestion']) {
      expect(calorieTarget({ ...base, goal }, ctx())).toEqual({ kcal: 2560, blocked: false, reason: null, note: null })
    }
  })

  it('fatLoss = TDEE − 400', () => {
    expect(calorieTarget({ ...base, goal: 'fatLoss' }, ctx()).kcal).toBe(2160) // 2155.56
  })
  it('fatLoss floor: BMR', () => {
    // sedentary TDEE 1978.5 − 400 = 1578.5 < BMR 1648.75
    expect(calorieTarget({ ...base, goal: 'fatLoss' }, ctx({ tdeeRaw: 1978.5 })).kcal).toBe(1650)
  })
  it('fatLoss floor: 1500 for men', () => {
    expect(calorieTarget({ ...base, goal: 'fatLoss' }, ctx({ bmrRaw: 1300, tdeeRaw: 1800 })).kcal).toBe(1500)
  })
  it('fatLoss floor: 1200 for women', () => {
    const f = { ...base, sex: 'female', goal: 'fatLoss' }
    expect(calorieTarget(f, ctx({ bmrRaw: 1100, tdeeRaw: 1512.5 })).kcal).toBe(1200)
  })
  it('fatLoss is never above TDEE (floor capped)', () => {
    const f = { ...base, sex: 'female', goal: 'fatLoss' }
    expect(calorieTarget(f, ctx({ bmrRaw: 876.5, tdeeRaw: 1051.8 })).kcal).toBe(1050)
  })

  it('fatLoss blocked: BMI < 18.5', () => {
    expect(calorieTarget({ ...base, goal: 'fatLoss' }, ctx({ bmi: 18.4 }))).toEqual({
      kcal: 2560,
      blocked: true,
      reason: 'note.blocked.underweight',
      note: null,
    })
  })
  it('fatLoss blocked: red flag', () => {
    const r = calorieTarget({ ...base, goal: 'fatLoss' }, ctx({ redFlags: ['waistHigh'] }))
    expect(r).toMatchObject({ kcal: 2560, blocked: true, reason: 'note.blocked.redFlag' })
  })
  it('fatLoss blocked: pregnancy / breastfeeding', () => {
    const f = { ...base, sex: 'female', goal: 'fatLoss', pregnantOrBreastfeeding: true }
    expect(calorieTarget(f, ctx({ redFlags: ['pregnancy'] }))).toMatchObject({
      blocked: true,
      reason: 'note.blocked.pregnancy',
    })
  })
  it('fatLoss blocked: any condition', () => {
    const r = calorieTarget({ ...base, goal: 'fatLoss', conditions: ['thyroid'] }, ctx({ redFlags: ['condition:thyroid'] }))
    expect(r).toMatchObject({ kcal: 2560, blocked: true, reason: 'note.blocked.condition' })
  })
  it('other goals are not blocked by red flags', () => {
    expect(calorieTarget({ ...base, goal: 'maintain' }, ctx({ redFlags: ['waistHigh'] })).blocked).toBe(false)
  })

  it('leanMass = TDEE + 300', () => {
    expect(calorieTarget({ ...base, goal: 'leanMass' }, ctx())).toEqual({
      kcal: 2860,
      blocked: false,
      reason: null,
      note: null,
    })
  })
  it('leanMass with BMI ≥ 25 → TDEE + recomposition note', () => {
    expect(calorieTarget({ ...base, goal: 'leanMass' }, ctx({ bmi: 25 }))).toEqual({
      kcal: 2560,
      blocked: false,
      reason: null,
      note: 'note.recomposition',
    })
  })
})
