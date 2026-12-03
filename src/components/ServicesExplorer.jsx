// src/components/ServicesExplorer.jsx — treatments explorer: group tabs with an animated pill,
// the list re-animates on switch, and every row links to its own treatment page.
// Tabs follow the WAI-ARIA pattern (arrow keys move between tabs); on phones the tabs scroll sideways.
import React, { createElement, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { ArrowRight, Leaf } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SERVICE_GROUPS, SLUG_ICON, localized, splitItem } from "../data/services";

const ServicesExplorer = ({ services }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.split("-")[0] === "hi" ? "hi" : "en";
  const [group, setGroup] = useState("all");
  const tabsRef = useRef([]);

  const groups = SERVICE_GROUPS.map((g) => ({
    ...g,
    list: g.slugs ? services.filter((s) => g.slugs.includes(s.slug)) : services,
  })).filter((g) => g.list.length > 0);
  const current = groups.find((g) => g.key === group) || groups[0];

  const onKey = (e, i) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const n = groups.length;
    const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    setGroup(groups[next].key);
    tabsRef.current[next]?.focus();
  };

  return (
    <div>
      <div className="mb-4 md:mb-6 max-w-3xl">
        <h2 className="d2-h2">{t("servicesPage.explorerTitle")}</h2>
        <p className="d2-lead mt-1">{t("servicesPage.explorerLead")}</p>
      </div>

      <div
        role="tablist"
        aria-label={t("servicesPage.explorerTitle")}
        className="flex gap-1.5 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-1 [scrollbar-width:none] snap-x scroll-px-4"
      >
        {groups.map((g, i) => {
          const on = g.key === current.key;
          return (
            <button
              key={g.key}
              ref={(el) => (tabsRef.current[i] = el)}
              id={`svc-tab-${g.key}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls="svc-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setGroup(g.key)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative snap-start shrink-0 rounded-full border-2 px-4 py-2 text-sm md:text-base font-bold transition-colors ${
                on ? "text-white border-ink" : "text-ink border-ink/25 hover:border-ink bg-white"
              }`}
            >
              {on && (
                <Motion.span layoutId="svc-tab-pill" className="absolute inset-0 -z-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative z-[1]">
                {t(`servicesPage.groups.${g.key}`)} <span className={on ? "text-haldi" : "text-ink/50"}>{g.list.length}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div id="svc-panel" role="tabpanel" aria-labelledby={`svc-tab-${current.key}`} className="mt-4 md:mt-6">
        <p className="sr-only" aria-live="polite">{t("servicesPage.count", { count: current.list.length })}</p>
        <AnimatePresence mode="popLayout" initial={false}>
          <Motion.ul key={current.key} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-5">
            {current.list.map((s, i) => {
              const L = localized(s, lang);
              const labels = L.items.map((it) => splitItem(it).label).filter(Boolean).slice(0, 4);
              return (
                <Motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: i * 0.05, ease: [0.2, 0.8, 0.2, 1] } }}
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
                >
                  <Link
                    to={`/services/${s.slug}`}
                    className="group d2-card h-full p-4 md:p-6 flex flex-col gap-3 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[6px_6px_0_#E8A317]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-lg bg-emerald-700 text-haldi flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" aria-hidden="true">
                        {createElement(SLUG_ICON[s.slug] || Leaf, { size: 22 })}
                      </span>
                      <h3 className="text-ink text-lg md:text-xl font-bold leading-tight">{L.title}</h3>
                    </div>
                    {L.short && <p className="d2-muted text-[15px] leading-relaxed">{L.short}</p>}
                    {labels.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5" aria-label={t("servicesPage.detail.whoTitle")}>
                        {labels.map((l) => (
                          <li key={l} className="text-xs md:text-sm font-semibold border-2 border-ink/15 rounded-md px-2 py-0.5 text-ink">{l}</li>
                        ))}
                      </ul>
                    )}
                    <span className="mt-auto pt-1 inline-flex items-center gap-1.5 font-bold text-emerald-700">
                      {t("servicesPage.open")}
                      <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </Motion.li>
              );
            })}
          </Motion.ul>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ServicesExplorer;
