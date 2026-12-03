// src/components/AyurvedicPrincipals.jsx — theme D2
import { useTranslation } from "react-i18next";

const AyurvedicPrincipals = () => {
  const { t } = useTranslation();
  const cards = t("principles.cards", { returnObjects: true });

  return (
    <section className="bg-paper d2-section border-t-2 border-ink">
      <div className="d2-x grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-5 md:gap-10 items-start">
        <div className="flex flex-col gap-3 md:gap-5">
          <h2 className="d2-h2">{t("principles.heading")}</h2>
          <p lang="sa" className="font-devanagari text-emerald-700 text-lg md:text-2xl leading-relaxed whitespace-pre-line">
            {t("principles.shloka")}
          </p>
          <p className="d2-muted">{t("principles.shlokaTranslation")}</p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5">
          {Array.isArray(cards) && cards.map((card, i) => (
            <li key={i} className="d2-card p-4 md:p-6 grid grid-cols-[auto_1fr] md:flex md:flex-col gap-x-3 gap-y-1 md:gap-3">
              <span className="font-display text-emerald-700 text-3xl md:text-4xl leading-none row-span-3">0{i + 1}</span>
              <h3 className="text-ink text-lg md:text-xl font-bold leading-snug">{card.titleEn}</h3>
              <p className="text-emerald-700 font-semibold" lang="hi">{card.titleHi}</p>
              <p className="d2-muted leading-relaxed">{card.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default AyurvedicPrincipals;
