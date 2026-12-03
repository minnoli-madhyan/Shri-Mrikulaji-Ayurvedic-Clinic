// src/components/PageHeader.jsx — theme D2 top section for every inner page.
// Paper background, green badge, big Rozha One heading, ink rule underneath.
import React from "react";

/**
 * @param {string}  badge     small green label above the title (optional)
 * @param {string}  title     page heading (rendered as the page's only <h1>)
 * @param {string}  subtitle  one or two sentences under the heading (optional)
 * @param {string}  aside     small second-language line under the subtitle (optional)
 * @param {node}    children  extra content under the text, e.g. buttons or a search box
 * @param {node}    right     optional right-hand column (image, stats); stacks below on phones
 * @param {boolean} narrow    centre the header on the form reading column (use with .d2-form-col)
 */
const PageHeader = ({ badge, title, subtitle, aside, children, right, narrow = false }) => (
  <section className="bg-paper border-b-2 border-ink pt-[5.25rem] md:pt-36 pb-5 md:pb-12 d2-x">
    {/* `narrow`: centre the header on the same reading column as a form below it */}
    <div className={`grid gap-5 md:gap-8 items-end ${narrow ? "d2-form-col" : ""} ${right ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}`}>
      <div className="flex flex-col gap-2.5 md:gap-4 max-w-4xl">
        {badge && <span className="d2-badge">{badge}</span>}
        <h1 className="text-ink text-[1.9rem] leading-[1.08] md:text-6xl [text-wrap:balance]">{title}</h1>
        {subtitle && <p className="d2-lead max-w-3xl">{subtitle}</p>}
        {aside && <p className="text-emerald-700 font-semibold text-base md:text-lg">{aside}</p>}
        {children}
      </div>
      {right && <div>{right}</div>}
    </div>
  </section>
);

export default PageHeader;
