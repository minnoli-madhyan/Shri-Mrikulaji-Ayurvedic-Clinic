// src/pages/Doctors.jsx
// Bilingual (English + Hindi) implementation using react-i18next
// Dynamic DB fields rendered via language-aware helper
// Theme D2: paper page header, bordered doctor cards, turmeric CTA band

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Star, Award, Clock, Leaf } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDoctors } from '../hooks/useDoctors';
import PageHeader from '../components/PageHeader';
import AnswerBox from '../components/AnswerBox';
import { doctorPhoto, doctorSrcSet } from '../lib/doctorPhoto';
import { useJsonLd } from '../seo/useJsonLd';
import { doctorsJsonLd } from '../seo/schemas';

/* ─────────────────────────────────────────────────────────────
   Language-aware field helper
   Returns the Hindi field when i18n language is 'hi' and the
   Hindi field exists; otherwise falls back to the English field.

   Usage:  lf(doc, 'name')         → doc.name_hi  || doc.name
           lf(doc, 'specialty')    → doc.specialty_hi || doc.specialty
────────────────────────────────────────────────────────────── */
const useLangField = () => {
  const { i18n } = useTranslation();
  const isHindi = i18n.language === 'hi';

  const lf = (obj, field) => {
    if (!obj) return '';
    if (isHindi && obj[`${field}_hi`]) return obj[`${field}_hi`];
    return obj[field] ?? '';
  };

  return lf;
};

/* ─────────────────────────────────────────────────────────────
   Photos & founder
   Use the photo from the database when one is set; otherwise fall
   back to the clinic photos shipped with the site (matched by name).
────────────────────────────────────────────────────────────── */
const isFounder = (doc) => /founder|संस्थापक/i.test(`${doc?.tag || ''} ${doc?.tag_hi || ''}`);

const parseSpecialties = (raw) => (
  Array.isArray(raw) ? raw
    : typeof raw === 'string' ? raw.split(',').map(s => s.trim()).filter(Boolean)
    : []
);

/* ─────────────────────────────────────────────────────────────
   FounderCard — large, full-width card shown first
────────────────────────────────────────────────────────────── */
const FounderCard = ({ doc, onBook }) => {
  const { t, i18n } = useTranslation();
  const lf = useLangField();
  const isHindi = i18n.language === 'hi';
  const specialties = parseSpecialties(isHindi && doc.specialties_hi ? doc.specialties_hi : doc.specialties);
  const name  = lf(doc, 'name');
  const photo = doctorPhoto(doc);
  const availability = lf(doc, 'availability');

  return (
    // Phones: small photo beside the name, details full width below.
    // Large screens: tall photo on the left, everything else in the right column.
    <article className="d2-band grid grid-cols-[96px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] gap-x-4 gap-y-3 lg:gap-x-10 lg:gap-y-4 p-4 md:p-8 lg:p-10 mb-6 md:mb-10">
      <div className="w-[96px] lg:w-[320px] aspect-[4/5] rounded-xl lg:rounded-2xl border-[3px] lg:border-4 border-haldi bg-emerald-800 overflow-hidden self-start lg:row-span-6">
        {photo
          ? <img src={photo} srcSet={doctorSrcSet(doc)} sizes="(min-width: 1024px) 320px, 96px" alt={name} className="w-full h-full object-cover object-top" />
          : <span className="w-full h-full flex items-center justify-center font-display text-3xl lg:text-6xl">{doc.initials}</span>}
      </div>

      <div className="flex flex-col gap-1.5 lg:gap-3 min-w-0 self-center lg:self-auto">
        {lf(doc, 'tag') && (
          <span className="self-start bg-haldi text-ink text-xs lg:text-sm font-bold px-2.5 py-0.5 lg:px-3 lg:py-1 rounded-md">{lf(doc, 'tag')}</span>
        )}
        <h2 className="text-[1.6rem] md:text-5xl lg:text-6xl leading-[1.05]">{name}</h2>
        <p className="text-emerald-100 text-sm md:text-xl font-semibold">{lf(doc, 'specialty')}</p>
      </div>

      <div className="col-span-2 lg:col-span-1 lg:col-start-2 flex flex-col gap-3 lg:gap-4 min-w-0">
        <dl className="flex flex-wrap gap-x-8 lg:gap-x-10 gap-y-2 border-y border-white/20 py-3 lg:py-4">
          {[
            { label: t('doctorsPage.card.experience'), value: lf(doc, 'experience') },
            { label: t('doctorsPage.card.patients'),   value: lf(doc, 'patients_treated') },
          ].filter(s => s.value).map(s => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-emerald-100 text-xs lg:text-sm font-bold uppercase tracking-wide mt-1">{s.label}</dt>
              <dd className="font-display text-haldi text-2xl md:text-4xl leading-none">{s.value}</dd>
            </div>
          ))}
        </dl>

        {lf(doc, 'bio') && <p className="text-white/90 text-[15px] md:text-lg leading-relaxed max-w-3xl">{lf(doc, 'bio')}</p>}

        {specialties.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label={t('doctorsPage.card.specialties')}>
            {specialties.map((s, i) => (
              <li key={i} className="bg-paper text-ink text-xs md:text-sm font-semibold px-2.5 py-1 rounded-md">{s}</li>
            ))}
          </ul>
        )}

        {availability && (
          <p className="flex items-start gap-2 text-white/90 text-sm md:text-base">
            <Clock size={18} className="text-haldi shrink-0 mt-0.5" aria-hidden="true" />
            <span><strong>{t('doctorsPage.card.available')}:</strong> {availability}</span>
          </p>
        )}

        <button
          type="button"
          onClick={() => onBook(doc.name)}
          aria-label={`${t('doctorsPage.card.bookButton')} — ${name}`}
          className="d2-btn-haldi w-full sm:w-auto sm:self-start md:text-lg mt-1"
        >
          <Calendar size={20} aria-hidden="true" /> {t('doctorsPage.card.bookButton')}
        </button>
      </div>
    </article>
  );
};

