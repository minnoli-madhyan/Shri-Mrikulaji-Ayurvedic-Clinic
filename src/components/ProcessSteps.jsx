// src/components/ProcessSteps.jsx — "How a visit works": answer first, then four steps.
// Desktop: the heading stays put (sticky) while the steps scroll past, with a turmeric progress line.
// Phones: a simple vertical list with the same line. HowTo structured data for search engines.
import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { motion as Motion, useScroll, useSpring, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Calendar, Stethoscope, Leaf, RefreshCw } from "lucide-react";
import { useJsonLd } from "../seo/useJsonLd";

const ICONS = [Calendar, Stethoscope, Leaf, RefreshCw];

const ProcessSteps = () => {
  const { t } = useTranslation();
  const steps = t("process.steps", { returnObjects: true });
  const listRef = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 75%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 30 });

  useJsonLd(
    "howto-visit",
    Array.isArray(steps)
      ? {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: t("process.heading"),
          description: t("process.lead"),
          step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })),
        }
      : null,
  );
  if (!Array.isArray(steps)) return null;

  return (
    <section className="bg-paper d2-section border-t-2 border-ink" aria-labelledby="process-title">
      <div className="d2-x grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 lg:gap-16">
        <div className="lg:sticky lg:top-32 self-start flex flex-col gap-3">
          <p className="d2-kicker">{t("process.kicker")}</p>
          <h2 id="process-title" className="d2-h2">{t("process.heading")}</h2>
          <p className="d2-lead">{t("process.lead")}</p>
          <Link to="/appointment" className="d2-btn-dark self-start mt-1">
            <Calendar size={18} aria-hidden="true" /> {t("hero.bookAppointment")}
          </Link>
        </div>

        <ol ref={listRef} className="relative flex flex-col gap-4 md:gap-6 pl-12 md:pl-16">
          {/* track + progress line */}
          <span className="absolute left-[19px] md:left-[23px] top-2 bottom-2 w-[3px] bg-ink/10 rounded" aria-hidden="true" />
          <Motion.span
            className="absolute left-[19px] md:left-[23px] top-2 bottom-2 w-[3px] bg-haldi rounded origin-top"
            style={{ scaleY: reduce ? 1 : progress }}
            aria-hidden="true"
          />
          {steps.map((s, i) => {
            const Icon = ICONS[i] || Leaf;
            return (
              <li key={i} className="relative d2-card p-4 md:p-6 transition-shadow hover:shadow-[6px_6px_0_#E8A317]">
                <span
                  className="absolute -left-12 md:-left-16 top-3 md:top-5 w-10 h-10 md:w-12 md:h-12 rounded-full bg-ink text-haldi border-[3px] border-paper flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Icon size={20} />
                </span>
                <p className="d2-kicker text-xs md:text-sm">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="font-display text-ink text-[1.35rem] md:text-3xl leading-tight">{s.title}</h3>
                <p className="text-[#3A362F] text-[15px] md:text-lg leading-relaxed mt-1">{s.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

export default ProcessSteps;
