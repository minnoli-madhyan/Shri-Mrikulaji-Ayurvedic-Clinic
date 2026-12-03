// Prakriti % (since birth) next to Vikriti counts (last 2 weeks, out of 6) per dosha.
// Plain HTML bars, no chart library. Vikriti is drawn as 6 cells so it reads as a count.
import React from 'react'
import { useTranslation } from 'react-i18next'

const DOSHAS = ['V', 'P', 'K']
const VIKRITI_MAX = 6

/**
 * @param {object} props
 * @param {{V:number,P:number,K:number}} props.pct
 * @param {{V:number,P:number,K:number}} props.counts
 * @param {{V:string,P:string,K:string}} props.status  normal | mild | high
 */
const DoshaBars = ({ pct, counts, status }) => {
  const { t } = useTranslation()
  const prLabel = t('prakriti.report.compare.prakriti')
  const vkLabel = t('prakriti.report.compare.vikriti')

  return (
    <div className="flex flex-col gap-5">
      {/* Legend */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-ink" aria-hidden="true">
        <span className="flex items-center gap-2">
          <span className="w-5 h-3 rounded-sm bg-emerald-700 border border-ink" />
          {prLabel}
        </span>
        <span className="flex items-center gap-2">
          <span className="w-5 h-3 rounded-sm bg-haldi border border-ink" />
          {vkLabel}
        </span>
      </div>

      <dl className="flex flex-col gap-5">
        {DOSHAS.map((d) => {
          const name = t(`prakriti.report.doshas.${d}`)
          const p = pct?.[d] ?? 0
          const c = counts?.[d] ?? 0
          const st = status?.[d] ?? 'normal'
          return (
            <div key={d} className="grid grid-cols-1 sm:grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-2 break-inside-avoid">
              <dt className="font-display text-2xl text-ink leading-none sm:pt-1">{name}</dt>
              <dd className="flex flex-col gap-2 min-w-0">
                {/* Prakriti percentage */}
                <div className="flex items-center gap-3">
                  <span className="sr-only">{prLabel}:</span>
                  <div className="flex-1 h-5 rounded-md border-2 border-ink bg-white overflow-hidden" aria-hidden="true">
                    <div className="h-full bg-emerald-700 print-color" style={{ width: `${p}%` }} />
                  </div>
                  <span className="w-14 text-right font-bold text-ink tabular-nums">{p}%</span>
                </div>
                {/* Vikriti count, 6 cells */}
                <div className="flex items-center gap-3">
                  <span className="sr-only">{vkLabel}:</span>
                  <div className="flex-1 grid grid-cols-6 gap-1" aria-hidden="true">
                    {Array.from({ length: VIKRITI_MAX }, (_, i) => (
                      <span
                        key={i}
                        className={`h-5 rounded-sm border-2 ${i < c ? 'bg-haldi border-ink print-color' : 'bg-white border-ink/25'}`}
                      />
                    ))}
                  </div>
                  <span className="w-14 text-right font-bold text-ink tabular-nums">
                    {c}/{VIKRITI_MAX}
                  </span>
                </div>
                <span className="text-sm d2-muted">
                  {t('prakriti.report.vikriti.countLabel', { count: c })} · {t(`prakriti.report.vikriti.status.${st}`)}
                </span>
              </dd>
            </div>
          )
        })}
      </dl>

      <p className="text-sm d2-muted border-t-2 border-ink/10 pt-3">{t('prakriti.report.compare.vikritiNote')}</p>
    </div>
  )
}

export default DoshaBars
