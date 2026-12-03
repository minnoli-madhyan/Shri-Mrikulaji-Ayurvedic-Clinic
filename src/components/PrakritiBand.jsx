// src/components/PrakritiBand.jsx — theme D2: turmeric band on the Home page that leads to the Prakriti Check
import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";

const PrakritiBand = () => {
  const { t } = useTranslation();

  return (
    <section className="bg-paper pb-8 md:pb-20" aria-labelledby="prakriti-band-title">
      <div className="d2-x">
        <div className="bg-haldi text-ink border-2 border-ink rounded-2xl p-4 md:p-8 flex flex-col md:flex-row md:items-center gap-3 md:gap-10">
          <div className="flex flex-col gap-2 min-w-0">
            <span className="inline-flex self-start items-center bg-ink text-white text-xs md:text-sm font-bold px-2.5 py-1 rounded-md">
              {t("prakriti.entry.badge")}
            </span>
            <h2 id="prakriti-band-title" className="text-[1.5rem] md:text-[2.4rem] leading-tight">
              {t("prakriti.entry.title")}
            </h2>
            <p className="text-[15px] md:text-xl text-ink/90 max-w-3xl">{t("prakriti.entry.text")}</p>
          </div>
          <Link to="/prakriti" className="d2-btn-dark w-full sm:w-auto sm:self-start md:self-auto md:ml-auto shrink-0">
            {t("prakriti.entry.button")}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PrakritiBand;
