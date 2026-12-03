// Safety red flags and cautions.

export const CONDITIONS = Object.freeze(['diabetes', 'highBp', 'heart', 'kidney', 'liver', 'thyroid', 'eatingDisorder'])

/**
 * Red flags in a fixed order: bmiVeryLow, bmiVeryHigh, waistHigh, pregnancy, condition:<id> (CONDITIONS order).
 * `pregnancy` only counts when sex is female (the question is only asked then).
 * @param {{age:number, sex:'male'|'female', pregnantOrBreastfeeding?:boolean, conditions?:string[]}} input
 * @param {{bmi:number, waistRatio:{value:number}|null}} body
 * @returns {{redFlags:string[], cautions:string[]}}
 */
export function assessSafety(input, body) {
  const redFlags = []
  if (body.bmi < 16) redFlags.push('bmiVeryLow')
  if (body.bmi >= 37.5) redFlags.push('bmiVeryHigh')
  if (body.waistRatio && body.waistRatio.value >= 0.6) redFlags.push('waistHigh')
  if (input.sex === 'female' && input.pregnantOrBreastfeeding) redFlags.push('pregnancy')
  const conds = input.conditions ?? []
  for (const c of CONDITIONS) if (conds.includes(c)) redFlags.push(`condition:${c}`)

  const cautions = input.age >= 65 ? ['age65'] : []
  return { redFlags, cautions }
}
