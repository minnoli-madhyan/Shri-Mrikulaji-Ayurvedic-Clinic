import { describe, it, expect } from 'vitest'
import {
  REQUIRED_PRAKRITI,
  PRAKRITI_ORDER,
  prakritiOutcome,
  nextPrakritiQuestion,
  isPrakritiDone,
} from './adaptive.js'
import { PRAKRITI_IDS, scorePrakriti } from './prakriti.js'

const all = (d) => Object.fromEntries(PRAKRITI_IDS.map((id) => [id, d]))
const only = (ids, d) => Object.fromEntries(ids.map((id) => [id, d]))

/** Seeded LCG (no Math.random) → [0, 1). */
function lcg(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Ask questions in engine order until it says done; returns the answers given. */
function replay(full) {
  const asked = {}
  for (let i = 0; i < 25; i++) {
    const q = nextPrakritiQuestion(asked)
    if (q === null) return asked
    asked[q] = full[q]
  }
  throw new Error('nextPrakritiQuestion did not finish')
}

describe('question order', () => {
  it('required first, then weight 1.5, then weight 1.0, each in q order', () => {
    expect(REQUIRED_PRAKRITI).toEqual(['q1', 'q3', 'q5', 'q6', 'q7', 'q8', 'q12', 'q13'])
    expect(PRAKRITI_ORDER).toEqual([
      'q1', 'q3', 'q5', 'q6', 'q7', 'q8', 'q12', 'q13',
      'q2', 'q4', 'q9', 'q10',
      'q11', 'q14', 'q15', 'q16', 'q17', 'q18', 'q19', 'q20', 'q21', 'q22', 'q23', 'q24',
    ])
    expect(new Set(PRAKRITI_ORDER).size).toBe(24)
  })
  it('starts with q1 and walks the order', () => {
    expect(nextPrakritiQuestion({})).toBe('q1')
    expect(nextPrakritiQuestion({ q1: 'V' })).toBe('q3')
    expect(nextPrakritiQuestion(only(['q1', 'q3', 'q5', 'q6', 'q7', 'q8', 'q12'], 'P'))).toBe('q13')
  })
  it('always asks every required question, even when the type is already settled', () => {
    // The 16 non-required answers all V already settle vata, but the 8 required are still asked.
    const a = only(PRAKRITI_IDS.filter((id) => !REQUIRED_PRAKRITI.includes(id)), 'V')
    expect(prakritiOutcome(a)).toMatchObject({ determined: true, type: 'vata' })
    expect(nextPrakritiQuestion(a)).toBe('q1')
    expect(isPrakritiDone(a)).toBe(false)
    const almost = { ...all('V') }
    delete almost.q13
    expect(prakritiOutcome(almost)).toMatchObject({ determined: true, type: 'vata' })
    expect(nextPrakritiQuestion(almost)).toBe('q13')
    expect(isPrakritiDone(almost)).toBe(false)
  })
  it('returns null when all 24 are answered', () => {
    expect(nextPrakritiQuestion(all('K'))).toBeNull()
    expect(isPrakritiDone(all('K'))).toBe(true)
  })
  it('ignores invalid values (treated as unanswered)', () => {
    expect(nextPrakritiQuestion({ q1: '0' })).toBe('q1')
  })
})

describe('prakritiOutcome', () => {
  it('nothing answered: every type is still possible', () => {
    const o = prakritiOutcome({})
    expect(o.determined).toBe(false)
    expect(o.type).toBeNull()
    expect(o.possibleTypes.sort()).toEqual(['kapha', 'pitta', 'pitta-kapha', 'tridosha', 'vata', 'vata-kapha', 'vata-pitta'])
  })
  it('everything answered: determined, equals the normal score', () => {
    const a = { ...all('P'), q1: 'V', q20: 'K' }
    expect(prakritiOutcome(a)).toEqual({ determined: true, type: scorePrakriti(a).type, possibleTypes: [scorePrakriti(a).type] })
  })
  it('only the required 8, all V: not yet determined', () => {
    const o = prakritiOutcome(only(REQUIRED_PRAKRITI, 'V'))
    expect(o.determined).toBe(false)
    expect(o.possibleTypes).toContain('vata')
    expect(o.possibleTypes.length).toBeGreaterThan(1)
  })
  it('a strong lead settles early', () => {
    // 8 required + q2, q4, q9, q10 + q11, q14..q17 all V = 9 × 1.5 + ... : remaining 7 light questions cannot catch up.
    const ids = PRAKRITI_ORDER.slice(0, 17)
    const o = prakritiOutcome(only(ids, 'V'))
    expect(o).toEqual({ determined: true, type: 'vata', possibleTypes: ['vata'] })
    expect(nextPrakritiQuestion(only(ids, 'V'))).toBeNull()
  })
  it('determined result matches every completion (brute force on the last 4 questions)', () => {
    const base = only(PRAKRITI_ORDER.slice(0, 20), 'V')
    Object.assign(base, { q3: 'P', q12: 'K', q2: 'P' })
    const rest = PRAKRITI_ORDER.slice(20)
    const seen = new Set()
    for (let m = 0; m < 3 ** rest.length; m++) {
      const a = { ...base }
      rest.forEach((id, i) => (a[id] = 'VPK'[Math.floor(m / 3 ** i) % 3]))
      seen.add(scorePrakriti(a).type)
    }
    const o = prakritiOutcome(base)
    expect(new Set(o.possibleTypes)).toEqual(seen)
    expect(o.determined).toBe(seen.size === 1 && scorePrakriti(base).type === [...seen][0])
  })
})

describe('adaptive replay gives the same type as answering all 24 (property test)', () => {
  // Profiles: chance of picking V and P (rest K). Covers balanced, single and dual-dominant people.
  const PROFILES = [
    ['uniform', 1 / 3, 1 / 3],
    ['vata-leaning', 0.7, 0.15],
    ['pitta-leaning', 0.15, 0.7],
    ['kapha-leaning', 0.15, 0.15],
    ['vata-pitta', 0.45, 0.45],
    ['pitta-kapha', 0.1, 0.45],
  ]
  const RUNS = 3000

  it(`${RUNS} seeded random answer sets`, () => {
    const rnd = lcg(20261202)
    const stats = Object.fromEntries(PROFILES.map(([name]) => [name, { n: 0, sum: 0, min: 24, max: 0 }]))
    let sum = 0
    let min = 24
    let max = 0
    for (let n = 0; n < RUNS; n++) {
      const [name, pv, pp] = PROFILES[n % PROFILES.length]
      const full = {}
      for (const id of PRAKRITI_IDS) {
        const r = rnd()
        full[id] = r < pv ? 'V' : r < pv + pp ? 'P' : 'K'
      }
      const asked = replay(full)
      const count = Object.keys(asked).length
      for (const id of REQUIRED_PRAKRITI) expect(asked[id]).toBe(full[id])
      expect(scorePrakriti(asked).type).toBe(scorePrakriti(full).type)
      const s = stats[name]
      s.n++
      s.sum += count
      s.min = Math.min(s.min, count)
      s.max = Math.max(s.max, count)
      sum += count
      min = Math.min(min, count)
      max = Math.max(max, count)
    }
    console.log(
      `[adaptive Prakriti] ${RUNS} runs: avg ${(sum / RUNS).toFixed(2)} of 24 questions (min ${min}, max ${max})\n` +
        PROFILES.map(([name]) => {
          const s = stats[name]
          return `  ${name.padEnd(14)} avg ${(s.sum / s.n).toFixed(2)}  min ${s.min}  max ${s.max}`
        }).join('\n'),
    )
    expect(min).toBeGreaterThanOrEqual(REQUIRED_PRAKRITI.length)
  })
})
