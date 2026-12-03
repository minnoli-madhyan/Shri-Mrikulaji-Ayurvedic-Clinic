// Prakriti (birth constitution) scoring and 7-type classification.

/** @typedef {'V'|'P'|'K'} Dosha */
/** Answer value meaning "a mix of all three": the question's weight is split equally. */
export const MIXED = 'M'
/** @typedef {'vata'|'pitta'|'kapha'|'vata-pitta'|'pitta-kapha'|'vata-kapha'|'tridosha'} PrakritiType */

export const DOSHAS = /** @type {const} */ (['V', 'P', 'K'])
export const DOSHA_NAME = Object.freeze({ V: 'vata', P: 'pitta', K: 'kapha' })
export const PRAKRITI_IDS = Array.from({ length: 24 }, (_, i) => `q${i + 1}`)

/** Q1–Q10 weigh 1.5, Q11–Q24 weigh 1.0. @param {string} qId */
export function questionWeight(qId) {
  const n = Number(qId.slice(1))
  return n <= 10 ? 1.5 : 1.0
}

/**
 * Raw weighted scores. Unknown ids / values are ignored.
 * @param {Record<string, Dosha>} answers @returns {{V:number,P:number,K:number}}
 */
export function rawScores(answers) {
  const raw = { V: 0, P: 0, K: 0 }
  for (const id of PRAKRITI_IDS) {
    const a = answers?.[id]
    if (Object.hasOwn(raw, a)) raw[a] += questionWeight(id)
    else if (a === MIXED) for (const d of DOSHAS) raw[d] += questionWeight(id) / 3
  }
  return raw
}

/**
 * Percentages rounded with the largest-remainder method so they sum to 100.
 * Equal remainders are resolved in V, P, K order.
 * @param {{V:number,P:number,K:number}} raw @returns {{V:number,P:number,K:number}}
 */
export function toPercentages(raw) {
  const total = raw.V + raw.P + raw.K
  if (total === 0) return { V: 0, P: 0, K: 0 }
  const exact = DOSHAS.map((d) => (raw[d] / total) * 100)
  const floors = exact.map(Math.floor)
  let left = 100 - floors.reduce((a, b) => a + b, 0)
  const byRemainder = [0, 1, 2].sort((a, b) => exact[b] - floors[b] - (exact[a] - floors[a]) || a - b)
  for (const i of byRemainder) {
    if (left <= 0) break
    floors[i] += 1
    left -= 1
  }
  return { V: floors[0], P: floors[1], K: floors[2] }
}

/** Doshas sorted by % descending; ties keep V, P, K order. @param {{V:number,P:number,K:number}} pct */
export function sortDoshas(pct) {
  return [...DOSHAS].sort((a, b) => pct[b] - pct[a])
}

/**
 * Canonical (unordered) id for a pair, e.g. ('K','V') → 'vata-kapha'.
 * @param {Dosha} a @param {Dosha} b
 */
export function pairId(a, b) {
  const [x, y] = [a, b].sort((m, n) => DOSHAS.indexOf(m) - DOSHAS.indexOf(n))
  return `${DOSHA_NAME[x]}-${DOSHA_NAME[y]}`
}

/**
 * Classify from integer percentages.
 * @param {{V:number,P:number,K:number}} pct @returns {PrakritiType}
 */
export function classifyPrakriti(pct) {
  const [d1, d2, d3] = sortDoshas(pct)
  if (pct[d1] - pct[d3] <= 10) return 'tridosha'
  if (pct[d1] >= 50 && pct[d1] - pct[d2] >= 15) return /** @type {PrakritiType} */ (DOSHA_NAME[d1])
  return /** @type {PrakritiType} */ (pairId(d1, d2))
}

/**
 * Full Prakriti result.
 * @param {Record<string, Dosha>} answers
 * @returns {{pct:{V:number,P:number,K:number}, type:PrakritiType, order:Dosha[]}}
 */
export function scorePrakriti(answers) {
  const pct = toPercentages(rawScores(answers))
  return { pct, type: classifyPrakriti(pct), order: sortDoshas(pct) }
}
