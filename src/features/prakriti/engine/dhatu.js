// Dhatu (Meda, Mamsa, Asthi, Rasa), Agni and Sharira assessment.
// All BMI / FFMI comparisons use the rounded values shown in the report.

/** @typedef {'kshaya'|'sama'|'vriddhi'} DhatuState */

const VOTE = Object.freeze({ V: 'kshaya', P: 'sama', K: 'vriddhi' })

/** @param {number} bmi @param {string} bfBand @returns {DhatuState} */
export function assessMeda(bmi, bfBand) {
  if (bmi < 18.5) return 'kshaya'
  if (bmi >= 23 || bfBand === 'high') return 'vriddhi'
  return 'sama'
}

/** Normal BMI band but high body fat. @param {number} bmi @param {string} bfBand */
export function isThinFat(bmi, bfBand) {
  return bmi < 23 && bfBand === 'high'
}

/** ESPEN FFMI cut-offs. @param {number} ffmi @param {'male'|'female'} sex @returns {DhatuState} */
export function assessMamsa(ffmi, sex) {
  const [low, high] = sex === 'male' ? [17, 21] : [15, 17.5]
  if (ffmi < low) return 'kshaya'
  if (ffmi > high) return 'vriddhi'
  return 'sama'
}

/** Asthi: Q1, Q12, Q13. 2+ identical votes win, else sama. @param {Record<string,string>} pa @returns {DhatuState} */
export function assessAsthi(pa) {
  const tally = { kshaya: 0, sama: 0, vriddhi: 0 }
  for (const id of ['q1', 'q12', 'q13']) {
    const v = Object.hasOwn(VOTE, pa?.[id]) ? VOTE[pa[id]] : null
    if (v) tally[v] += 1
  }
  if (tally.kshaya >= 2) return 'kshaya'
  if (tally.vriddhi >= 2) return 'vriddhi'
  return 'sama'
}

/**
 * Rasa: Q3, Q7, Q8 + VQ4 ('0' = balanced counts as a sama vote).
 * Kshaya/vriddhi needs ≥ 2 votes and more than the opposite side.
 * @param {Record<string,string>} pa @param {Record<string,string>} va @returns {DhatuState}
 */
export function assessRasa(pa, va) {
  const votes = [pa?.q3, pa?.q7, pa?.q8, va?.v4]
  const k = votes.filter((v) => v === 'V').length
  const vr = votes.filter((v) => v === 'K').length
  if (k >= 2 && k > vr) return 'kshaya'
  if (vr >= 2 && vr > k) return 'vriddhi'
  return 'sama'
}

const AGNI = Object.freeze({ V: 'vishama', P: 'tikshna', K: 'manda' })

/**
 * Agni: Q5, Q6 + VQ1 (VQ1 balanced gives no vote).
 * @param {Record<string,string>} pa @param {Record<string,string>} va
 * @returns {'vishama'|'tikshna'|'manda'|'sama'}
 */
export function assessAgni(pa, va) {
  const tally = { V: 0, P: 0, K: 0 }
  for (const v of [pa?.q5, pa?.q6, va?.v1]) if (Object.hasOwn(tally, v)) tally[v] += 1
  const winner = ['V', 'P', 'K'].find((d) => tally[d] >= 2)
  if (winner) return AGNI[winner]
  // No dosha has 2 votes: fall back to VQ1. A missing VQ1 is treated as balanced.
  return Object.hasOwn(AGNI, va?.v1) ? AGNI[va.v1] : 'sama'
}

/**
 * @param {number} bmi @param {DhatuState} meda @param {DhatuState} mamsa
 * @returns {'karshya'|'madhyama'|'sthulata'}
 */
export function assessSharira(bmi, meda, mamsa) {
  if (bmi < 18.5 || (meda === 'kshaya' && mamsa === 'kshaya')) return 'karshya'
  if (bmi >= 25 || (meda === 'vriddhi' && bmi >= 23)) return 'sthulata'
  return 'madhyama'
}

/**
 * @param {{sex:'male'|'female', prakritiAnswers:Record<string,string>, vikritiAnswers:Record<string,string>}} input
 * @param {{bmi:number, ffmi:number, bodyFat:{band:string}}} body
 */
export function assessDhatu(input, body) {
  const meda = assessMeda(body.bmi, body.bodyFat.band)
  const mamsa = assessMamsa(body.ffmi, input.sex)
  return {
    dhatu: {
      meda,
      mamsa,
      asthi: assessAsthi(input.prakritiAnswers),
      rasa: assessRasa(input.prakritiAnswers, input.vikritiAnswers),
      thinFat: isThinFat(body.bmi, body.bodyFat.band),
    },
    agni: assessAgni(input.prakritiAnswers, input.vikritiAnswers),
    sharira: assessSharira(body.bmi, meda, mamsa),
  }
}
