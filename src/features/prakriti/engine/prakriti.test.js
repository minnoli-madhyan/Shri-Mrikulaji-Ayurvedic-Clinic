import { describe, it, expect } from 'vitest'
import {
  questionWeight,
  rawScores,
  toPercentages,
  sortDoshas,
  classifyPrakriti,
  pairId,
  scorePrakriti,
} from './prakriti.js'

/**
 * Build 24 answers: `heavy` fills q1–q10 (weight 1.5), `light` fills q11–q24 (weight 1.0),
 * each in V, P, K order.
 */
function build(heavy, light) {
  const out = {}
  const fill = (counts, start, len) => {
    const seq = [...Array(counts.V ?? 0).fill('V'), ...Array(counts.P ?? 0).fill('P'), ...Array(counts.K ?? 0).fill('K')]
    expect(seq).toHaveLength(len)
    seq.forEach((d, i) => (out[`q${start + i}`] = d))
  }
  fill(heavy, 1, 10)
  fill(light, 11, 14)
  return out
}

describe('weights', () => {
  it('Q1–Q10 weigh 1.5, Q11–Q24 weigh 1.0', () => {
    expect(questionWeight('q1')).toBe(1.5)
    expect(questionWeight('q10')).toBe(1.5)
    expect(questionWeight('q11')).toBe(1)
    expect(questionWeight('q24')).toBe(1)
  })
  it('raw score = sum of weights', () => {
    expect(rawScores({ q1: 'V', q2: 'V', q11: 'P', q24: 'K' })).toEqual({ V: 3, P: 1, K: 1 })
    expect(rawScores(build({ V: 10 }, { K: 14 }))).toEqual({ V: 15, P: 0, K: 14 })
  })
  it('ignores unknown values', () => {
    expect(rawScores({ q1: 'X', q2: 'toString' })).toEqual({ V: 0, P: 0, K: 0 })
  })
})

describe('percentages (largest remainder)', () => {
  it('equal thirds → 34/33/33 with V first', () => {
    expect(toPercentages({ V: 1, P: 1, K: 1 })).toEqual({ V: 34, P: 33, K: 33 })
  })
  it('gives the extra points to the largest remainders', () => {
    // 8.5/29 = 29.31, 9.5/29 = 32.76, 11/29 = 37.93 → floors 29, 32, 37 (+1 to K, P)
    expect(toPercentages({ V: 8.5, P: 9.5, K: 11 })).toEqual({ V: 29, P: 33, K: 38 })
  })
  it('always sums to 100 for every possible answer split', () => {
    for (let hv = 0; hv <= 10; hv++)
      for (let hp = 0; hp <= 10 - hv; hp++)
        for (let lv = 0; lv <= 14; lv++)
          for (let lp = 0; lp <= 14 - lv; lp++) {
            const raw = { V: hv * 1.5 + lv, P: hp * 1.5 + lp, K: (10 - hv - hp) * 1.5 + (14 - lv - lp) }
            const p = toPercentages(raw)
            expect(p.V + p.P + p.K).toBe(100)
          }
  })
  it('all zero → zeros (no answers)', () => {
    expect(toPercentages({ V: 0, P: 0, K: 0 })).toEqual({ V: 0, P: 0, K: 0 })
  })
})

describe('sorting', () => {
  it('descending, ties keep V, P, K', () => {
    expect(sortDoshas({ V: 20, P: 50, K: 30 })).toEqual(['P', 'K', 'V'])
    expect(sortDoshas({ V: 40, P: 20, K: 40 })).toEqual(['V', 'K', 'P'])
    expect(sortDoshas({ V: 34, P: 33, K: 33 })).toEqual(['V', 'P', 'K'])
  })
  it('pair ids are canonical', () => {
    expect(pairId('P', 'V')).toBe('vata-pitta')
    expect(pairId('K', 'P')).toBe('pitta-kapha')
    expect(pairId('K', 'V')).toBe('vata-kapha')
  })
})

describe('classification boundaries', () => {
  it('D1 − D3 exactly 10 → tridosha', () => {
    expect(classifyPrakriti({ V: 40, P: 30, K: 30 })).toBe('tridosha')
  })
  it('D1 − D3 = 11 → not tridosha', () => {
    expect(classifyPrakriti({ V: 41, P: 29, K: 30 })).toBe('vata-kapha')
  })
  it('D1 exactly 50 with gap exactly 15 → eka', () => {
    expect(classifyPrakriti({ V: 50, P: 35, K: 15 })).toBe('vata')
  })
  it('D1 = 50, gap 14 → dwandwa', () => {
    expect(classifyPrakriti({ V: 50, P: 36, K: 14 })).toBe('vata-pitta')
  })
  it('D1 = 49, gap 15+ → dwandwa', () => {
    expect(classifyPrakriti({ V: 49, P: 34, K: 17 })).toBe('vata-pitta')
  })
  it('tie for D1 → dual of the tied pair', () => {
    expect(classifyPrakriti({ V: 45, P: 10, K: 45 })).toBe('vata-kapha')
    expect(classifyPrakriti({ V: 10, P: 45, K: 45 })).toBe('pitta-kapha')
  })
  it('tie for D2 → V, P, K order decides the partner', () => {
    // K leads; V and P tie for second → V wins the tie
    expect(classifyPrakriti({ V: 30, P: 30, K: 40 })).toBe('tridosha') // 40 − 30 = 10
    expect(classifyPrakriti({ V: 26, P: 26, K: 48 })).toBe('vata-kapha')
  })
})

describe('scorePrakriti — each of the 7 types', () => {
  it('vata', () => {
    const r = scorePrakriti(build({ V: 8, P: 2 }, { V: 8, P: 4, K: 2 }))
    expect(r).toEqual({ pct: { V: 69, P: 24, K: 7 }, type: 'vata', order: ['V', 'P', 'K'] })
  })
  it('pitta', () => {
    const r = scorePrakriti(build({ V: 2, P: 8 }, { V: 2, P: 8, K: 4 }))
    expect(r.type).toBe('pitta')
    expect(r.order[0]).toBe('P')
  })
  it('kapha', () => {
    const r = scorePrakriti(build({ P: 2, K: 8 }, { V: 4, P: 2, K: 8 }))
    expect(r.type).toBe('kapha')
    expect(r.order[0]).toBe('K')
  })
  it('vata-pitta', () => {
    const r = scorePrakriti(build({ V: 5, P: 5 }, { V: 7, P: 5, K: 2 }))
    expect(r).toEqual({ pct: { V: 50, P: 43, K: 7 }, type: 'vata-pitta', order: ['V', 'P', 'K'] })
  })
  it('pitta-kapha', () => {
    const r = scorePrakriti(build({ P: 5, K: 5 }, { V: 2, P: 7, K: 5 }))
    expect(r).toEqual({ pct: { V: 7, P: 50, K: 43 }, type: 'pitta-kapha', order: ['P', 'K', 'V'] })
  })
  it('vata-kapha (display order K first, id canonical)', () => {
    const r = scorePrakriti(build({ V: 5, K: 5 }, { V: 5, P: 2, K: 7 }))
    expect(r).toEqual({ pct: { V: 43, P: 7, K: 50 }, type: 'vata-kapha', order: ['K', 'V', 'P'] })
  })
  it('tridosha', () => {
    const r = scorePrakriti(build({ V: 3, P: 3, K: 4 }, { V: 4, P: 5, K: 5 }))
    expect(r).toEqual({ pct: { V: 29, P: 33, K: 38 }, type: 'tridosha', order: ['K', 'P', 'V'] })
  })
})
