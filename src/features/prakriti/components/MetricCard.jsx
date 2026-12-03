// One body-estimate card: label, big number, optional band pill and sub-lines.
import React from 'react'

const TONES = {
  good: 'bg-emerald-100 text-emerald-900 border-emerald-700',
  warn: 'bg-haldi-light text-ink border-haldi-dark',
  bad: 'bg-red-50 text-red-800 border-red-700',
  neutral: 'bg-white text-ink border-ink/30',
}

/**
 * @param {object} props
 * @param {string} props.label
 * @param {string} props.value       formatted main value
 * @param {string} [props.unit]
 * @param {{text:string, tone?:'good'|'warn'|'bad'|'neutral'}[]} [props.bands]
 * @param {import('react').ReactNode} [props.children] extra lines under the value
 * @param {string} [props.estimateLabel] small "estimate" tag
 */
const MetricCard = ({ label, value, unit, bands = [], children, estimateLabel }) => (
  <div className="d2-card p-4 md:p-5 flex flex-col gap-2 break-inside-avoid">
    <div className="flex items-start justify-between gap-2">
      <h3 className="text-base font-bold text-ink leading-snug font-sans">{label}</h3>
      {estimateLabel && (
        <span className="shrink-0 text-xs font-bold uppercase tracking-wide border border-ink/40 rounded px-1.5 py-0.5 text-[#5C564B]">
          {estimateLabel}
        </span>
      )}
    </div>
    <p className="text-ink leading-none">
      <span className="font-display text-4xl">{value}</span>
      {unit && <span className="ml-1.5 text-base font-bold">{unit}</span>}
    </p>
    {bands.length > 0 && (
      <ul className="flex flex-wrap gap-1.5">
        {bands.map((b) => (
          <li key={b.text} className={`text-sm font-bold border rounded-md px-2 py-0.5 ${TONES[b.tone ?? 'neutral']}`}>
            {b.text}
          </li>
        ))}
      </ul>
    )}
    {children && <div className="text-sm d2-muted flex flex-col gap-1">{children}</div>}
  </div>
)

export default MetricCard
