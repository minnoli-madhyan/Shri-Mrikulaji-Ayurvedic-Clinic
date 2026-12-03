// src/components/AnswerBox.jsx — "In short": a plain 1–2 sentence answer for the page, then a few
// key facts. Sits right under the page header so people (and search / AI engines) get the answer first.
// Texts: <prefix>.answer.text and <prefix>.answer.facts in the translation files.
import React from "react";
import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

const AnswerBox = ({ prefix, children }) => {
  const { t } = useTranslation();
  const text = t(`${prefix}.answer.text`, { defaultValue: "" });
  const facts = t(`${prefix}.answer.facts`, { returnObjects: true });
  if (!text) return null;

  return (
    <section className="d2-x pt-6 md:pt-10" aria-label={t("answerBox.label")}>
      <div className="relative bg-white border-2 border-ink rounded-2xl p-4 md:p-6 pl-5 md:pl-8 shadow-[5px_5px_0_#E8A317] overflow-hidden">
        <span className="absolute left-0 top-0 bottom-0 w-1.5 md:w-2 bg-haldi" aria-hidden="true" />
        <p className="d2-kicker mb-1">{t("answerBox.label")}</p>
        <p className="text-ink text-[16px] md:text-xl font-semibold leading-relaxed max-w-4xl">{text}</p>
        {Array.isArray(facts) && facts.length > 0 && (
          <ul className="flex flex-wrap gap-2 mt-3 md:mt-4">
            {facts.map((f) => (
              <li key={f} className="inline-flex items-center gap-1.5 bg-paper border-2 border-ink/15 rounded-full px-3 py-1 text-sm md:text-base font-semibold text-ink">
                <CheckCircle2 size={16} className="text-emerald-700 shrink-0" aria-hidden="true" /> {f}
              </li>
            ))}
          </ul>
        )}
        {children && <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 lg:flex gap-2">{children}</div>}
      </div>
    </section>
  );
};

export default AnswerBox;
