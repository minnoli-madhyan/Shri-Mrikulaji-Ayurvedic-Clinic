// Consult-a-doctor banner shown first on the report when there are red flags,
// plus the age-65 caution.
import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Info } from 'lucide-react'
import { conditionLabel, langOf } from '../uiHelpers'

const SafetyBanner = ({ redFlags = [], cautions = [] }) => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  if (redFlags.length === 0 && cautions.length === 0) return null

  const flagText = (id) =>
    id.startsWith('condition:')
      ? t('prakriti.report.safety.redFlags.condition', { condition: conditionLabel(id.slice('condition:'.length), lang) })
      : t(`prakriti.report.safety.redFlags.${id}`)

  return (
    <div className="flex flex-col gap-3">
      {redFlags.length > 0 && (
        <section
          role="alert"
          aria-labelledby="pr-safety-title"
          className="border-2 border-red-700 bg-red-50 rounded-xl p-5 md:p-6 print:bg-white"
        >
          <h2 id="pr-safety-title" className="flex items-center gap-2 text-red-800 text-2xl md:text-3xl leading-tight">
            <AlertTriangle size={26} aria-hidden="true" className="shrink-0" />
            {t('prakriti.report.safety.bannerTitle')}
          </h2>
          <p className="text-ink text-base md:text-lg mt-2">{t('prakriti.report.safety.bannerText')}</p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {redFlags.map((id) => (
              <li key={id} className="flex gap-2 text-ink font-semibold">
                <span aria-hidden="true" className="mt-2 w-2 h-2 rounded-full bg-red-700 shrink-0" />
                {flagText(id)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {cautions.includes('age65') && (
        <p className="flex gap-2 items-start border-2 border-ink bg-haldi-light rounded-xl p-4 text-ink font-semibold">
          <Info size={20} aria-hidden="true" className="shrink-0 mt-0.5" />
          {t('prakriti.report.safety.age65')}
        </p>
      )}
    </div>
  )
}

export default SafetyBanner
