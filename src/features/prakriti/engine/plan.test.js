import { describe, it, expect } from 'vitest'
import { pickFocusDosha, pickVihara, buildPlan, dietExcludedTags } from './plan.js'
import { ITEMS, PROFILES, SHARIRA_VIHARA, COMMON, NOTES } from '../content/recommendations.js'

const prak = (type, order) => ({ type, order })
const noVik = { primaryAggravated: null }

function plan({ input = {}, prakriti = prak('vata', ['V', 'P', 'K']), vikriti = noVik, sharira = 'madhyama', thinFat = false, redFlags = [] } = {}) {
  return buildPlan(
    { age: 40, diet: 'nonveg', conditions: [], ...input },
    { prakriti, vikriti, sharira, dhatu: { thinFat }, safety: { redFlags, cautions: [] } },
  )
}
const allIds = (p) => [...p.ahara.tastes, ...p.ahara.favour, ...p.ahara.limit, ...p.vihara, ...p.dinacharya, ...p.notes]
const tagged = (ids, tag) => ids.filter((id) => ITEMS[id].tags.includes(tag))

describe('focusDosha', () => {
  it('uses Vikriti primaryAggravated first', () => {
    expect(pickFocusDosha(prak('vata', ['V', 'P', 'K']), { primaryAggravated: 'P' })).toBe('pitta')
  })
  it('else Prakriti D1 for eka', () => {
    expect(pickFocusDosha(prak('kapha', ['K', 'V', 'P']), noVik)).toBe('kapha')
  })
  it('else Prakriti D1 for dwandwa', () => {
    expect(pickFocusDosha(prak('vata-kapha', ['K', 'V', 'P']), noVik)).toBe('kapha')
  })
  it('sama for tridosha', () => {
    expect(pickFocusDosha(prak('tridosha', ['K', 'P', 'V']), noVik)).toBe('sama')
  })
})

describe('vihara', () => {
  it('karshya overrides the dosha profile; dosha notes are still added', () => {
    expect(pickVihara('karshya', 'kapha')).toEqual([...SHARIRA_VIHARA.karshya, 'vihara.note.kapha'])
  })
  it('sthulata overrides the dosha profile', () => {
    expect(pickVihara('sthulata', 'vata')).toEqual([...SHARIRA_VIHARA.sthulata, 'vihara.note.vata'])
  })
  it('madhyama uses the focusDosha profile', () => {
    expect(pickVihara('madhyama', 'pitta')).toEqual([...PROFILES.pitta.vihara, 'vihara.note.pitta'])
  })
})

describe('ahara and dinacharya come from the focus profile', () => {
  it('pitta', () => {
    const p = plan({ prakriti: prak('pitta', ['P', 'V', 'K']) })
    expect(p.focusDosha).toBe('pitta')
    expect(p.ahara).toEqual({ tastes: PROFILES.pitta.tastes, favour: PROFILES.pitta.favour, limit: PROFILES.pitta.limit })
    expect(p.dinacharya).toEqual(PROFILES.pitta.dinacharya)
  })
  it('sama for tridosha', () => {
    const p = plan({ prakriti: prak('tridosha', ['K', 'P', 'V']) })
    expect(p.focusDosha).toBe('sama')
    expect(p.ahara.tastes).toEqual(['taste.allSix'])
  })
})

describe('diet filters', () => {
  it('tag lists per diet', () => {
    expect(dietExcludedTags('nonveg')).toEqual([])
    expect(dietExcludedTags('egg')).toEqual(['nonveg'])
    expect(dietExcludedTags('veg')).toEqual(['nonveg', 'egg'])
    expect(dietExcludedTags('jain')).toEqual(['nonveg', 'egg', 'onionGarlic'])
  })
  it('nonveg keeps everything', () => {
    const p = plan({ input: { diet: 'nonveg' } })
    expect(p.ahara.favour).toContain('food.eggs')
    expect(p.ahara.favour).toContain('food.meatSoup')
  })
  it('egg keeps eggs, drops meat', () => {
    const p = plan({ input: { diet: 'egg' } })
    expect(p.ahara.favour).toContain('food.eggs')
    expect(p.ahara.favour).not.toContain('food.meatSoup')
  })
  it('veg drops eggs and meat', () => {
    const ids = allIds(plan({ input: { diet: 'veg' } }))
    expect(tagged(ids, 'nonveg')).toEqual([])
    expect(tagged(ids, 'egg')).toEqual([])
  })
  it('jain also drops onion/garlic', () => {
    const p = plan({ input: { diet: 'jain' }, prakriti: prak('kapha', ['K', 'P', 'V']) })
    const ids = allIds(p)
    expect(tagged(ids, 'onionGarlic')).toEqual([])
    expect(tagged(ids, 'nonveg')).toEqual([])
    expect(p.ahara.favour).toContain('food.millets')
  })
})

