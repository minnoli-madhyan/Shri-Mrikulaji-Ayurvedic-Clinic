// One quiz screen's answer tiles: a real radio group (fieldset / legend, visually
// hidden radios) so arrow keys, Tab and screen readers behave natively.
//
// Selecting by tap / click / Space / Enter calls onSelect(value, true) — the page
// then auto-advances. Moving with the arrow keys only selects (onSelect(value, false)),
// so keyboard users can browse the options and confirm with Enter or Space.
import React, { useRef } from 'react'

const FOCUS =
  'has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-haldi has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-paper'
const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/**
 * @param {object} props
 * @param {string} props.name                 radio group name
 * @param {import('react').ReactNode} props.legend  group label (the question heading)
 * @param {{value:string,label:string,hint?:string}[]} props.options  in display order
 * @param {string|null} props.value
 * @param {(v:string, advance:boolean)=>void} props.onSelect
 * @param {string} [props.cols]               grid column classes
 * @param {string} [props.describedBy]
 * @param {import('react').ReactNode} [props.children]  extra content between legend and tiles
 */
const ChoiceTiles = ({ name, legend, options, value, onSelect, cols = 'grid-cols-1', describedBy, children }) => {
  const arrowNav = useRef(false)

  const onKeyDown = (e) => {
    if (ARROWS.has(e.key)) {
      // The browser checks the next radio and fires click/change for it: select only.
      arrowNav.current = true
      setTimeout(() => {
        arrowNav.current = false
      }, 0)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      onSelect(e.currentTarget.value, true)
    }
  }

  const onClick = (e) => {
    if (arrowNav.current) return
    onSelect(e.currentTarget.value, true)
  }

  return (
    <fieldset aria-describedby={describedBy} className="min-w-0">
      <legend className="w-full">{legend}</legend>
      {children}
      <div className={`grid gap-3 ${cols}`}>
        {options.map((o) => {
          const sel = value === o.value
          return (
            <label
              key={o.value}
              className={`relative flex items-center gap-3.5 min-h-[60px] cursor-pointer select-none rounded-2xl border-2 px-4 py-3.5 transition-colors ${
                sel
                  ? 'border-ink bg-haldi-light text-ink'
                  : o.muted
                    ? 'border-dashed border-ink/30 bg-paper text-ink hover:border-ink active:bg-haldi-light/60'
                    : 'border-ink/20 bg-white text-ink hover:border-ink active:bg-haldi-light/60'
              } ${FOCUS}`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={sel}
                onChange={() => onSelect(o.value, false)}
                onClick={onClick}
                onKeyDown={onKeyDown}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`w-5 h-5 shrink-0 rounded-full border-2 ${sel ? 'border-ink bg-ink ring-[3px] ring-inset ring-white' : 'border-ink/40 bg-white'}`}
              />
              <span className="flex flex-col min-w-0">
                <span className={`${o.muted ? "font-semibold" : "font-bold"} text-[17px] leading-snug`}>{o.label}</span>
                {o.hint && <span className="text-sm d2-muted leading-snug mt-0.5">{o.hint}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export default ChoiceTiles
