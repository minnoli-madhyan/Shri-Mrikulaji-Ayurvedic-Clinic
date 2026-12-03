// src/components/Testimonials.jsx — theme D2: all reviews visible at once, no auto-rotating carousel.
// Phones: a sideways swipe row; tablets and up: a grid.
import React from "react";
import { Quote } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Testimonials() {
  const { t } = useTranslation();
  const items = t("testimonials.items", { returnObjects: true });
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="bg-paper d2-section" aria-labelledby="testimonials-title">
      <div className="d2-x">
        <div className="mb-5 md:mb-8 max-w-3xl">
          <h2 id="testimonials-title" className="d2-h2">{t("testimonials.heading")}</h2>
          <p className="d2-lead mt-1">{t("testimonials.subheading")}</p>
        </div>

        <ul className="flex md:grid md:grid-cols-3 gap-3 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 md:scroll-px-0 -mx-4 px-4 md:mx-0 md:px-0 pb-2 [scrollbar-width:none]">
          {items.map((r, i) => (
            <li
              key={i}
              className="d2-card snap-start shrink-0 w-[84%] sm:w-[60%] md:w-auto p-4 md:p-6 flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1 hover:shadow-[6px_6px_0_#E8A317]"
            >
              <Quote size={28} className="text-haldi" aria-hidden="true" />
              <blockquote className="text-ink text-[15px] md:text-lg leading-relaxed flex-1">"{r.text}"</blockquote>
              <div className="flex items-center gap-3 pt-3 border-t-2 border-ink/10">
                <span className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center shrink-0" aria-hidden="true">
                  {String(r.name || "?").trim().charAt(0)}
                </span>
                <div>
                  <p className="font-bold text-ink leading-tight">{r.name}</p>
                  <p className="d2-muted text-sm">{t("testimonials.role")}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