describe('highIntensity filter', () => {
  const kapha = prak('kapha', ['K', 'P', 'V'])
  it('kept for a healthy adult under 65', () => {
    const p = plan({ prakriti: kapha })
    expect(p.vihara).toContain('vihara.hiit')
    expect(p.vihara).toContain('vihara.kapalbhati')
  })
  it('removed on any red flag', () => {
    const p = plan({ prakriti: kapha, redFlags: ['waistHigh'] })
    expect(tagged(p.vihara, 'highIntensity')).toEqual([])
    expect(p.vihara).toContain('vihara.briskCardio')
  })
  it('removed at age 65+, with the age65 note', () => {
    const p = plan({ prakriti: kapha, sharira: 'sthulata', input: { age: 65 } })
    expect(tagged(p.vihara, 'highIntensity')).toEqual([])
    expect(p.notes).toContain(NOTES.age65)
  })
})

describe('condition substitutions', () => {
  it('diabetes removes sweet/ghee and adds the diabetes note', () => {
    const p = plan({ input: { conditions: ['diabetes'] } })
    expect(p.ahara.tastes).not.toContain('taste.sweet')
    expect(p.ahara.favour).not.toContain('food.ghee')
    expect(p.notes).toContain(NOTES.diabetes)
  })
  it('diabetes leaves limit lists alone and adds no note when nothing was removed', () => {
    const p = plan({ input: { conditions: ['diabetes'] }, prakriti: prak('kapha', ['K', 'P', 'V']) })
    expect(p.ahara.limit).toContain('limit.sugar')
    expect(p.notes).not.toContain(NOTES.diabetes)
  })
  it('highBp removes salt items and adds the BP note', () => {
    const p = plan({ input: { conditions: ['highBp'] } })
    expect(p.ahara.tastes).not.toContain('taste.salty')
    expect(p.notes).toContain(NOTES.highBp)
  })
  it('highBp keeps "limit sour pickles"', () => {
    const p = plan({ input: { conditions: ['highBp'] }, prakriti: prak('pitta', ['P', 'V', 'K']) })
    expect(p.ahara.limit).toContain('limit.sourPickles')
  })
})

describe('notes', () => {
  it('thinFat note', () => {
    expect(plan({ thinFat: true }).notes).toContain(NOTES.thinFat)
  })
  it('closing note is always last', () => {
    const cases = [
      plan(),
      plan({ thinFat: true, input: { age: 70, conditions: ['diabetes', 'highBp'] }, redFlags: ['condition:diabetes'] }),
      plan({ prakriti: prak('tridosha', ['V', 'P', 'K']), input: { diet: 'jain' } }),
    ]
    for (const p of cases) expect(p.notes.at(-1)).toBe(COMMON.closing)
  })
  it('produces no duplicate ids within a list', () => {
    const p = plan({ sharira: 'karshya' })
    for (const list of [p.ahara.tastes, p.ahara.favour, p.ahara.limit, p.vihara, p.dinacharya, p.notes]) {
      expect(new Set(list).size).toBe(list.length)
    }
  })
})

describe('content data integrity', () => {
  const referenced = [
    ...Object.values(PROFILES).flatMap((p) => Object.values(p).flat()),
    ...Object.values(SHARIRA_VIHARA).flat(),
    ...Object.values(COMMON),
    NOTES.diabetes,
    NOTES.highBp,
    NOTES.recomposition,
    NOTES.age65,
    NOTES.thinFat,
    NOTES.bfEstimate,
    ...Object.values(NOTES.blocked),
  ]
  it('every referenced id exists in ITEMS with en and hi text', () => {
    for (const id of referenced) {
      expect(ITEMS[id], id).toBeDefined()
      expect(ITEMS[id].en.trim(), `${id}.en`).not.toBe('')
      expect(ITEMS[id].hi.trim(), `${id}.hi`).not.toBe('')
      expect(Array.isArray(ITEMS[id].tags), `${id}.tags`).toBe(true)
    }
  })
  it('every profile has all six lists', () => {
    for (const key of ['vata', 'pitta', 'kapha', 'sama']) {
      expect(Object.keys(PROFILES[key]).sort()).toEqual(['dinacharya', 'favour', 'limit', 'notes', 'tastes', 'vihara'])
    }
  })
  it('only known tags are used', () => {
    const known = ['nonveg', 'egg', 'onionGarlic', 'highIntensity', 'sweet', 'ghee', 'salt', 'dairy']
    for (const [id, item] of Object.entries(ITEMS)) {
      for (const t of item.tags) expect(known, `${id}:${t}`).toContain(t)
    }
  })
  it('Hindi text is in Devanagari', () => {
    for (const [id, item] of Object.entries(ITEMS)) expect(/[ऀ-ॿ]/.test(item.hi), id).toBe(true)
  })
})
