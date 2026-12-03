// "Mix of all three" answers ('M'): the question's weight is split equally.
import { describe, it, expect } from 'vitest'
import { rawScores, scorePrakriti, PRAKRITI_IDS, MIXED } from './prakriti.js'
import { nextPrakritiQuestion, prakritiOutcome, isPrakritiDone } from './adaptive.js'
import { validateInput } from './index.js'
import { assessAsthi } from './dhatu.js'

describe('mixed answers in scoring', () => {
  it('splits a weight-1.5 question into 0.5 for each dosha', () => {
    expect(rawScores({ q1: MIXED })).toEqual({ V: 0.5, P: 0.5, K: 0.5 })
  })

  it('splits a weight-1 question into a third for each dosha', () => {
    const r = rawScores({ q20: MIXED })
    for (const d of ['V', 'P', 'K']) expect(r[d]).toBeCloseTo(1 / 3, 10)
  })

  it('all-mixed answers give an even tridosha result', () => {
    const all = Object.fromEntries(PRAKRITI_IDS.map((id) => [id, MIXED]))
    const res = scorePrakriti(all)
    expect(res.type).toBe('tridosha')
    expect(res.pct.V + res.pct.P + res.pct.K).toBe(100)
  })

  it('is a valid answer for validation', () => {
    const all = Object.fromEntries(PRAKRITI_IDS.map((id) => [id, MIXED]))
    const { errors } = validateInput({ prakritiAnswers: all })
    expect(errors.prakritiAnswers).toBeUndefined()
  })

  it('gives no dhatu vote (asthi stays sama)', () => {
    expect(assessAsthi({ q1: MIXED, q12: MIXED, q13: 'V' })).toBe('sama')
  })
})

// Seeded LCG — deterministic, no Math.random
function lcg(seed) {
  let s = seed >>> 0
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32
}

describe('adaptive stopping stays exact when mixes are possible', () => {
  it('adaptive type equals the full-24 type for 1500 seeded runs that include mixes', () => {
    const rnd = lcg(20261202)
    const values = ['V', 'P', 'K', MIXED]
    let asked = 0
    for (let run = 0; run < 1500; run++) {
      // Lean towards one dosha half the time so early stops actually happen
      const lean = values[Math.floor(rnd() * 3)]
      const full = {}
      for (const id of PRAKRITI_IDS) {
        const r = rnd()
        full[id] = r < 0.5 ? lean : r < 0.65 ? MIXED : values[Math.floor(rnd() * 3)]
      }
      const partial = {}
      let next = nextPrakritiQuestion(partial)
      while (next) {
        partial[next] = full[next]
        next = nextPrakritiQuestion(partial)
      }
      asked += Object.keys(partial).length
      expect(isPrakritiDone(partial)).toBe(true)
      expect(scorePrakriti(partial).type).toBe(scorePrakriti(full).type)
      if (Object.keys(partial).length < 24) expect(prakritiOutcome(partial).determined).toBe(true)
    }
    console.log(`[adaptive + mixes] 1500 runs: avg ${(asked / 1500).toFixed(2)} of 24 questions`)
  })
})
