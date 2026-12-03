// Adaptive Prakriti: stop asking once no remaining answer can change the result.
//
// A Prakriti result is "determined" when every possible way of answering the
// still-unanswered questions gives the same type (with the normal scoring and
// classification rules), and the answers given so far already show that type.
// Only the totals per dosha matter, so instead of trying 3^n answer sets we
// enumerate, per weight class, how many of the remaining questions go to V, P and K.

import { PRAKRITI_IDS, questionWeight, rawScores, toPercentages, classifyPrakriti } from './prakriti.js'

/** Always asked: Dhatu (Asthi, Rasa) and Agni read these answers. */
export const REQUIRED_PRAKRITI = Object.freeze(['q1', 'q3', 'q5', 'q6', 'q7', 'q8', 'q12', 'q13'])

/**
 * Fixed asking order: required first, then the other questions with weight 1.5,
 * then weight 1.0 (each group in q-number order).
 */
export const PRAKRITI_ORDER = Object.freeze([
  ...REQUIRED_PRAKRITI,
  ...PRAKRITI_IDS.filter((id) => !REQUIRED_PRAKRITI.includes(id)).sort(
    (a, b) => questionWeight(b) - questionWeight(a) || Number(a.slice(1)) - Number(b.slice(1)),
  ),
])

const isAnswer = (v) => v === 'V' || v === 'P' || v === 'K' || v === 'M'

/** Ids answered with a valid V / P / K value. @param {Record<string,string>} answers */
export function answeredPrakritiIds(answers) {
  return PRAKRITI_IDS.filter((id) => isAnswer(answers?.[id]))
}

/** All (v, p, k, m) splits of n questions (m = answered "mix of all three"). */
function splits4(n) {
  const out = []
  for (let v = 0; v <= n; v++)
    for (let p = 0; p <= n - v; p++)
      for (let k = 0; k <= n - v - p; k++) out.push([v, p, k, n - v - p - k])
  return out
}

/**
 * Every distinct (addV, addP, addK) the unanswered questions could add, in
 * sixths of a weight unit (so weights 1.5/1 and the one-third shares of a
 * "mix" answer stay whole numbers). The three "all to one dosha" corners
 * come first so an undetermined result is usually found after a few checks.
 * @param {Map<number, number>} classes weight → number of unanswered questions
 */
function* completions(classes) {
  const entries = [...classes.entries()].map(([w, n]) => [Math.round(w * 6), n])
  const total = entries.reduce((s, [w6, n]) => s + w6 * n, 0)
  yield [total, 0, 0]
  yield [0, total, 0]
  yield [0, 0, total]
  const seen = new Set()
  function* walk(i, acc) {
    if (i === entries.length) {
      const key = `${acc[0]}|${acc[1]}|${acc[2]}`
      if (!seen.has(key)) {
        seen.add(key)
        yield acc
      }
      return
    }
    const [w6, n] = entries[i]
    const third = w6 / 3
    for (const [v, p, k, m] of splits4(n)) {
      yield* walk(i + 1, [acc[0] + w6 * v + third * m, acc[1] + w6 * p + third * m, acc[2] + w6 * k + third * m])
    }
  }
  yield* walk(0, [0, 0, 0])
}

function analyse(answers, stopEarly) {
  const raw = rawScores(answers)
  const answered = new Set(answeredPrakritiIds(answers))
  /** @type {Map<number, number>} */
  const classes = new Map()
  for (const id of PRAKRITI_IDS) {
    if (answered.has(id)) continue
    const w = questionWeight(id)
    classes.set(w, (classes.get(w) ?? 0) + 1)
  }

  const current = answered.size > 0 ? classifyPrakriti(toPercentages(raw)) : null
  const types = new Set()
  for (const [aV, aP, aK] of completions(classes)) {
    types.add(classifyPrakriti(toPercentages({ V: raw.V + aV / 6, P: raw.P + aP / 6, K: raw.K + aK / 6 })))
    if (stopEarly && types.size > 1) break
  }
  const [only] = types
  const determined = types.size === 1 && current === only
  return { determined, type: determined ? only : null, possibleTypes: [...types] }
}

/**
 * What the final Prakriti type can still be.
 * `determined` is true only when every way of answering the remaining questions
 * gives the same type and the answers so far already give that type.
 * @param {Record<string,string>} answers
 * @returns {{determined:boolean, type:string|null, possibleTypes:string[]}}
 */
export function prakritiOutcome(answers) {
  return analyse(answers ?? {}, false)
}

/** True when every required question is answered and the type can no longer change (or all 24 are answered). */
export function isPrakritiDone(answers) {
  const a = answers ?? {}
  const answered = answeredPrakritiIds(a)
  if (answered.length === PRAKRITI_IDS.length) return true
  if (!REQUIRED_PRAKRITI.every((id) => isAnswer(a[id]))) return false
  return analyse(a, true).determined
}

/**
 * Next Prakriti question to ask, or null when no more are needed.
 * @param {Record<string,string>} answers
 * @returns {string|null}
 */
export function nextPrakritiQuestion(answers) {
  const a = answers ?? {}
  const firstOpen = PRAKRITI_ORDER.find((id) => !isAnswer(a[id])) ?? null
  if (firstOpen === null) return null
  if (REQUIRED_PRAKRITI.includes(firstOpen)) return firstOpen
  return isPrakritiDone(a) ? null : firstOpen
}
