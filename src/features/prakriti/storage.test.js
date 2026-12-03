import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import {
  saveReport,
  listReports,
  getReport,
  deleteReport,
  deleteAll,
  loadDraft,
  saveDraft,
  clearDraft,
  exportReports,
  importReports,
  isValidReport,
  DRAFT_KEY,
  REPORTS_KEY,
  MAX_REPORTS,
} from './storage.js'
import { runAssessment } from './engine/index.js'

class MemoryStorage {
  constructor() {
    this.map = new Map()
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null
  }
  setItem(k, v) {
    this.map.set(k, String(v))
  }
  removeItem(k) {
    this.map.delete(k)
  }
  clear() {
    this.map.clear()
  }
}

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
let mem
beforeEach(() => {
  mem = new MemoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: mem, configurable: true, writable: true })
})
afterAll(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original)
  else delete globalThis.localStorage
})

const INPUT = {
  profileName: 'Ravi',
  age: 28,
  sex: 'male',
  heightCm: 178,
  weightKg: 62,
  waistCm: null,
  activity: 'light',
  goal: 'maintain',
  diet: 'veg',
  pregnantOrBreastfeeding: false,
  conditions: [],
  prakritiAnswers: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`q${i + 1}`, ['V', 'P', 'K'][i % 3]])),
  vikritiAnswers: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`v${i + 1}`, '0'])),
}

const makeReport = (id, day = 1) =>
  runAssessment(INPUT, { id, now: new Date(Date.UTC(2026, 10, day, 10)) })

describe('reports', () => {
  it('starts empty', () => {
    expect(listReports()).toEqual([])
    expect(getReport('x')).toBeNull()
  })

  it('saves and reads back, newest first', () => {
    expect(saveReport(makeReport('a', 1))).toBe(true)
    expect(saveReport(makeReport('b', 3))).toBe(true)
    expect(saveReport(makeReport('c', 2))).toBe(true)
    expect(listReports().map((r) => r.id)).toEqual(['b', 'c', 'a'])
    expect(getReport('c').id).toBe('c')
  })

  it('replaces a report with the same id', () => {
    saveReport(makeReport('a', 1))
    saveReport(makeReport('a', 2))
    expect(listReports()).toHaveLength(1)
    expect(listReports()[0].createdAt).toContain('2026-11-02')
  })

  it('keeps at most 20 reports, dropping the oldest', () => {
    for (let d = 1; d <= 25; d++) saveReport(makeReport(`r${d}`, d))
    const ids = listReports().map((r) => r.id)
    expect(ids).toHaveLength(MAX_REPORTS)
    expect(ids[0]).toBe('r25')
    expect(ids).not.toContain('r5')
    expect(ids).toContain('r6')
  })

  it('rejects invalid reports', () => {
    expect(saveReport({ id: 'x', version: 2 })).toBe(false)
    expect(listReports()).toEqual([])
  })

  it('deletes one and all', () => {
    saveReport(makeReport('a', 1))
    saveReport(makeReport('b', 2))
    deleteReport('a')
    expect(listReports().map((r) => r.id)).toEqual(['b'])
    deleteAll()
    expect(listReports()).toEqual([])
    expect(mem.getItem(REPORTS_KEY)).toBeNull()
  })

  it('ignores corrupt stored data', () => {
    mem.setItem(REPORTS_KEY, '{not json')
    expect(listReports()).toEqual([])
    mem.setItem(REPORTS_KEY, JSON.stringify([{ id: 'junk' }, makeReport('ok')]))
    expect(listReports().map((r) => r.id)).toEqual(['ok'])
  })
})

describe('draft', () => {
  it('saves, loads and clears', () => {
    expect(loadDraft()).toBeNull()
    saveDraft(2, { age: '30' }, new Date('2026-12-02T00:00:00Z'))
    expect(loadDraft()).toEqual({ step: 2, input: { age: '30' }, updatedAt: '2026-12-02T00:00:00.000Z' })
    saveDraft(3, { age: '30' }, new Date('2026-12-02T00:00:00Z'), 'v:v2')
    expect(loadDraft()).toEqual({ step: 3, input: { age: '30' }, updatedAt: '2026-12-02T00:00:00.000Z', screen: 'v:v2' })
    clearDraft()
    expect(loadDraft()).toBeNull()
    expect(mem.getItem(DRAFT_KEY)).toBeNull()
  })

  it('falls back to step 1 for a bad step', () => {
    mem.setItem(DRAFT_KEY, JSON.stringify({ step: 9, input: {} }))
    expect(loadDraft().step).toBe(1)
  })

  it('returns null for a malformed draft', () => {
    mem.setItem(DRAFT_KEY, JSON.stringify({ step: 1 }))
    expect(loadDraft()).toBeNull()
  })
})

describe('export / import', () => {
  it('round-trips through export', () => {
    saveReport(makeReport('a', 1))
    saveReport(makeReport('b', 2))
    const text = exportReports()
    deleteAll()
    expect(importReports(text)).toEqual({ added: 2, skipped: 0 })
    expect(listReports().map((r) => r.id)).toEqual(['b', 'a'])
  })

  it('skips duplicates by id and invalid entries', () => {
    saveReport(makeReport('a', 1))
    const text = JSON.stringify({ version: 1, reports: [makeReport('a', 1), makeReport('b', 2), { id: 'bad', version: 1 }] })
    expect(importReports(text)).toEqual({ added: 1, skipped: 2 })
    expect(listReports()).toHaveLength(2)
  })

  it('accepts a bare array', () => {
    expect(importReports(JSON.stringify([makeReport('z', 5)]))).toEqual({ added: 1, skipped: 0 })
  })

  it('throws on unreadable or foreign files', () => {
    expect(() => importReports('nope')).toThrow()
    expect(() => importReports(JSON.stringify({ version: 2, reports: [] }))).toThrow()
    expect(() => importReports(JSON.stringify({ hello: 1 }))).toThrow()
  })

  it('rejects reports with the wrong version', () => {
    const r = { ...makeReport('v', 1), version: 2 }
    expect(isValidReport(r)).toBe(false)
    expect(importReports(JSON.stringify([r]))).toEqual({ added: 0, skipped: 1 })
  })
})

describe('storage unavailable', () => {
  it('never throws when localStorage throws', () => {
    const boom = () => {
      throw new Error('denied')
    }
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: boom, setItem: boom, removeItem: boom },
    })
    expect(listReports()).toEqual([])
    expect(saveReport(makeReport('a'))).toBe(false)
    expect(saveDraft(1, {})).toBe(false)
    expect(loadDraft()).toBeNull()
    expect(clearDraft()).toBe(false)
    expect(deleteAll()).toBe(false)
  })

  it('never throws when the localStorage getter throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError')
      },
    })
    expect(listReports()).toEqual([])
    expect(saveDraft(1, {})).toBe(false)
  })
})
