import { describe, it, expect } from 'vitest'
import {
  assessMeda,
  isThinFat,
  assessMamsa,
  assessAsthi,
  assessRasa,
  assessAgni,
  assessSharira,
  assessDhatu,
} from './dhatu.js'

describe('Meda', () => {
  it('kshaya when BMI < 18.5 (even with high BF)', () => {
    expect(assessMeda(18.4, 'fit')).toBe('kshaya')
    expect(assessMeda(18.4, 'high')).toBe('kshaya')
  })
  it('vriddhi when BMI ≥ 23 or BF band high', () => {
    expect(assessMeda(23, 'fit')).toBe('vriddhi')
    expect(assessMeda(21, 'high')).toBe('vriddhi')
  })
  it('sama otherwise', () => {
    expect(assessMeda(18.5, 'fit')).toBe('sama')
    expect(assessMeda(22.9, 'acceptable')).toBe('sama')
  })
  it('thinFat = BMI < 23 and BF band high', () => {
    expect(isThinFat(22.9, 'high')).toBe(true)
    expect(isThinFat(23, 'high')).toBe(false)
    expect(isThinFat(21, 'acceptable')).toBe(false)
  })
})

describe('Mamsa (ESPEN FFMI)', () => {
  it('male cut-offs 17 / 21', () => {
    expect(assessMamsa(16.9, 'male')).toBe('kshaya')
    expect(assessMamsa(17, 'male')).toBe('sama')
    expect(assessMamsa(21, 'male')).toBe('sama')
    expect(assessMamsa(21.1, 'male')).toBe('vriddhi')
  })
  it('female cut-offs 15 / 17.5', () => {
    expect(assessMamsa(14.9, 'female')).toBe('kshaya')
    expect(assessMamsa(15, 'female')).toBe('sama')
    expect(assessMamsa(17.5, 'female')).toBe('sama')
    expect(assessMamsa(17.6, 'female')).toBe('vriddhi')
  })
})

describe('Asthi (Q1, Q12, Q13)', () => {
  it('2+ V → kshaya', () => expect(assessAsthi({ q1: 'V', q12: 'V', q13: 'K' })).toBe('kshaya'))
  it('2+ K → vriddhi', () => expect(assessAsthi({ q1: 'K', q12: 'P', q13: 'K' })).toBe('vriddhi'))
  it('2+ P → sama', () => expect(assessAsthi({ q1: 'P', q12: 'P', q13: 'V' })).toBe('sama'))
  it('all different → sama', () => expect(assessAsthi({ q1: 'V', q12: 'P', q13: 'K' })).toBe('sama'))
  it('ignores other questions', () => expect(assessAsthi({ q1: 'V', q2: 'V', q12: 'P', q13: 'K' })).toBe('sama'))
})

describe('Rasa (Q3, Q7, Q8, VQ4)', () => {
  it('2 V vs 1 K → kshaya', () => expect(assessRasa({ q3: 'V', q7: 'V', q8: 'K' }, { v4: '0' })).toBe('kshaya'))
  it('VQ4 votes too', () => expect(assessRasa({ q3: 'V', q7: 'P', q8: 'P' }, { v4: 'V' })).toBe('kshaya'))
  it('2 K → vriddhi', () => expect(assessRasa({ q3: 'K', q7: 'K', q8: 'P' }, { v4: '0' })).toBe('vriddhi'))
  it('2 V vs 2 K → sama', () => expect(assessRasa({ q3: 'V', q7: 'V', q8: 'K' }, { v4: 'K' })).toBe('sama'))
  it('only 1 V → sama', () => expect(assessRasa({ q3: 'V', q7: 'P', q8: 'P' }, { v4: '0' })).toBe('sama'))
  it('balanced / P votes → sama', () => expect(assessRasa({ q3: 'P', q7: 'P', q8: 'P' }, { v4: 'P' })).toBe('sama'))
})

describe('Agni (Q5, Q6, VQ1)', () => {
  it('2 V → vishama', () => expect(assessAgni({ q5: 'V', q6: 'V' }, { v1: '0' })).toBe('vishama'))
  it('P + VQ1 P → tikshna', () => expect(assessAgni({ q5: 'P', q6: 'K' }, { v1: 'P' })).toBe('tikshna'))
  it('2 K → manda (beats VQ1)', () => expect(assessAgni({ q5: 'K', q6: 'K' }, { v1: 'V' })).toBe('manda'))
  it('no majority, VQ1 balanced → sama', () => expect(assessAgni({ q5: 'V', q6: 'P' }, { v1: '0' })).toBe('sama'))
  it('no majority, VQ1 K → manda', () => expect(assessAgni({ q5: 'V', q6: 'P' }, { v1: 'K' })).toBe('manda'))
  it('no majority, VQ1 P → tikshna', () => expect(assessAgni({ q5: 'V', q6: 'K' }, { v1: 'P' })).toBe('tikshna'))
  it('no majority, VQ1 V → vishama', () => expect(assessAgni({ q5: 'P', q6: 'K' }, { v1: 'V' })).toBe('vishama'))
})

describe('Sharira', () => {
  it('karshya when BMI < 18.5', () => expect(assessSharira(18.4, 'kshaya', 'sama')).toBe('karshya'))
  it('karshya when meda and mamsa both kshaya', () => expect(assessSharira(19, 'kshaya', 'kshaya')).toBe('karshya'))
  it('sthulata when BMI ≥ 25', () => expect(assessSharira(25, 'vriddhi', 'sama')).toBe('sthulata'))
  it('sthulata when meda vriddhi and BMI ≥ 23', () => expect(assessSharira(23, 'vriddhi', 'sama')).toBe('sthulata'))
  it('madhyama for thin-fat (meda vriddhi, BMI < 23)', () => expect(assessSharira(22, 'vriddhi', 'sama')).toBe('madhyama'))
  it('madhyama otherwise', () => expect(assessSharira(21, 'sama', 'kshaya')).toBe('madhyama'))
})

describe('assessDhatu', () => {
  it('combines everything', () => {
    const input = {
      sex: 'female',
      prakritiAnswers: { q1: 'K', q3: 'K', q5: 'K', q6: 'K', q7: 'K', q8: 'P', q12: 'K', q13: 'P' },
      vikritiAnswers: { v1: '0', v4: '0' },
    }
    const body = { bmi: 25.4, ffmi: 17.1, bodyFat: { band: 'high' } }
    expect(assessDhatu(input, body)).toEqual({
      dhatu: { meda: 'vriddhi', mamsa: 'sama', asthi: 'vriddhi', rasa: 'vriddhi', thinFat: false },
      agni: 'manda',
      sharira: 'sthulata',
    })
  })
})
