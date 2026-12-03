// src/pages/Services.jsx — theme D2
// Treatments are fetched from Supabase via useServices.
// Layout: PageHeader, the treatments explorer (group tabs → each treatment's own page),
// then the Pathya / Apathya (parhez) diet section.

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Utensils, CheckCircle2, Ban, XCircle, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGSAP } from '../hooks/useGSAP';
import { useServices } from '../hooks/useServices';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import ServicesExplorer from '../components/ServicesExplorer';


// ── Loading skeleton card
const SkeletonCard = () => (
  <div className="d2-card p-6 animate-pulse" aria-hidden="true">
    <div className="flex items-center gap-4">
      <div className="w-11 h-11 rounded-lg bg-ink/10 shrink-0" />
      <div className="h-5 bg-ink/10 rounded flex-1" />
    </div>
    <div className="space-y-2.5 mt-5">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-3.5 bg-ink/10 rounded w-full" />
      ))}
      <div className="h-3.5 bg-ink/10 rounded w-4/5" />
    </div>
    <div className="h-12 w-40 bg-ink/10 rounded-xl mt-6" />
  </div>
);

// ── Main Services Page ────────────────────────────────────────
const Services = () => {
  const { t, i18n }      = useTranslation();
  const lang             = i18n.language;           // 'en' | 'hi'
  const [, setShowScrollTop] = useState(false);

  // ── Data ────────────────────────────────────────────────────
  const { services, loading, error } = useServices();

  // ── Scroll-top listener ─────────────────────────────────────
  useGSAP(() => {
    const h = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  useGSAP((gsap, ScrollTrigger) => {
    if (!ScrollTrigger || loading) return;
    ScrollTrigger.refresh();
  }, [loading, services]);

  return (
    <div className="bg-paper text-ink min-h-screen">

      {/* ── Page header ──────────────────────────────────────── */}
      <PageHeader
        badge={lang === 'hi' ? '1975 से आयुर्वेदिक इलाज' : 'Ayurvedic care since 1975'}
        title={lang === 'hi' ? 'हमारे उपचार' : 'Treatments We Offer'}
        subtitle={lang === 'hi'
          ? 'आपकी प्रकृति (शरीर की बनावट) और बीमारी को देखकर जड़ी-बूटियों से बनी दवा और खान-पान की सलाह दी जाती है। वैद्य जी लक्षणों के साथ बीमारी की वजह भी समझने की कोशिश करते हैं।'
          : 'Herbal medicines and diet advice chosen for your prakriti (body type) and your condition. The vaidya looks at the likely cause of the problem, not only the symptoms.'}
      >
        <Link
          to="/prakriti"
          className="self-start inline-flex items-center gap-2 min-h-[44px] border-2 border-ink bg-haldi text-ink font-bold px-5 py-2.5 rounded-lg hover:bg-haldi-dark transition-colors"
        >
          <Sparkles size={18} aria-hidden="true" />
          {t('prakriti.entry.servicesLink')}
        </Link>
      </PageHeader>

      {/* ── Treatment Cards ───────────────────────────────────── */}
      <section className="d2-x d2-section">

        {/* Loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="py-10">
            <LoadError error={error} />
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && services.length === 0 && (
          <div className="d2-card p-6 max-w-2xl">
            <p className="text-ink text-lg">
              {lang === 'hi' ? 'अभी यहाँ कोई उपचार नहीं दिख रहा। जानकारी के लिए क्लिनिक पर फ़ोन करें।' : 'No treatments are listed right now. Please call the clinic for details.'}
            </p>
          </div>
        )}

        {/* Dynamic service cards */}
        {!loading && !error && services.length > 0 && (
          <ServicesExplorer services={services} />
        )}
      </section>

      {/* ── Parhez / Diet Section (static) ─────────────────────── */}
      <section id="diet" className="border-t-2 border-ink d2-x d2-section">
        <div className="flex flex-col gap-2.5 md:gap-4 mb-5 md:mb-10 max-w-3xl">
          <div className="hidden md:flex w-12 h-12 rounded-lg bg-haldi border-2 border-ink items-center justify-center" aria-hidden="true">
            <Utensils className="text-ink" size={24} />
          </div>
          <h2 className="d2-h2">
            {lang === 'hi' ? 'परहेज़ – इलाज का ज़रूरी हिस्सा' : 'Parhez – A Key Part of Treatment'}
          </h2>
          <p className="d2-lead">
            {lang === 'hi'
              ? 'आयुर्वेद में सही खान-पान को इलाज का आधा हिस्सा माना जाता है। ये सामान्य नियम हैं — आपकी बीमारी के हिसाब से वैद्य जी जो परहेज़ बताएँ, वही मानें।'
              : 'In Ayurveda, the right diet is said to be half the treatment. These are general guidelines — always follow the parhez your vaidya gives you for your condition.'}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-5 md:gap-6">

          {/* Pathya */}
          <div className="d2-card overflow-hidden flex flex-col">
            <div className="bg-emerald-700 text-white px-4 py-3 md:px-6 md:py-5 flex items-center gap-3 md:gap-4 border-b-2 border-ink">
              <CheckCircle2 className="text-haldi shrink-0" size={32} aria-hidden="true" />
              <div>
                <h3 className="font-display text-2xl md:text-3xl leading-tight">
                  {lang === 'hi' ? 'पथ्य' : 'Pathya'}
                </h3>
                <span className="text-emerald-100 font-bold text-sm uppercase tracking-wider">
                  {lang === 'hi' ? 'क्या खाएँ' : 'Foods to Eat'}
                </span>
              </div>
            </div>
            <div className="p-4 md:p-6 flex flex-col gap-4 md:gap-6 flex-1">
              <div>
                <h4 className="font-bold text-ink mb-1 md:mb-2 flex items-center gap-2 text-base md:text-lg">
                  <ChevronRight size={20} className="text-emerald-700 shrink-0" aria-hidden="true" />
                  {lang === 'hi' ? 'सब्ज़ियाँ और फल' : 'Vegetables & Fruits'}
                </h4>
                <p className="text-[#3A362F] leading-relaxed pl-7 text-sm md:text-base">
                  {lang === 'hi'
                    ? 'लौकी, तोरई, पालक, टिंडा, परवल, मेथी, गाजर, शलगम, चुकंदर। पपीता, चीकू और मौसम के मीठे फल।'
                    : 'Bottle gourd (lauki), ridge gourd (torai), spinach (palak), round gourd (tinda), parwal, fenugreek (methi), carrot, turnip, beetroot. Papaya, chikoo and sweet seasonal fruits.'}
                </p>
              </div>
              <div>
                <h4 className="font-bold text-ink mb-1 md:mb-2 flex items-center gap-2 text-base md:text-lg">
                  <ChevronRight size={20} className="text-emerald-700 shrink-0" aria-hidden="true" />
                  {lang === 'hi' ? 'हल्की दालें और अनाज' : 'Light Dals & Grains'}
                </h4>
                <p className="text-[#3A362F] leading-relaxed pl-7 text-sm md:text-base">
                  {lang === 'hi'
                    ? 'मूंग दाल, मोठ दाल, मसूर दाल, गेहूँ का दलिया, खिचड़ी। दूध (वैद्य जी की सलाह से), घर का हल्का खाना और गुनगुना पानी।'
                    : 'Moong dal, moth dal, masoor dal, wheat daliya, khichdi. Milk (only if your vaidya advises), light home-cooked food and lukewarm water.'}
                </p>
              </div>
              <div className="mt-auto p-3 md:p-4 bg-haldi-light border-2 border-ink rounded-lg flex gap-3 items-start">
                <Sparkles className="text-ink shrink-0 mt-0.5" size={22} aria-hidden="true" />
                <p className="text-[15px] leading-snug text-ink">
                  <strong className="block text-base">
                    {lang === 'hi' ? 'सुझाव:' : 'Tip:'}
                  </strong>
                  {lang === 'hi'
                    ? 'ताज़ा और गर्म खाना खाएँ, इससे पाचन ठीक रहता है।'
                    : 'Eat fresh, warm food. It keeps digestion steady.'}
                </p>
              </div>
            </div>
          </div>

          {/* Apathya */}
          <div className="d2-card overflow-hidden flex flex-col">
            <div className="bg-ink text-white px-4 py-3 md:px-6 md:py-5 flex items-center gap-3 md:gap-4 border-b-2 border-ink">
              <Ban className="text-red-400 shrink-0" size={32} aria-hidden="true" />
              <div>
                <h3 className="font-display text-2xl md:text-3xl leading-tight">
                  {lang === 'hi' ? 'अपथ्य' : 'Apathya'}
                </h3>
                <span className="text-white/75 font-bold text-sm uppercase tracking-wider">
                  {lang === 'hi' ? 'क्या न खाएँ' : 'Foods to Avoid'}
                </span>
              </div>
            </div>
            <div className="p-4 md:p-6 flex flex-col gap-4 md:gap-6 flex-1">
              <div>
                <h4 className="font-bold text-ink mb-1 md:mb-2 flex items-center gap-2 text-base md:text-lg">
                  <XCircle size={20} className="text-red-700 shrink-0" aria-hidden="true" />
                  {lang === 'hi' ? 'नशा और फ़ास्ट फ़ूड' : 'Tobacco, Alcohol & Fast Food'}
                </h4>
                <p className="text-[#3A362F] leading-relaxed pl-7 text-sm md:text-base">
                  {lang === 'hi'
                    ? 'शराब, तम्बाकू, सिगरेट, गुटखा। पिज्जा, बर्गर, चाउमीन, मैगी, पास्ता, चिप्स, कुरकुरे, बिस्किट, ब्रेड, चॉकलेट।'
                    : 'Alcohol, tobacco, cigarettes, gutka. Pizza, burgers, chowmein, Maggi, pasta, chips, Kurkure, biscuits, bread, chocolate.'}
                </p>
              </div>
              <div>
                <h4 className="font-bold text-ink mb-1 md:mb-2 flex items-center gap-2 text-base md:text-lg">
                  <XCircle size={20} className="text-red-700 shrink-0" aria-hidden="true" />
                  {lang === 'hi' ? 'भारी खाना और सब्ज़ियाँ' : 'Heavy Foods & Vegetables'}
                </h4>
                <p className="text-[#3A362F] leading-relaxed pl-7 text-sm md:text-base">
                  {lang === 'hi'
                    ? 'उड़द दाल, अरहर दाल, राजमा, छोले, चावल, पनीर। आलू, बैंगन, कटहल, अरबी। लाल मिर्च और तली-भुनी चीज़ें।'
                    : 'Urad dal, arhar dal, rajma, chhole, rice, paneer. Potato, brinjal, jackfruit, arbi (colocasia). Red chilli and fried food.'}
                </p>
              </div>
              <div className="mt-auto p-4 bg-red-50 border-2 border-red-700 rounded-lg flex gap-3 items-start">
                <XCircle className="text-red-700 shrink-0 mt-0.5" size={22} aria-hidden="true" />
                <p className="text-[15px] leading-snug text-red-900">
                  <strong className="block text-base">
                    {lang === 'hi' ? 'ज़रूरी बात:' : 'Important Note:'}
                  </strong>
                  {lang === 'hi'
                    ? 'ये चीज़ें दवा का असर कम कर सकती हैं और ठीक होने में ज़्यादा समय लग सकता है।'
                    : 'These can weaken the effect of your medicine and slow your recovery.'}
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
};

export default Services;
