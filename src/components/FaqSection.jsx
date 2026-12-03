// src/components/FaqSection.jsx — answer-first FAQ accordion.
// Uses <details>/<summary>: keyboard and screen-reader friendly out of the box, and the answers
// stay in the HTML while collapsed, so search engines can read them. FAQPage structured data.
import React from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useJsonLd } from "../seo/useJsonLd";

const FaqSection = () => {
  const { t } = useTranslation();
  const items = t("faq.items", { returnObjects: true });

  useJsonLd(
    "faq",
    Array.isArray(items)
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }
      : null,
  );
  if (!Array.isArray(items)) return null;

  return (
    <section className="bg-paper d2-section border-t-2 border-ink" aria-labelledby="faq-title">
      <div className="d2-x grid grid-cols-1 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-5 lg:gap-16">
        <div className="flex flex-col gap-2 lg:sticky lg:top-32 self-start">
          <p className="d2-kicker">{t("faq.kicker")}</p>
          <h2 id="faq-title" className="d2-h2">{t("faq.heading")}</h2>
          <p className="d2-lead">{t("faq.lead")}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {items.map((f, i) => (
            <li key={i}>
              <details className="group d2-card bg-white open:bg-haldi-light/40 transition-colors" {...(i === 0 ? { open: true } : {})}>
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-4 md:p-5 font-bold text-ink text-base md:text-xl rounded-xl [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <span className="shrink-0 w-8 h-8 rounded-full border-2 border-ink flex items-center justify-center transition-transform duration-300 group-open:rotate-180 group-open:bg-ink group-open:text-haldi" aria-hidden="true">
                    <ChevronDown size={18} />
                  </span>
                </summary>
                <p className="px-4 md:px-5 pb-4 md:pb-5 -mt-1 text-[#3A362F] text-[15px] md:text-lg leading-relaxed">{f.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default FaqSection;
