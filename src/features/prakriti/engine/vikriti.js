// Vikriti (current imbalance, last 2 weeks).
import { DOSHAS } from './prakriti.js'

export const VIKRITI_IDS = Array.from({ length: 6 }, (_, i) => `v${i + 1}`)

/** @param {number} count @returns {'normal'|'mild'|'high'} */
export function vikritiStatus(count) {
  if (count >= 3) return 'high'
  if (count === 2) return 'mild'
  return 'normal'
}

/**
 * Score Vikriti answers.
 * `aggravated` is ordered like the primary rule (count desc → Prakriti % desc → V, P, K),
 * so `primaryAggravated === aggravated[0]` (judgement call: spec does not fix the list order).
 * @param {Record<string, '0'|'V'|'P'|'K'>} answers
 * @param {{V:number,P:number,K:number}} prakritiPct
 */
export function scoreVikriti(answers, prakritiPct = { V: 0, P: 0, K: 0 }) {
  const counts = { V: 0, P: 0, K: 0 }
  for (const id of VIKRITI_IDS) {
    const a = answers?.[id]
    if (Object.hasOwn(counts, a)) counts[a] += 1
  }
  const status = { V: vikritiStatus(counts.V), P: vikritiStatus(counts.P), K: vikritiStatus(counts.K) }
  const aggravated = DOSHAS.filter((d) => counts[d] >= 2).sort(
    (a, b) =>
      counts[b] - counts[a] ||
      (prakritiPct[b] ?? 0) - (prakritiPct[a] ?? 0) ||
      DOSHAS.indexOf(a) - DOSHAS.indexOf(b),
  )
  return {
    counts,
    status,
    sama: aggravated.length === 0,
    aggravated,
    primaryAggravated: aggravated[0] ?? null,
  }
}
