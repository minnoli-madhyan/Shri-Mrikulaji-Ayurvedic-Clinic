// src/components/Services.jsx — theme D2: bordered grid, small second-language label under each item
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ClipboardCheck, Calendar, Phone } from "lucide-react";
import { CLINIC_PHONE } from "../lib/contact";
import { ITEM_SLUGS } from "../data/services";

const Services = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.split("-")[0] === "hi" ? "hi" : "en";
  const tOther = i18n.getFixedT(lang === "hi" ? "en" : "hi");

  const items = t("services.items", { returnObjects: true });
  const otherItems = tOther("services.items", { returnObjects: true });
  const services = Array.isArray(items) ? items : [];

  return (
    <section className="bg-paper pt-8 pb-8 md:pt-14 md:pb-20">
      <div className="d2-x">
        <div className="flex flex-row items-end justify-between gap-3 mb-4 md:mb-7">
          <div>
            <h2 className="d2-h2">{t("services.heading")}</h2>
            <p className="hidden sm:block text-[#3A362F] text-lg mt-2">{t("services.subheading")}</p>
          </div>
          <Link
            to="/services"
            className="shrink-0 inline-flex items-center justify-center min-h-[44px] border-2 border-ink text-ink text-sm md:text-base font-bold px-3 md:px-5 py-2 md:py-2.5 rounded-lg hover:bg-haldi-light transition-colors"
          >
            {t("services.knowMore")}
          </Link>
        </div>

        {/* gap-[2px] over an ink background draws even 2px grid lines at every column count */}
        <ul className="grid grid-cols-2 lg:grid-cols-3 gap-[2px] bg-ink border-2 border-ink rounded-xl overflow-hidden">
          {services.map((service, i) => (
            <li key={service} className="bg-paper">
              <Link
                to={ITEM_SLUGS[i] ? `/services/${ITEM_SLUGS[i]}` : "/services"}
                className="group relative flex flex-col gap-0.5 px-3 py-2.5 md:px-6 md:py-5 pr-8 md:pr-14 h-full min-h-[56px] hover:bg-haldi-light transition-colors"
              >
                <span className="text-ink text-[14px] leading-snug md:text-xl font-bold">{service}</span>
                <ArrowRight size={20} aria-hidden="true" className="absolute right-2.5 md:right-6 top-1/2 -translate-y-1/2 text-emerald-700 opacity-40 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-1" />
                {Array.isArray(otherItems) && otherItems[i] && (
                  <span className="text-[#5C564B] text-xs md:text-[15px]" lang={lang === "hi" ? "en" : "hi"}>{otherItems[i]}</span>
                )}
              </Link>
            </li>
          ))}
          {/* The rest of the last row: help for visitors who are not sure which treatment fits */}
          <li
            className="col-span-2 bg-emerald-700 text-white px-4 py-4 md:px-6 md:py-5 flex flex-col xl:flex-row xl:items-center gap-3 xl:gap-5"
            style={{ gridColumn: `span ${services.length % 3 === 0 ? 3 : 3 - (services.length % 3)}` }}
          >
            <div className="flex-1 min-w-0">
              <p className="font-display text-xl md:text-2xl leading-tight">{t("services.helpTitle")}</p>
              <p className="text-emerald-100 text-sm md:text-base mt-0.5">{t("hero2.picker.notSureText")}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 xl:flex xl:shrink-0">
              <Link to="/prakriti" className="d2-btn-haldi !px-2 md:!px-4 text-[13px] md:text-sm"><ClipboardCheck size={16} aria-hidden="true" /> {t("prakriti.entry.footerLink")}</Link>
              <Link to="/appointment" className="d2-btn bg-paper text-ink !px-2 md:!px-4 text-[13px] md:text-sm"><Calendar size={16} aria-hidden="true" /> {t("hero.bookAppointment")}</Link>
              <a href={`tel:${CLINIC_PHONE}`} className="d2-btn border-2 border-white/70 text-white !px-2 md:!px-4 text-[13px] md:text-sm"><Phone size={16} aria-hidden="true" /> {t("hero.callNow")}</a>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
};

export default Services;
