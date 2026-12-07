// src/pages/AboutUs.jsx — theme D2
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  History, Users, Award, Heart, ShieldCheck,
  Leaf, Quote, Star, CheckCircle2, Target,
  Calendar,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import AnswerBox from '../components/AnswerBox';

/* ─── Per-member assets, keyed to member index ──────────────────── */
const memberInitials = ['RS', 'LS', 'MS', 'TS'];
const memberPhotos = [
  '/images/doctors/Rajendra_singh.webp?v=2',
  '/images/doctors/Lalitendra_Singh.webp?v=2',
  '/images/doctors/Mridul_Sengar.webp?v=2',
  '/images/doctors/clinic_manager.webp?v=2',
];

/* ─── Team Card (green band, same pattern as FounderBand) ───────── */
const TeamCard = ({ member, index }) => {
  const { t } = useTranslation();
  const initials = memberInitials[index];
  const photo = memberPhotos[index];

  return (
    <article className="d2-band p-4 md:p-8 xl:p-10 grid grid-cols-[112px_minmax(0,1fr)] gap-x-4 gap-y-4 md:gap-x-10 md:gap-y-5 md:grid-cols-[auto_minmax(0,1fr)]">
      {/* Photo or initials */}
      <div className="w-[112px] h-[140px] md:w-[260px] md:h-[325px] xl:w-[300px] xl:h-[375px] md:row-span-3 rounded-xl md:rounded-2xl overflow-hidden border-[3px] md:border-4 border-haldi shadow-lg shrink-0 bg-emerald-800 flex items-center justify-center">
        {photo ? (
          <img
            src={photo}
            alt={member.name}
            loading="lazy"
            width="300"
            height="375"
            className="w-full h-full object-cover object-top"
            onError={e => {
              e.target.style.display = 'none';
              const fallback = document.createElement('div');
              fallback.className = 'w-full h-full flex items-center justify-center text-white font-bold text-2xl';
              fallback.textContent = initials; // text, never HTML
              e.target.parentElement.replaceChildren(fallback);
            }}
          />
        ) : (
          <span className="text-white font-bold text-2xl">{initials}</span>
        )}
      </div>

      {/* Name, role, bio, quote */}
      <div className="flex flex-col gap-1.5 md:gap-3 min-w-0 self-center md:self-auto">
        <span className="self-start bg-haldi text-ink text-xs md:text-sm font-bold px-2.5 py-0.5 md:px-3 md:py-1 rounded-md">
          {member.tag}
        </span>
        <h3 className="font-display text-[1.45rem] md:text-[2.1rem] leading-tight">{member.name}</h3>
        <p className="text-emerald-100 text-sm md:text-lg">
          {member.role} · <span className="font-bold text-white">{member.exp}</span>{' '}
          <span className="text-emerald-100/80 text-sm md:text-base">{t('aboutPage.team.expLabel')}</span>
        </p>
      </div>

      {/* Bio + quote: full width under the photo on phones, beside it on larger screens */}
      <div className="col-span-2 md:col-span-1 md:col-start-2 flex flex-col gap-2 md:gap-3 min-w-0">
        <p className="text-white/90 text-[15px] md:text-lg leading-relaxed max-w-[70ch]">{member.bio}</p>
        <p className="text-white text-[15px] md:text-xl font-medium flex gap-2">
          <Quote size={20} className="text-haldi shrink-0 mt-1" aria-hidden="true" />
          <span>"{member.quote}"</span>
        </p>
      </div>

      {/* Specialties */}
      <div className="col-span-2 md:col-span-1 md:col-start-2 flex flex-col gap-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-100 mb-2.5">
            {t('aboutPage.team.specialtiesLabel')}
          </p>
          <ul className="flex flex-wrap gap-2">
            {member.specialties.map((s, si) => (
              <li key={si} className="bg-paper text-ink text-xs md:text-sm font-semibold px-2.5 py-1 md:px-3 md:py-1.5 rounded-md">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
};

/* ─── Page ───────────────────────────────────────────────────────── */
const AboutUs = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleBookClick = () => {
    navigate('/appointment');
  };

  // Pull translated arrays
  const teamMembers   = t('aboutPage.team.members',   { returnObjects: true });
  const timelineItems = t('aboutPage.timeline.items', { returnObjects: true });
  const missionItems  = t('aboutPage.mission.items',  { returnObjects: true });
  const standoutItems = t('aboutPage.standout.items', { returnObjects: true });

  const standoutIcons = [Heart, Star, Users, ShieldCheck, Award, Leaf];

  return (
    <div className="bg-paper text-ink min-h-screen overflow-x-hidden">

      {/* ── Page header ──────────────────────────────────── */}
      <PageHeader
        badge={t('aboutPage.hero.badge')}
        title={t('aboutPage.hero.title')}
        subtitle={t('aboutPage.hero.subtitle')}
      />
      <AnswerBox prefix="aboutPage" />

      {/* ── Origin Story + Mission ───────────────────────── */}
      <section className="d2-x d2-section">
        <div className="grid lg:grid-cols-2 gap-6 md:gap-10 lg:gap-14 items-start">
          <div className="flex flex-col gap-5">
            <p className="d2-kicker flex items-center gap-2">
              <History size={20} aria-hidden="true" />
              {t('aboutPage.story.label')}
            </p>
            <h2 className="d2-h2">{t('aboutPage.story.heading')}</h2>
            <div className="flex flex-col gap-5 d2-lead">
              <p dangerouslySetInnerHTML={{ __html: t('aboutPage.story.para1') }} />
              <p>{t('aboutPage.story.para2')}</p>
            </div>
            <blockquote className="bg-haldi-light border-2 border-ink rounded-xl p-5 md:p-6 flex gap-3">
              <Quote className="text-ink shrink-0" size={28} aria-hidden="true" />
              <p className="text-ink text-lg md:text-2xl font-medium leading-snug">
                "{t('aboutPage.story.founderQuote')}"
              </p>
            </blockquote>
          </div>

          <div className="d2-card p-6 md:p-8">
            <h3 className="text-2xl font-bold text-ink mb-3 flex items-center gap-2">
              <Target className="text-emerald-700 shrink-0" aria-hidden="true" /> {t('aboutPage.mission.heading')}
            </h3>
            <p className="d2-muted text-base md:text-lg mb-3 md:mb-5">{t('aboutPage.mission.subtext')}</p>
            <ul className="border-t-2 border-ink">
              {Array.isArray(missionItems) && missionItems.map((item, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5 md:py-3.5 border-b border-ink/15 last:border-b-0">
                  <CheckCircle2 className="text-emerald-700 shrink-0" size={22} aria-hidden="true" />
                  <span className="font-bold text-ink text-base md:text-lg">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Our Founder ──────────────────────────────────── */}
      <section className="border-t-2 border-ink d2-x d2-section">
        <div className="flex flex-col gap-2 mb-7 max-w-3xl">
          <h2 className="d2-h2">{t('aboutPage.team.heading')}</h2>
          <p className="d2-lead">{t('aboutPage.team.subtext')}</p>
        </div>

        <div className="flex flex-col gap-6">
          {Array.isArray(teamMembers) && teamMembers.slice(0, 1).map((member, i) => (
            <TeamCard key={i} member={member} index={i} />
          ))}
        </div>
      </section>

      {/* ── Timeline + clinic photo ──────────────────────── */}
      <section className="border-t-2 border-ink d2-x d2-section">
        <div className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-6 md:gap-10 lg:gap-14 items-start">
          <div>
            <div className="flex flex-col gap-2 mb-8">
              <h2 className="d2-h2">{t('aboutPage.timeline.heading')}</h2>
              <p className="d2-kicker">{t('aboutPage.timeline.subtext')}</p>
            </div>
            <ol className="border-l-2 border-ink">
              {Array.isArray(timelineItems) && timelineItems.map((m, i) => (
                <li key={i} className="relative pl-5 md:pl-8 pb-5 md:pb-8 last:pb-0">
                  <span className="absolute -left-[7px] top-2 md:top-3 w-3 h-3 bg-ink rounded-sm" aria-hidden="true" />
                  <span className="font-display text-emerald-700 text-2xl md:text-5xl leading-none block mb-1 md:mb-2">{m.year}</span>
                  <h3 className="text-lg md:text-2xl font-bold text-ink mb-0.5 md:mb-1">{m.title}</h3>
                  <p className="d2-muted text-sm md:text-lg leading-relaxed">{m.desc}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-haldi rounded-2xl p-3 md:p-3.5 rotate-[1.5deg] h-[170px] sm:h-[380px] lg:h-[520px] lg:sticky lg:top-28">
            <img
              src="/images/about-bg.webp"
              alt=""
              loading="lazy"
              className="w-full h-full object-cover rounded-[10px] -rotate-[1.5deg]"
            />
          </div>
        </div>
      </section>

      {/* ── Stand Out ─────────────────────────────────────── */}
      <section className="border-t-2 border-ink d2-x d2-section">
        <h2 className="d2-h2 mb-4 md:mb-8">{t('aboutPage.standout.heading')}</h2>
        <ul className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4">
          {Array.isArray(standoutItems) && standoutItems.map((text, i) => {
            const Icon = standoutIcons[i] || Leaf;
            return (
              <li key={i} className="d2-card flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 md:p-5">
                <span className="w-9 h-9 md:w-11 md:h-11 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="font-bold text-ink text-sm md:text-lg leading-snug">{text}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-10 flex flex-col gap-6">
          <button
            type="button"
            onClick={handleBookClick}
            className="d2-btn-dark md:text-lg w-full sm:w-auto sm:self-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-haldi"
            aria-label={t('aboutPage.standout.bookButton')}
          >
            <Calendar size={20} aria-hidden="true" /> {t('aboutPage.standout.bookButton')}
          </button>
          <p className="font-display text-ink text-2xl md:text-3xl leading-snug max-w-3xl">
            {t('aboutPage.standout.closingQuote')}
          </p>
        </div>
      </section>
    </div>
  );
};

export default AboutUs;
