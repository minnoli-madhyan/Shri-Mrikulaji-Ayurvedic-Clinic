// Diet / Exercise / Daily routine tabs. All panels print; only the active one shows on screen.
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { itemText, langOf } from '../uiHelpers'

const TABS = ['diet', 'exercise', 'routine']

const ItemList = ({ ids, lang, empty, marker = 'bg-emerald-700' }) =>
  ids.length === 0 ? (
    <p className="d2-muted">{empty}</p>
  ) : (
    <ul className="flex flex-col gap-2">
      {ids.map((id) => (
        <li key={id} className="flex gap-2.5 text-ink text-base leading-snug">
          <span aria-hidden="true" className={`mt-2 w-2 h-2 rounded-full shrink-0 ${marker}`} />
          <span>{itemText(id, lang)}</span>
        </li>
      ))}
    </ul>
  )

const SubHead = ({ children }) => <h3 className="font-bold text-ink text-lg mb-2">{children}</h3>

/** @param {{plan:{ahara:{tastes:string[],favour:string[],limit:string[]}, vihara:string[], dinacharya:string[]}}} props */
const PlanTabs = ({ plan }) => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const [active, setActive] = useState('diet')
  const tabRefs = useRef({})
  const empty = t('prakriti.report.plan.empty')

  const onKeyDown = (e) => {
    const i = TABS.indexOf(active)
    let next = null
    if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length]
    else if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length]
    else if (e.key === 'Home') next = TABS[0]
    else if (e.key === 'End') next = TABS[TABS.length - 1]
    if (next) {
      e.preventDefault()
      setActive(next)
      tabRefs.current[next]?.focus()
    }
  }

  const panels = {
    diet: (
      <div className="grid gap-6 md:grid-cols-3">
        <div>
          <SubHead>{t('prakriti.report.plan.tastesTitle')}</SubHead>
          <ItemList ids={plan.ahara.tastes} lang={lang} empty={empty} marker="bg-haldi-dark" />
        </div>
        <div>
          <SubHead>{t('prakriti.report.plan.favour')}</SubHead>
          <ItemList ids={plan.ahara.favour} lang={lang} empty={empty} />
        </div>
        <div>
          <SubHead>{t('prakriti.report.plan.limit')}</SubHead>
          <ItemList ids={plan.ahara.limit} lang={lang} empty={empty} marker="bg-red-700" />
        </div>
      </div>
    ),
    exercise: (
      <div>
        <SubHead>{t('prakriti.report.plan.exerciseTitle')}</SubHead>
        <ItemList ids={plan.vihara} lang={lang} empty={empty} />
      </div>
    ),
    routine: (
      <div>
        <SubHead>{t('prakriti.report.plan.routineTitle')}</SubHead>
        <ItemList ids={plan.dinacharya} lang={lang} empty={empty} />
      </div>
    ),
  }

  return (
    <div>
      <div role="tablist" aria-label={t('prakriti.report.sections.plan')} className="flex gap-2 overflow-x-auto print:hidden" onKeyDown={onKeyDown}>
        {TABS.map((id) => {
          const sel = active === id
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el
              }}
              type="button"
              role="tab"
              id={`plan-tab-${id}`}
              aria-selected={sel}
              aria-controls={`plan-panel-${id}`}
              tabIndex={sel ? 0 : -1}
              onClick={() => setActive(id)}
              className={`min-h-[44px] whitespace-nowrap px-4 py-2 rounded-t-xl border-2 border-b-0 font-bold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi ${
                sel ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-white text-ink hover:border-ink'
              }`}
            >
              {t(`prakriti.report.plan.tabs.${id}`)}
            </button>
          )
        })}
      </div>
      {TABS.map((id) => (
        <div
          key={id}
          role="tabpanel"
          id={`plan-panel-${id}`}
          aria-labelledby={`plan-tab-${id}`}
          tabIndex={0}
          className={`${active === id ? 'block' : 'hidden print:block'} d2-card rounded-tl-none p-5 md:p-6 print:rounded-xl print:mb-4 break-inside-avoid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi`}
        >
          <p className="hidden print:block font-bold text-xl text-ink mb-3">{t(`prakriti.report.plan.tabs.${id}`)}</p>
          {panels[id]}
        </div>
      ))}
    </div>
  )
}

export default PlanTabs
