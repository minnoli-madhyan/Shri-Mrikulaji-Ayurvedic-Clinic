// Slim quiz progress: section label + "Question x" on one line, a thin bar under it.
import React from 'react'

/**
 * @param {object} props
 * @param {string} props.section       e.g. "Your nature"
 * @param {string} [props.questionText] e.g. "Question 12" (omitted on the finish screen)
 * @param {number} props.percent       0–100
 * @param {string} props.percentText   e.g. "45% done"
 */
const QuizProgress = ({ section, questionText, percent, percentText }) => (
  <div className="flex flex-col gap-1.5 w-full">
    <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
      <span className="text-emerald-700 uppercase tracking-wider truncate">{section}</span>
      <span className="text-ink/80 whitespace-nowrap">{questionText}</span>
    </div>
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={percentText}
      aria-label={section}
      className="h-2 rounded-full bg-ink/10 overflow-hidden"
    >
      <div className="h-full rounded-full bg-emerald-700 motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${percent}%` }} />
    </div>
  </div>
)

export default QuizProgress
