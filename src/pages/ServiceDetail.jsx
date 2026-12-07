// src/pages/ServiceDetail.jsx — one page per treatment (/services/:slug), theme D2, answer-first:
// intro → who it is for → what it covers → how treatment works → FAQs → book → related treatments.
// Content comes from Supabase (table `services`); the questions are the clinic's standard answers.
// Structured data: MedicalTherapy (Service), FAQPage and BreadcrumbList.
import React, { createElement } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Calendar, Phone, MessageCircle, Leaf, ChevronDown, CheckCircle2 } from "lucide-react";
import { useServices } from "../hooks/useServices";
import PageHeader from "../components/PageHeader";
import LoadError from "../components/LoadError";
import { CLINIC_PHONE, whatsappLink } from "../lib/contact";
import { SERVICE_GROUPS, SLUG_ICON, groupOf, localized, splitItem } from "../data/services";
import { usePageMeta } from "../seo/usePageMeta";
import { useJsonLd } from "../seo/useJsonLd";
import { absoluteUrl, ogImage, SITE_NAME } from "../seo/site";

const ServiceDetail = () => {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.split("-")[0] === "hi" ? "hi" : "en";
  const { services, loading, error } = useServices();
  const svc = services.find((s) => s.slug === slug);
  const L = svc ? localized(svc, lang) : null;
  const en = svc ? localized(svc, "en") : null;
  const parts = L ? L.items.map(splitItem) : [];
  const faq = t("servicesPage.detail.faq", { returnObjects: true, service: L?.title || "" });
  const steps = t("process.steps", { returnObjects: true });
  const group = svc ? groupOf(svc.slug) : "all";
  const related = svc
    ? services.filter((s) => s.slug !== svc.slug && (SERVICE_GROUPS.find((g) => g.key === group)?.slugs || []).includes(s.slug))
    : [];
  const path = `/services/${slug}`;

  usePageMeta({
    title: L ? `${L.title} — ${SITE_NAME}` : t("servicesPage.meta.title"),
    description: L ? [L.short, L.description].filter(Boolean).join(" ").slice(0, 158) : t("servicesPage.meta.description"),
    path,
    image: ogImage("services"),
    index: !!svc || loading,
  });
  useJsonLd(
    "service",
    en
      ? {
          "@context": "https://schema.org",
          "@type": "MedicalTherapy",
          name: en.title,
          description: [en.short, en.description].filter(Boolean).join(" "),
          url: absoluteUrl(path),
          relevantSpecialty: "Ayurveda",
          provider: { "@id": absoluteUrl("/#clinic") },
        }
      : null,
  );
  useJsonLd(
    "service-faq",
    L && Array.isArray(faq)
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }
      : null,
  );
  useJsonLd(
    "service-crumbs",
    L
      ? {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Treatments", item: absoluteUrl("/services") },
            { "@type": "ListItem", position: 3, name: en.title, item: absoluteUrl(path) },
          ],
        }
      : null,
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] bg-paper d2-x pt-28 md:pt-40" role="status">
        <div className="h-10 w-2/3 max-w-xl bg-ink/10 rounded animate-pulse" />
        <div className="h-5 w-1/2 max-w-md bg-ink/10 rounded mt-4 animate-pulse" />
      </div>
    );
  }
  if (error) return <div className="bg-paper d2-x pt-28 pb-16"><LoadError error={error} /></div>;
  if (!svc) {
    return (
      <div className="bg-paper d2-x pt-28 md:pt-40 pb-16">
        <div className="d2-card p-6 max-w-xl flex flex-col gap-4">
          <p className="text-lg font-bold">{t("servicesPage.detail.notFound")}</p>
          <Link to="/services" className="d2-btn-dark self-start"><ArrowLeft size={18} aria-hidden="true" /> {t("servicesPage.detail.back")}</Link>
        </div>
      </div>
    );
  }

  const concern = encodeURIComponent(en.title);

  return (
    <div className="bg-paper text-ink min-h-screen">
      <PageHeader
        badge={
          <Link to="/services" className="inline-flex items-center gap-1.5 hover:underline">
            <ArrowLeft size={14} aria-hidden="true" /> {t("servicesPage.detail.back")}
          </Link>
        }
        title={L.title}
        subtitle={[L.short, L.description].filter(Boolean).join(" ")}
      >
        <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3">
          <Link to={`/appointment?concern=${concern}`} className="d2-btn-dark"><Calendar size={18} aria-hidden="true" /> {t("hero.bookAppointment")}</Link>
          <a href={`tel:${CLINIC_PHONE}`} className="d2-btn-haldi"><Phone size={18} aria-hidden="true" /> {t("hero.callNow")}</a>
        </div>
      </PageHeader>

      {/* Who it is for */}
      {parts.some((p) => p.label) && (
        <section className="d2-x d2-section" aria-labelledby="who-title">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-11 h-11 rounded-lg bg-emerald-700 text-haldi flex items-center justify-center shrink-0" aria-hidden="true">
              {createElement(SLUG_ICON[svc.slug] || Leaf, { size: 22 })}
            </span>
            <h2 id="who-title" className="d2-h2">{t("servicesPage.detail.whoTitle")}</h2>
          </div>
          <p className="d2-lead mb-3 md:mb-4">{t("servicesPage.detail.whoLead")}</p>
          <ul className="flex flex-wrap gap-2">
            {parts.filter((p) => p.label).map((p) => (
              <li key={p.label} className="bg-haldi-light border-2 border-ink rounded-full px-3.5 py-1.5 text-sm md:text-base font-bold">{p.label}</li>
            ))}
          </ul>
        </section>
      )}

      {/* What it covers */}
      <section className="d2-x d2-section border-t-2 border-ink" aria-labelledby="covers-title">
        <h2 id="covers-title" className="d2-h2">{t("servicesPage.detail.coversTitle")}</h2>
        <p className="d2-lead mt-1 mb-4 md:mb-6 max-w-3xl">{t("servicesPage.detail.coversLead")}</p>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          {parts.map((p, i) => (
            <li key={i} className="d2-card bg-white p-4 md:p-5 flex gap-3">
              <CheckCircle2 size={22} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[15px] md:text-lg leading-relaxed">
                {p.label && <strong className="block text-ink">{p.label}</strong>}
                <span className="text-[#3A362F]">{p.text}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* How treatment works */}
      {Array.isArray(steps) && (
        <section className="d2-x d2-section border-t-2 border-ink bg-haldi-light/40" aria-labelledby="how-title">
          <h2 id="how-title" className="d2-h2 mb-4 md:mb-6">{t("servicesPage.detail.howTitle")}</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {steps.map((s, i) => (
              <li key={i} className="d2-card bg-white p-4 md:p-5">
                <span className="font-display text-haldi text-3xl leading-none">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-bold text-lg mt-1">{s.title}</h3>
                <p className="text-[#3A362F] text-[15px] leading-relaxed mt-1">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* FAQs: <details> keeps answers in the page for search engines */}
      {Array.isArray(faq) && (
        <section className="d2-x d2-section border-t-2 border-ink" aria-labelledby="sfaq-title">
          <h2 id="sfaq-title" className="d2-h2 mb-4 md:mb-6">{t("servicesPage.detail.faqTitle", { service: L.title })}</h2>
          <ul className="flex flex-col gap-3 max-w-4xl">
            {faq.map((f, i) => (
              <li key={i}>
                <details className="group d2-card bg-white open:bg-haldi-light/40" {...(i === 0 ? { open: true } : {})}>
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-4 md:p-5 font-bold text-base md:text-xl rounded-xl [&::-webkit-details-marker]:hidden">
                    <span>{f.q}</span>
                    <span className="shrink-0 w-8 h-8 rounded-full border-2 border-ink flex items-center justify-center transition-transform duration-300 group-open:rotate-180 group-open:bg-ink group-open:text-haldi" aria-hidden="true">
                      <ChevronDown size={18} />
                    </span>
                  </summary>
                  <p className="px-4 md:px-5 pb-4 md:pb-5 -mt-1 text-[#3A362F] text-[15px] md:text-lg leading-relaxed">{f.a}</p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Book */}
      <section className="d2-x pb-8 md:pb-14" aria-labelledby="book-title">
        <div className="bg-emerald-700 text-white rounded-2xl p-5 md:p-8 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
          <div className="flex-1">
            <h2 id="book-title" className="font-display text-[1.6rem] md:text-[2.3rem] leading-tight">{t("servicesPage.detail.bookTitle", { service: L.title })}</h2>
            <p className="text-emerald-100 md:text-lg mt-1">{t("servicesPage.detail.bookLead")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:flex lg:shrink-0">
            <Link to={`/appointment?concern=${concern}`} className="d2-btn-haldi"><Calendar size={18} aria-hidden="true" /> {t("hero.bookAppointment")}</Link>
            <a href={`tel:${CLINIC_PHONE}`} className="d2-btn bg-paper text-ink"><Phone size={18} aria-hidden="true" /> {t("hero.callNow")}</a>
            <a href={whatsappLink(`Namaste, I want to consult for ${en.title}.`)} target="_blank" rel="noopener noreferrer" className="d2-btn border-2 border-white/70 text-white">
              <MessageCircle size={18} aria-hidden="true" /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="d2-x pb-10 md:pb-16" aria-labelledby="rel-title">
          <h2 id="rel-title" className="font-display text-2xl md:text-3xl mb-3 md:mb-4">{t("servicesPage.detail.related")}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {related.map((r) => (
              <li key={r.id}>
                <Link to={`/services/${r.slug}`} className="group d2-card bg-white p-4 flex items-center gap-3 transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[6px_6px_0_#E8A317]">
                  <span className="w-10 h-10 rounded-lg bg-emerald-700 text-haldi flex items-center justify-center shrink-0" aria-hidden="true">
                    {createElement(SLUG_ICON[r.slug] || Leaf, { size: 20 })}
                  </span>
                  <span className="font-bold flex-1">{localized(r, lang).title}</span>
                  <ArrowRight size={18} className="text-emerald-700 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default ServiceDetail;
