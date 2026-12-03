// src/components/ContactCTA.jsx — theme D2: turmeric booking band
import React from "react";
import { Link } from "react-router-dom";
import { Calendar, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CLINIC_PHONE } from "../lib/contact";
import DistanceToClinic from "./DistanceToClinic";

const ContactCTA = () => {
  const { t } = useTranslation();

  return (
    <section className="bg-paper pb-8 md:pb-20">
      <div className="d2-x">
        <div className="bg-haldi border-2 border-ink rounded-2xl p-4 md:p-10 flex flex-col lg:flex-row lg:items-center gap-3 md:gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-ink text-[1.5rem] md:text-[2.6rem] leading-tight">{t("cta.heading")}</h2>
            <p className="text-ink/80 text-[15px] md:text-lg">{t("cta.subheading")}</p>
          </div>
          <div className="lg:ml-auto grid grid-cols-2 sm:flex sm:flex-row gap-2 sm:gap-3">
            <Link to="/appointment" className="d2-btn-dark md:text-lg">
              <Calendar size={20} aria-hidden="true" />
              {t("cta.bookButton")}
            </Link>
            <a href={`tel:${CLINIC_PHONE}`} className="d2-btn-outline md:text-lg">
              <Phone size={20} aria-hidden="true" />
              {t("hero.callNow")}
            </a>
          </div>
        </div>
        <div className="mt-3 md:mt-5 max-w-2xl">
          <DistanceToClinic />
        </div>
      </div>
    </section>
  );
};

export default ContactCTA;