/* ─────────────────────────────────────────────────────────────
   DoctorCard
────────────────────────────────────────────────────────────── */
const DoctorCard = ({ doc, onBook }) => {
  const { t } = useTranslation();
  const lf = useLangField();

  // Specialties: prefer Hindi array if available, else parse English string
  const { i18n } = useTranslation();
  const isHindi = i18n.language === 'hi';

  const rawSpecialties = isHindi && doc.specialties_hi
    ? doc.specialties_hi
    : doc.specialties;

  const specialties = Array.isArray(rawSpecialties)
    ? rawSpecialties
    : typeof rawSpecialties === 'string'
      ? rawSpecialties.split(',').map(s => s.trim()).filter(Boolean)
      : [];

  const displayName       = lf(doc, 'name');
  const displaySpecialty  = lf(doc, 'specialty');
  const displayExperience = lf(doc, 'experience');
  const displayBio        = lf(doc, 'bio');
  const displayTag        = lf(doc, 'tag');
  const displayPatients   = lf(doc, 'patients_treated');
  const displayAvailability = lf(doc, 'availability');

  return (
    <article className="d2-card flex flex-col overflow-hidden">
      {/* Card Header */}
      <div className="flex items-start gap-3 md:gap-4 p-4 md:p-6">
        <div className="w-[72px] h-[88px] md:w-24 md:h-28 rounded-xl border-[3px] border-haldi shrink-0 bg-emerald-700 flex items-center justify-center overflow-hidden">
          {doctorPhoto(doc)
            ? <img src={doctorPhoto(doc)} srcSet={doctorSrcSet(doc)} sizes="96px" alt={displayName} loading="lazy" className="w-full h-full object-cover object-top" />
            : <span className="font-display text-white text-3xl">{doc.initials}</span>
          }
        </div>
        <div className="min-w-0">
          {displayTag && (
            <span className="inline-block bg-emerald-700 text-white text-xs font-bold px-2.5 py-1 rounded-md mb-2">
              {displayTag}
            </span>
          )}
          <h3 className="font-display text-ink text-2xl leading-tight">{displayName}</h3>
          <p className="text-emerald-700 font-semibold text-base mt-0.5">{displaySpecialty}</p>
        </div>
      </div>

      {/* Stats Row */}
      <dl className="grid grid-cols-3 border-y-2 border-ink">
        {[
          { label: t('doctorsPage.card.experience'), value: displayExperience },
          { label: t('doctorsPage.card.patients'),   value: displayPatients },
          { label: t('doctorsPage.card.rating'),     value: `★ ${doc.rating ?? '5.0'}` },
        ].map(s => (
          <div key={s.label} className="text-center px-1.5 py-2 md:px-2 md:py-3 border-r-2 last:border-r-0 border-ink flex flex-col-reverse">
            <dt className="d2-muted text-xs font-bold uppercase tracking-wide mt-1">{s.label}</dt>
            <dd className="font-display text-ink text-xl leading-none">{s.value || '—'}</dd>
          </div>
        ))}
      </dl>

      {/* Body */}
      <div className="p-4 md:p-6 flex flex-col gap-3 md:gap-5 flex-1">
        {displayBio && <p className="text-[#3A362F] text-base leading-relaxed">{displayBio}</p>}

        {/* Specialties */}
        {specialties.length > 0 && (
          <div>
            <p className="d2-kicker mb-2">
              {t('doctorsPage.card.specialties')}
            </p>
            <ul className="flex flex-wrap gap-2">
              {specialties.map((s, i) => (
                <li
                  key={i}
                  className="border-2 border-ink/25 text-ink text-sm font-semibold px-2.5 py-1 rounded-md"
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Availability */}
        {displayAvailability && (
          <div className="flex items-start gap-2 text-ink text-base">
            <Clock size={18} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>{t('doctorsPage.card.available')}:</strong>{' '}
              {displayAvailability}
            </span>
          </div>
        )}

        {/* Book Button */}
        <button
          type="button"
          onClick={() => onBook(doc.name)} // always pass English name for URL/DB compatibility
          aria-label={`${t('doctorsPage.card.bookButton')} — ${displayName}`}
          className="d2-btn-dark w-full mt-auto"
        >
          <Calendar size={18} aria-hidden="true" /> {t('doctorsPage.card.bookButton')}
        </button>
      </div>
    </article>
  );
};

/* ─────────────────────────────────────────────────────────────
   Skeleton loader
────────────────────────────────────────────────────────────── */
const DoctorSkeleton = () => (
  <div className="d2-card overflow-hidden animate-pulse" aria-hidden="true">
    <div className="flex gap-4 p-6">
      <div className="w-24 h-28 rounded-xl bg-ink/10" />
      <div className="flex-1 space-y-3 pt-2">
        <div className="h-4 bg-ink/10 rounded w-1/3" />
        <div className="h-6 bg-ink/10 rounded w-3/4" />
        <div className="h-4 bg-ink/10 rounded w-1/2" />
      </div>
    </div>
    <div className="h-16 border-y-2 border-ink/10" />
    <div className="p-6 space-y-3">
      <div className="h-4 bg-ink/10 rounded w-full" />
      <div className="h-4 bg-ink/10 rounded w-2/3" />
      <div className="h-12 bg-ink/10 rounded-xl w-full mt-4" />
    </div>
  </div>
);

/* ─────────────────────────────────────────────────────────────
   Doctors Page
────────────────────────────────────────────────────────────── */
const Doctors = () => {
  const navigate = useNavigate();
  const { doctors, loading }    = useDoctors();
  const activeDoctors = doctors.filter(d => d.is_active !== false);
  // Founder (tag "Founder"), else the first doctor by display order
  const founder       = activeDoctors.find(isFounder) || activeDoctors[0] || null;
  const otherDoctors  = activeDoctors.filter(d => d !== founder);
  // SEO: the Vaidyas as structured data (English fields, founder first)
  useJsonLd('doctors', doctorsJsonLd(founder ? [founder, ...otherDoctors] : otherDoctors, doctorPhoto));
  const { t }                   = useTranslation();

  const handleBook = (doctorName) => {
    navigate(`/appointment${doctorName ? `?doctor=${encodeURIComponent(doctorName)}` : ''}`);
  };

  return (
    <div className="min-h-screen bg-paper text-ink">

      {/* ── Page header ── */}
      <PageHeader
        badge={<><Leaf size={14} aria-hidden="true" /> {t('doctorsPage.hero.badge')}</>}
        title={t('doctorsPage.hero.title')}
        subtitle={t('doctorsPage.hero.subtitle')}
      />
      <AnswerBox prefix="doctorsPage" />

      {/* ── Trust facts ── */}
      <div className="d2-x pt-8 md:pt-10">
        {/* gap-[2px] over an ink background draws even 2px dividers at every column count */}
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-[2px] bg-ink border-2 border-ink rounded-xl overflow-hidden">
          {[
            { icon: Star,    key: 'patients'   },
            { icon: Award,   key: 'affiliated' },
            { icon: Clock,   key: 'service'    },
            { icon: Leaf,    key: 'natural'    },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.key} className="bg-paper flex items-center gap-2.5 px-4 py-3.5 font-bold text-ink text-base">
                <Icon size={18} className="text-emerald-700 shrink-0" aria-hidden="true" />
                {t(`doctorsPage.trustBar.${item.key}`)}
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Doctor Cards ── */}
      <main className="d2-x d2-section" aria-label={t('doctorsPage.section.heading')}>
        <div className="mb-7 max-w-3xl">
          <h2 className="text-ink text-4xl md:text-[2.75rem] leading-tight">
            {t('doctorsPage.section.heading')}
          </h2>
          <p className="d2-lead mt-2">
            {t('doctorsPage.section.subtext')}
          </p>
        </div>

        {/* Founder first, large */}
        {!loading && founder && <FounderCard doc={founder} onBook={handleBook} />}

        <div
          className={`grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 ${otherDoctors.length > 2 ? 'xl:grid-cols-3' : ''}`}
          aria-busy={loading}
        >
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <DoctorSkeleton key={i} />)
            : otherDoctors.map((doc) => (
                <DoctorCard key={doc.id} doc={doc} onBook={handleBook} />
              ))
          }
        </div>
        {loading && <p className="sr-only" role="status">{t('doctorsPage.loading.cards')}</p>}
      </main>

      {/* ── Bottom CTA (turmeric band, same pattern as ContactCTA) ── */}
      <section className="bg-paper pb-14 md:pb-20">
        <div className="d2-x">
          <div className="bg-haldi border-2 border-ink rounded-2xl p-7 md:p-10 flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex flex-col gap-2">
              <h2 className="text-ink text-3xl md:text-[2.6rem] leading-tight">
                {t('doctorsPage.cta.heading')}
              </h2>
              <p className="text-ink/80 text-lg">
                {t('doctorsPage.cta.subtext')}
              </p>
            </div>
            <div className="lg:ml-auto flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleBook(null)}
                className="d2-btn-dark text-lg"
              >
                <Calendar size={20} aria-hidden="true" /> {t('doctorsPage.cta.bookButton')}
              </button>
              <Link
                to="/contact"
                className="d2-btn-outline text-lg"
              >
                {t('doctorsPage.cta.contactButton')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Doctors;
