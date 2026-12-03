// src/components/AboutAyurveda.jsx — theme D2
import { useTranslation } from "react-i18next";
import Parallax from "./motion/Parallax";

const AboutAyurveda = () => {
  const { t } = useTranslation();

  return (
    <section className="bg-haldi-light/50 d2-section border-t-2 border-ink">
      <div className="d2-x grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-10 items-center">
        <div className="d2-card bg-[#FCF2E8] p-2 md:p-4 overflow-hidden order-last lg:order-none">
          <Parallax strength={24} className="h-[170px] md:h-[380px]">
            <img
              src="/images/ayurveda.webp"
              alt={t("about.imageAlt")}
              loading="lazy"
              className="w-full h-full object-contain"
            />
          </Parallax>
        </div>

        <div className="flex flex-col gap-2.5 md:gap-4">
          <h2 className="d2-h2">{t("about.heading")}</h2>
          <p className="text-emerald-700 font-semibold text-[15px] md:text-lg">{t("about.principle")}</p>
          <h3 className="text-ink text-lg md:text-2xl font-bold mt-1 md:mt-2">{t("about.subheading")}</h3>
          <p className="d2-lead">{t("about.para1")}</p>
          <p className="d2-lead">{t("about.para2")}</p>
        </div>
      </div>
    </section>
  );
};

export default AboutAyurveda;
