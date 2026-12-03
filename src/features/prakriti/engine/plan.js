// Picks and merges recommendation ids into a personal plan.
//
// Judgement calls (spec silent):
// - Filters apply to tastes, favour, vihara and dinacharya — never to `limit`
//   (removing "limit sour pickles" for high BP would be backwards).
// - "Replaced with the diabetes note": sweet/ghee items are dropped and the
//   diabetes note is added once to plan.notes (only if something was dropped).
//   Same pattern for salt items and the high-BP note.
// - plan.notes order: thinFat, age65, diabetes, highBp, closing (always last).
//   Calorie-target reasons/notes live in body.calorieTarget, not here.
// - Dosha timing/precaution notes (PROFILES[x].notes) are appended to vihara.
import { PROFILES, SHARIRA_VIHARA, COMMON, NOTES, ITEMS } from '../content/recommendations.js'
import { DOSHA_NAME } from './prakriti.js'

/** @typedef {'vata'|'pitta'|'kapha'|'sama'} FocusDosha */

/**
 * @param {{type:string, order:string[]}} prakriti
 * @param {{primaryAggravated:string|null}} vikriti
 * @returns {FocusDosha}
 */
export function pickFocusDosha(prakriti, vikriti) {
  if (vikriti.primaryAggravated) return DOSHA_NAME[vikriti.primaryAggravated]
  if (prakriti.type === 'tridosha') return 'sama'
  return DOSHA_NAME[prakriti.order[0]]
}

/** @param {'karshya'|'madhyama'|'sthulata'} sharira @param {FocusDosha} focus @returns {string[]} */
export function pickVihara(sharira, focus) {
  const base = SHARIRA_VIHARA[sharira] ?? PROFILES[focus].vihara
  return unique([...base, ...PROFILES[focus].notes])
}

/** Tags to remove for a diet. @param {'veg'|'egg'|'nonveg'|'jain'} diet */
export function dietExcludedTags(diet) {
  switch (diet) {
    case 'veg':
      return ['nonveg', 'egg']
    case 'egg':
      return ['nonveg']
    case 'jain':
      return ['nonveg', 'egg', 'onionGarlic']
    default:
      return []
  }
}

const tagsOf = (id) => ITEMS[id]?.tags ?? []
const hasAny = (id, tags) => tagsOf(id).some((t) => tags.includes(t))
const unique = (ids) => [...new Set(ids)]

/**
 * @param {{age:number, diet:string, conditions?:string[]}} input
 * @param {{prakriti:{type:string, order:string[]}, vikriti:{primaryAggravated:string|null},
 *          sharira:'karshya'|'madhyama'|'sthulata', dhatu:{thinFat:boolean},
 *          safety:{redFlags:string[]}}} ctx
 */
export function buildPlan(input, { prakriti, vikriti, sharira, dhatu, safety }) {
  const focusDosha = pickFocusDosha(prakriti, vikriti)
  const profile = PROFILES[focusDosha]
  const conditions = input.conditions ?? []

  const removeTags = [...dietExcludedTags(input.diet)]
  if (safety.redFlags.length > 0 || input.age >= 65) removeTags.push('highIntensity')
  const diabetic = conditions.includes('diabetes')
  const highBp = conditions.includes('highBp')
  if (diabetic) removeTags.push('sweet', 'ghee')
  if (highBp) removeTags.push('salt')

  const dropped = new Set()
  const filter = (ids) =>
    ids.filter((id) => {
      if (!hasAny(id, removeTags)) return true
      tagsOf(id).forEach((t) => dropped.add(t))
      return false
    })

  const ahara = {
    tastes: filter(profile.tastes),
    favour: filter(profile.favour),
    limit: [...profile.limit],
  }
  const vihara = filter(pickVihara(sharira, focusDosha))
  const dinacharya = filter(profile.dinacharya)

  const notes = []
  if (dhatu.thinFat) notes.push(NOTES.thinFat)
  if (input.age >= 65) notes.push(NOTES.age65)
  if (diabetic && (dropped.has('sweet') || dropped.has('ghee'))) notes.push(NOTES.diabetes)
  if (highBp && dropped.has('salt')) notes.push(NOTES.highBp)
  notes.push(COMMON.closing)

  return { focusDosha, ahara, vihara, dinacharya, notes }
}
