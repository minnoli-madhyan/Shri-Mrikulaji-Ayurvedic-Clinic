// src/components/Hero.jsx — theme D2 hero with the signature "nadi" pulse (B) and the
// "What is troubling you?" picker (C) underneath.
// One orchestrated load sequence (badge → headline words → text → buttons → pulse card);
// after that, motion only responds to the visitor. Reduced-motion users see everything at once.
import React from "react";
import { Link } from "react-router-dom";
import { motion as Motion, useReducedMotion } from "framer-motion";
import { skipIntro } from "../lib/prerendered";
import { Calendar, Phone, Award, Users, Clock, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CLINIC_PHONE } from "../lib/contact";
import NadiPulse from "./hero/NadiPulse";
import ConcernPicker from "./hero/ConcernPicker";
import CountUp from "./motion/CountUp";
import Parallax from "./motion/Parallax";

const EASE = [0.2, 0.8, 0.2, 1];

const Hero = () => {
  const { t, i18n } = useTranslation();
  const reduce = useReducedMotion() || skipIntro();
  const lang = i18n.language?.split("-")[0] === "hi" ? "hi" : "en";
  const tOther = i18n.getFixedT(lang === "hi" ? "en" : "hi");
  const words = t("hero2.headline").split(" ");

  // timings (seconds) of the load sequence
  const at = (s) => (reduce ? 0 : s);
  const rise = (delay, y = 18) => ({
    initial: reduce ? false : { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, ease: EASE, delay: at(delay) },
  });
  const afterWords = 0.15 + words.length * 0.07;

  return (
    <section data-no-reveal className="bg-paper pt-[5.5rem] md:pt-36 pb-2 md:pb-6 overflow-hidden">
      <div className="d2-x grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-6 md:gap-10 lg:gap-14 items-center">
        {/* Phones and tablets: the dispensary photo edge to edge (no frame) under the header, with the three Vaidyas */}
        <Motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: at(0) }}
          className="lg:hidden relative -mx-4 md:-mx-8 -mt-5 md:-mt-12"
          aria-hidden="true"
        >
          <div className="relative h-[210px] sm:h-[340px] overflow-hidden border-b-2 border-ink">
            <img src="/images/about-bg-800.webp" srcSet="/images/about-bg-800.webp 800w, /images/about-bg.webp 1600w" sizes="100vw" alt="" className="w-full h-full object-cover object-[50%_60%]" fetchPriority="high" />
            <div className="absolute left-4 md:left-8 bottom-3 flex items-center gap-2 bg-paper/95 border-2 border-ink rounded-full pl-1 pr-3 py-1">
              <div className="flex -space-x-2.5">
                {["Rajendra_singh", "Lalitendra_Singh", "Mridul_Sengar"].map((p) => (
                  <img key={p} src={`/images/doctors/thumb/${p}.webp?v=2`} alt="" className="w-9 h-9 rounded-full object-cover object-top border-2 border-haldi bg-emerald-700" />
                ))}
              </div>
              <span className="font-bold text-ink text-xs leading-tight">{t("aboutPage.standout.items.2")}</span>
            </div>
          </div>
        </Motion.div>

        {/* Text */}
        <div className="flex flex-col gap-3 md:gap-5">
          <Motion.span {...rise(0.05, 10)} className="self-start bg-emerald-700 text-white text-xs md:text-sm font-bold px-3 py-1 md:px-3.5 md:py-1.5 rounded-md">
            {t("hero.badge")}
          </Motion.span>

          <h1 className="text-ink text-[2.15rem] leading-[1.04] md:text-[4.25rem] xl:text-[5.2rem] [text-wrap:balance]" aria-label={t("hero2.headline")}>
            {words.map((w, i) => (
              <Motion.span
                key={`${w}-${i}`}
                aria-hidden="true"
                className="inline-block mr-[0.22em]"
                initial={reduce ? false : { opacity: 0, y: "0.6em", rotate: 2 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ duration: 0.6, ease: EASE, delay: at(0.15 + i * 0.07) }}
              >
                {w}
              </Motion.span>
            ))}
          </h1>

          <Motion.p {...rise(afterWords)} className="text-[#3A362F] text-[15.5px] md:text-xl xl:text-[1.4rem] leading-relaxed max-w-2xl">
            {t("hero2.sub")}
          </Motion.p>

          <Motion.p {...rise(afterWords + 0.1, 10)} className="text-emerald-700 text-sm md:text-lg font-semibold" lang={lang === "hi" ? "en" : "hi"}>
            {tOther("hero.headline")} {tOther("hero.headlineCont")}
          </Motion.p>

          <Motion.div {...rise(afterWords + 0.2)} className="grid grid-cols-2 sm:flex sm:flex-row gap-2 sm:gap-3 mt-1">
            <Link
              to="/appointment"
              className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-ink text-white px-2 py-3 sm:px-7 sm:py-4 rounded-xl text-[14px] sm:text-lg font-bold whitespace-nowrap hover:bg-emerald-800 transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_0_#E8A317] active:translate-y-0 active:shadow-none"
            >
              <Calendar size={18} aria-hidden="true" className="shrink-0 transition-transform group-hover:-rotate-6" />
              {t("hero.bookAppointment")}
            </Link>
            <a
              href={`tel:${CLINIC_PHONE}`}
              className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-haldi text-ink px-2 py-3 sm:px-7 sm:py-4 rounded-xl text-[14px] sm:text-lg font-bold whitespace-nowrap hover:bg-haldi-dark transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_0_#1C1A17] active:translate-y-0 active:shadow-none"
            >
              <Phone size={18} aria-hidden="true" className="shrink-0 transition-transform group-hover:rotate-12" />
              {t("hero.callNow")}
            </a>
          </Motion.div>
        </div>

        {/* Signature: the photo with the nadi pulse card overlapping it (desktop); the pulse card on phones */}
        <Motion.div
          initial={reduce ? false : { opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.75, ease: EASE, delay: at(afterWords + 0.3) }}
          className="relative lg:pl-6 lg:pt-2"
        >
          <div className="hidden lg:block absolute right-0 bottom-0 w-[80%] h-[62%] bg-haldi rounded-2xl p-3 rotate-[1.5deg]" aria-hidden="true">
            <Parallax strength={18} className="w-full h-full rounded-[10px] -rotate-[1.5deg]">
              <img src="/images/about-bg.webp" alt="" loading="lazy" className="w-full h-full object-cover object-[50%_55%]" />
            </Parallax>
            {/* the three generations of Vaidyas */}
            <div className="absolute bottom-6 right-6 -rotate-[1.5deg] flex items-center gap-3 bg-paper/95 border-2 border-ink rounded-full pl-2 pr-4 py-1.5 shadow-[4px_4px_0_#1C1A17]">
              <div className="flex -space-x-3">
                {["Rajendra_singh", "Lalitendra_Singh", "Mridul_Sengar"].map((p) => (
                  <img key={p} src={`/images/doctors/thumb/${p}.webp?v=2`} alt="" loading="lazy" className="w-11 h-11 rounded-full object-cover object-top border-2 border-haldi bg-emerald-700" />
                ))}
              </div>
              <span className="font-bold text-ink text-sm leading-tight">{t("hero.badge")}</span>
            </div>
          </div>
          <div className="relative lg:mb-[26%] lg:mr-[8%]">
            <NadiPulse />
          </div>
        </Motion.div>
      </div>

      <ConcernPicker />

      {/* Trust strip: four quick facts */}
      <div className="d2-x mt-6 md:mt-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[2px] bg-ink border-2 border-ink rounded-xl overflow-hidden">
          {[
            { icon: Award, value: t("trustStrip.yearsValue"), label: t("trustStrip.yearsLabel") },
            { icon: Users, value: t("trustStrip.patientsValue"), label: t("trustStrip.patientsLabel") },
            { icon: Clock, value: t("trustStrip.openValue"), label: t("trustStrip.openLabel") },
            { icon: ShieldCheck, value: t("trustStrip.affiliatedValue"), label: t("trustStrip.affiliatedLabel") },
          ].map(({ icon, value, label }) => (
            <div key={label} className="group bg-paper flex items-center gap-2.5 md:gap-4 px-3 py-3 md:px-6 md:py-5 transition-colors hover:bg-haldi-light">
              <span className="shrink-0 w-8 h-8 md:w-12 md:h-12 rounded-md md:rounded-lg bg-haldi text-ink flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" aria-hidden="true">
                {React.createElement(icon, { size: 18 })}
              </span>
              <div className="min-w-0">
                <p className="font-display text-ink text-[1.05rem] md:text-3xl leading-none whitespace-nowrap"><CountUp value={value} /></p>
                <p className="d2-muted text-xs md:text-base mt-0.5 md:mt-1 leading-tight">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
