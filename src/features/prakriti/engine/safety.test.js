import { describe, it, expect } from 'vitest'
import { assessSafety } from './safety.js'

const person = (over = {}) => ({ age: 40, sex: 'female', pregnantOrBreastfeeding: false, conditions: [], ...over })
const body = (over = {}) => ({ bmi: 22, waistRatio: null, ...over })

describe('assessSafety', () => {
  it('no flags for a healthy adult', () => {
    expect(assessSafety(person(), body())).toEqual({ redFlags: [], cautions: [] })
  })
  it('bmiVeryLow below 16', () => {
    expect(assessSafety(person(), body({ bmi: 15.9 })).redFlags).toEqual(['bmiVeryLow'])
    expect(assessSafety(person(), body({ bmi: 16 })).redFlags).toEqual([])
  })
  it('bmiVeryHigh at 37.5+', () => {
    expect(assessSafety(person(), body({ bmi: 37.5 })).redFlags).toEqual(['bmiVeryHigh'])
    expect(assessSafety(person(), body({ bmi: 37.4 })).redFlags).toEqual([])
  })
  it('waistHigh at ratio 0.6+', () => {
    expect(assessSafety(person(), body({ waistRatio: { value: 0.6, band: 'high' } })).redFlags).toEqual(['waistHigh'])
    expect(assessSafety(person(), body({ waistRatio: { value: 0.59, band: 'increased' } })).redFlags).toEqual([])
  })
  it('pregnancy (women only)', () => {
    expect(assessSafety(person({ pregnantOrBreastfeeding: true }), body()).redFlags).toEqual(['pregnancy'])
    expect(assessSafety(person({ sex: 'male', pregnantOrBreastfeeding: true }), body()).redFlags).toEqual([])
  })
  it('one flag per condition, in CONDITIONS order', () => {
    const all = ['eatingDisorder', 'thyroid', 'liver', 'kidney', 'heart', 'highBp', 'diabetes']
    expect(assessSafety(person({ conditions: all }), body()).redFlags).toEqual([
      'condition:diabetes',
      'condition:highBp',
      'condition:heart',
      'condition:kidney',
      'condition:liver',
      'condition:thyroid',
      'condition:eatingDisorder',
    ])
  })
  it('age 65+ is a caution, not a flag', () => {
    expect(assessSafety(person({ age: 65 }), body())).toEqual({ redFlags: [], cautions: ['age65'] })
    expect(assessSafety(person({ age: 64 }), body()).cautions).toEqual([])
  })
})
