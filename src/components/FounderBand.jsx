// src/components/FounderBand.jsx — theme D2: green band with the founder and the clinic's two key numbers
import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CountUp from "./motion/CountUp";

const FounderBand = () => {
  const { t } = useTranslation();
  const members = t("aboutPage.team.members", { returnObjects: true });
  const founder = Array.isArray(members) ? members[0] : null;
  if (!founder) return null;

  return (
    <section className="bg-paper pb-8 md:pb-20">
      <div className="d2-x">
        <div className="bg-emerald-700 text-white rounded-2xl p-4 md:p-8 flex flex-row items-start md:items-center gap-4 md:gap-8">
          <img
            src="/images/doctors/Rajendra_singh.webp?v=2"
            alt={founder.name}
            width="260"
            height="325"
            loading="lazy"
            className="w-[112px] h-[140px] md:w-[210px] md:h-[262px] xl:w-[260px] xl:h-[325px] object-cover object-top rounded-xl md:rounded-2xl border-[3px] md:border-4 border-haldi shadow-lg shrink-0"
          />

          <div className="flex flex-col gap-1 md:gap-1.5 min-w-0">
            <h2 className="text-[1.4rem] md:text-[2.1rem] leading-tight">{founder.name}</h2>
            <p className="text-emerald-100 text-sm md:text-lg">{founder.role} · {founder.exp}</p>
            <p className="text-white text-[15px] md:text-xl font-medium mt-0.5 md:mt-1 leading-snug">"{founder.quote}"</p>
            <Link
              to="/about"
              className="self-start inline-flex items-center min-h-[40px] md:min-h-[44px] text-sm md:text-base text-[#F5C451] font-bold underline underline-offset-4 decoration-2 hover:text-white"
            >
              {t("founderBand.readStory")}
            </Link>
          </div>

          <dl className="hidden md:flex md:ml-auto md:flex-col gap-8 md:gap-4 md:items-end md:text-right shrink-0">
            <div>
              <dt className="sr-only">{t("hero.stats.patientsLabel")}</dt>
              <dd className="font-display text-haldi text-4xl md:text-5xl leading-none"><CountUp value="5,00,000+" /></dd>
              <dd className="text-emerald-100 mt-1">{t("hero.stats.patientsLabel")}</dd>
            </div>
            <div>
              <dt className="sr-only">{t("hero.stats.yearsLabel")}</dt>
              <dd className="font-display text-haldi text-4xl md:text-5xl leading-none"><CountUp value="50+" /></dd>
              <dd className="text-emerald-100 mt-1">{t("hero.stats.yearsLabel")}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default FounderBand;
