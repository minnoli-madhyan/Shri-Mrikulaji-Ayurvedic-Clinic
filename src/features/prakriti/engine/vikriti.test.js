import { describe, it, expect } from 'vitest'
import { scoreVikriti, vikritiStatus } from './vikriti.js'

const ans = (...vals) => Object.fromEntries(vals.map((v, i) => [`v${i + 1}`, v]))
const EVEN = { V: 34, P: 33, K: 33 }

describe('vikritiStatus', () => {
  it('0–1 normal, 2 mild, ≥3 high', () => {
    expect(vikritiStatus(0)).toBe('normal')
    expect(vikritiStatus(1)).toBe('normal')
    expect(vikritiStatus(2)).toBe('mild')
    expect(vikritiStatus(3)).toBe('high')
    expect(vikritiStatus(6)).toBe('high')
  })
})

describe('scoreVikriti', () => {
  it('all balanced → sama', () => {
    expect(scoreVikriti(ans('0', '0', '0', '0', '0', '0'), EVEN)).toEqual({
      counts: { V: 0, P: 0, K: 0 },
      status: { V: 'normal', P: 'normal', K: 'normal' },
      sama: true,
      aggravated: [],
      primaryAggravated: null,
    })
  })
  it('one of each → still sama', () => {
    const r = scoreVikriti(ans('V', 'P', 'K', '0', '0', '0'), EVEN)
    expect(r.sama).toBe(true)
    expect(r.primaryAggravated).toBeNull()
  })
  it('two Vata → mild, primary V', () => {
    const r = scoreVikriti(ans('V', 'V', '0', '0', 'P', '0'), EVEN)
    expect(r.status).toEqual({ V: 'mild', P: 'normal', K: 'normal' })
    expect(r.sama).toBe(false)
    expect(r.aggravated).toEqual(['V'])
    expect(r.primaryAggravated).toBe('V')
  })
  it('three Pitta → high', () => {
    const r = scoreVikriti(ans('P', 'P', 'P', 'K', 'K', '0'), EVEN)
    expect(r.status).toEqual({ V: 'normal', P: 'high', K: 'mild' })
    expect(r.aggravated).toEqual(['P', 'K'])
    expect(r.primaryAggravated).toBe('P')
  })
  it('tie on count → higher Prakriti % wins', () => {
    const r = scoreVikriti(ans('V', 'V', 'V', 'K', 'K', 'K'), { V: 20, P: 30, K: 50 })
    expect(r.primaryAggravated).toBe('K')
    expect(r.aggravated).toEqual(['K', 'V'])
  })
  it('tie on count and Prakriti % → V, P, K order', () => {
    expect(scoreVikriti(ans('K', 'K', 'K', 'V', 'V', 'V'), { V: 40, P: 20, K: 40 }).primaryAggravated).toBe('V')
    expect(scoreVikriti(ans('K', 'K', 'P', 'P', '0', '0'), { V: 20, P: 40, K: 40 }).primaryAggravated).toBe('P')
  })
})
