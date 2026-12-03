// src/components/hero/ConcernPicker.jsx — "What is troubling you?" strip under the hero.
// Pick a concern → a short answer with a booking link that pre-fills the concern in the form.
// Labels come from services.items (same list as the treatment pages), so there is one source of truth.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Thermometer, Soup, Droplets, Bone, Droplet, Flower2, UserRound, Baby, HelpCircle, Calendar, Phone, ClipboardCheck, ArrowRight } from "lucide-react";
import { CLINIC_PHONE } from "../../lib/contact";
import { ITEM_SLUGS } from "../../data/services";

// index into services.items (en + hi translation arrays) and an icon
const CONCERNS = [
  { i: 0, Icon: Thermometer },
  { i: 1, Icon: Soup },
  { i: 2, Icon: Droplets },
  { i: 3, Icon: Bone },
  { i: 5, Icon: Droplet },
  { i: 6, Icon: Flower2 },
  { i: 7, Icon: UserRound },
  { i: 8, Icon: Baby },
];

const ConcernPicker = () => {
  const { t, i18n } = useTranslation();
  const items = t("services.items", { returnObjects: true });
  const enItems = i18n.getFixedT("en")("services.items", { returnObjects: true });
  const [picked, setPicked] = useState(null); // index into CONCERNS, or "x" for not sure

  const label = (c) => (Array.isArray(items) ? items[c.i] : "");
  const chosen = typeof picked === "number" ? CONCERNS[picked] : null;

  return (
    <section aria-labelledby="concern-title" className="d2-x mt-6 md:mt-12">
      <div className="bg-emerald-700 text-white rounded-2xl p-4 md:p-7">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-1 md:gap-6 mb-3 md:mb-5">
          <h2 id="concern-title" className="font-display text-[1.6rem] md:text-[2.4rem] leading-tight">{t("hero2.picker.title")}</h2>
          <p className="text-emerald-100 text-sm md:text-lg">{t("hero2.picker.sub")}</p>
        </div>

        <div role="radiogroup" aria-labelledby="concern-title" className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 md:gap-3">
          {[...CONCERNS.map((c, k) => ({ ...c, k })), { k: "x", Icon: HelpCircle }].map(({ k, Icon: icon, ...c }) => {
            const on = picked === k;
            const text = k === "x" ? t("hero2.picker.notSure") : label(c);
            return (
              <Motion.button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPicked(on ? null : k)}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.95 }}
                className={`flex flex-col items-center justify-start gap-1.5 rounded-xl px-1.5 py-2.5 md:py-3.5 text-center border-2 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-haldi ${
                  on ? "bg-haldi text-ink border-haldi" : "bg-emerald-800/60 border-white/15 hover:border-haldi text-white"
                }`}
              >
                {React.createElement(icon, { size: 24, "aria-hidden": true, className: on ? "text-ink" : "text-haldi" })}
                <span className="text-[12.5px] md:text-sm font-bold leading-tight">{text}</span>
              </Motion.button>
            );
          })}
        </div>

        <AnimatePresence initial={false} mode="wait">
          {picked !== null && (
            <Motion.div
              key={picked}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
              className="overflow-hidden"
              aria-live="polite"
            >
              <div className="mt-3 md:mt-5 bg-paper text-ink rounded-xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-base md:text-lg leading-snug">
                    {chosen ? t("hero2.picker.pickedText", { label: label(chosen) }) : t("hero2.picker.notSureText")}
                  </p>
                  <p className="text-sm d2-muted mt-0.5">{t("hero2.picker.hours")}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
                  {chosen && ITEM_SLUGS[chosen.i] && (
                    <Link to={`/services/${ITEM_SLUGS[chosen.i]}`} className="d2-btn-outline col-span-2 lg:col-span-1">
                      {t("servicesPage.open")} <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  )}
                  {chosen ? (
                    <Link
                      to={`/appointment?concern=${encodeURIComponent(Array.isArray(enItems) ? enItems[chosen.i] : "")}`}
                      className="d2-btn-dark"
                    >
                      <Calendar size={18} aria-hidden="true" /> {t("hero2.picker.book")}
                    </Link>
                  ) : (
                    <Link to="/prakriti" className="d2-btn-dark">
                      <ClipboardCheck size={18} aria-hidden="true" /> {t("hero2.picker.prakriti")}
                    </Link>
                  )}
                  <a href={`tel:${CLINIC_PHONE}`} className="d2-btn-haldi">
                    <Phone size={18} aria-hidden="true" /> {t("hero2.picker.call")}
                  </a>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

export default ConcernPicker;
