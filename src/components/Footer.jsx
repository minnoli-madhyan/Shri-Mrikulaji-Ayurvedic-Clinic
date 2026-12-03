// src/components/Footer.jsx
import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, Phone, Clock, ArrowUp, Mail, MessageCircle,
  ChevronRight, ChevronDown, Shield, Award,
  Instagram, Facebook, Linkedin
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CLINIC_PHONE, whatsappLink } from '../lib/contact';

// Phones: the column heading toggles its list (folded by default); md and up: always open.
const FoldHeading = ({ id, open, onToggle, children }) => (
  <h4 className="text-white font-bold text-base mb-3 md:mb-6">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={id}
      className="md:pointer-events-none w-full flex items-center gap-2 min-h-[44px] md:min-h-0 text-left"
    >
      <span className="w-6 h-0.5 bg-emerald-500 inline-block rounded-full" aria-hidden="true" />
      <span className="flex-1">{children}</span>
      <ChevronDown size={18} aria-hidden="true" className={`md:hidden transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
    </button>
  </h4>
);

const Footer = () => {
  const { t } = useTranslation();
  const year      = new Date().getFullYear();
  const footerRef = useRef(null);
  const [showScrollTop, setShowScrollTop] = React.useState(false);
  const [openFold, setOpenFold] = React.useState(null); // phones: which footer list is open

  React.useEffect(() => {
    const h = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);


  // Translated quick links array
  const quickLinks = [
    ['/', t('footer.quickLinks.links.home')],
    ['/about', t('footer.quickLinks.links.about')],
    ['/services', t('footer.quickLinks.links.services')],
    ['/prakriti', t('prakriti.entry.footerLink')],
    ['/doctors', t('footer.quickLinks.links.doctors')],
    ['/products', t('footer.quickLinks.links.products')],
    ['/appointment', t('footer.quickLinks.links.appointment')],
    ['/contact', t('footer.quickLinks.links.contact')],
  ];

  const specializations = t('footer.specializations.items', { returnObjects: true });

  const badges = [
    { icon: Shield, label: t('footer.badges.ayush') },
    { icon: Shield, label: t('footer.badges.nima') },
    { icon: Award,  label: t('footer.badges.since') },
  ];

  return (
    <>
      <footer ref={footerRef} className="bg-ink text-emerald-100 border-t-4 border-haldi">
        

        <div className="d2-x pt-8 pb-6 md:pt-14 md:pb-10 grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-5 md:gap-10">

          {/* Brand */}
          <div className="footer-col col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2.5 mb-5">
              <img
                src="/images/SMAC_logo.webp"
                alt=""
                width="40"
                height="40"
                loading="lazy"
                className="w-10 h-10 rounded-full bg-white/10"
              />
              <div>
                <p className="text-white font-bold text-lg leading-none">{t('brand.name')}</p>
                <p className="text-emerald-400 text-[10px] uppercase tracking-widest font-semibold">
                  {t('brand.subtitle')}
                </p>
              </div>
            </div>
            <p className="text-emerald-200/90 text-sm leading-relaxed mb-4 md:mb-6">
              {t('footer.brand.tagline')}
            </p>
            <div className="flex flex-wrap gap-2">
              {badges.map(b => (
                <div
                  key={b.label}
                  className="trust-badge flex items-center gap-1.5 bg-emerald-900/60 border border-emerald-800 px-3 py-1.5 rounded-full text-xs text-emerald-300 font-medium"
                >
                  <b.icon size={12} className="text-emerald-400"/>{b.label}
                </div>
              ))}
            </div>
            {/* Social Media */}
            <div className="flex items-center gap-3 mt-5">
              <a href="https://www.instagram.com/shrimac.70?igsh=N3p3MmIyaGdqdDBj" target="_blank" rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-emerald-900/60 border border-emerald-800 text-emerald-400 hover:bg-haldi hover:border-haldi hover:text-ink transition-all duration-200">
                <Instagram size={15}/>
              </a>
              <a href="https://www.facebook.com/profile.php?id=61580725830547" target="_blank" rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-emerald-900/60 border border-emerald-800 text-emerald-400 hover:bg-haldi hover:border-haldi hover:text-ink transition-all duration-200">
                <Facebook size={15}/>
              </a>
              <a href="https://www.linkedin.com/company/shree-mrikulaji-ayurvedicclinic/" target="_blank" rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-emerald-900/60 border border-emerald-800 text-emerald-400 hover:bg-haldi hover:border-haldi hover:text-ink transition-all duration-200">
                <Linkedin size={15}/>
              </a>
            </div>
          </div>

          {/* Contact */}
          <div className="footer-col col-span-2 sm:col-span-1">
            <h4 className="text-white font-bold text-base mb-3 md:mb-6 flex items-center gap-2">
              <span className="w-6 h-0.5 bg-emerald-500 inline-block rounded-full"/>
              {t('footer.clinic.heading')}
            </h4>
            <ul className="space-y-2.5 md:space-y-4 text-sm">
              <li className="flex gap-3 items-start">
                <MapPin size={16} className="text-emerald-400 mt-0.5 shrink-0"/>
                <a
                  href="https://www.google.com/maps/place/Shree+Mrikula+Ji+Ayurvedic+clinic/@23.3382838,70.416484,6z/data=!4m6!3m5!1s0x3974edce11457ca1:0xa0274c10a3c57f7a!8m2!3d27.6845285!4d78.3797649!16s%2Fg%2F11xgh3_p2s?entry=tts"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-100/90 hover:text-white transition-colors whitespace-pre-line"
                >
                  {t('footer.clinic.address')}
                </a>
              </li>
              <li className="flex gap-3 items-center">
                <Phone size={16} className="text-emerald-400 shrink-0"/>
                <a href={`tel:${CLINIC_PHONE}`} className="text-emerald-100/90 hover:text-white transition-colors">
                  {t('footer.clinic.phone')}
                </a>
              </li>
              <li className="flex gap-3 items-center">
                <MessageCircle size={16} className="text-emerald-400 shrink-0"/>
                <a
                  href={whatsappLink(t('quickActions.whatsappMessage'))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-100/90 hover:text-white transition-colors"
                >
                  {t('quickActions.whatsappLabel')}
                </a>
              </li>
              <li className="flex gap-3 items-center">
                <Mail size={16} className="text-emerald-400 shrink-0"/>
                <a href="mailto:Shrimac.70@gmail.com" className="text-emerald-100/90 hover:text-white transition-colors break-all">
                  {t('footer.clinic.email')}
                </a>
              </li>
              <li className="flex gap-3 items-start">
                <Clock size={16} className="text-emerald-400 mt-0.5 shrink-0"/>
                <span className="text-emerald-100/90 whitespace-pre-line">
                  {t('footer.clinic.hours')}
                </span>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="footer-col col-span-2 sm:col-span-1">
            <FoldHeading id="ft-links" open={openFold === 'links'} onToggle={() => setOpenFold(o => (o === 'links' ? null : 'links'))}>
              {t('footer.quickLinks.heading')}
            </FoldHeading>
            <ul id="ft-links" className={`space-y-1 md:space-y-3 text-sm md:block ${openFold === 'links' ? 'block' : 'hidden'}`}>
              {quickLinks.map(([to, label]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="flex items-center gap-2 min-h-[40px] md:min-h-0 text-emerald-200/90 hover:text-white transition-colors group"
                  >
                    <ChevronRight size={13} className="text-emerald-600 group-hover:text-emerald-400 transition-colors"/>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Specializations */}
          <div className="footer-col col-span-2 sm:col-span-1">
            <FoldHeading id="ft-spec" open={openFold === 'spec'} onToggle={() => setOpenFold(o => (o === 'spec' ? null : 'spec'))}>
              {t('footer.specializations.heading')}
            </FoldHeading>
            <ul id="ft-spec" className={`space-y-1 md:space-y-2.5 text-sm md:mb-6 md:block ${openFold === 'spec' ? 'block' : 'hidden'}`}>
              {Array.isArray(specializations) && specializations.map(s => (
                <li key={s}>
                  <Link
                    to="/services"
                    className="flex items-center gap-2 min-h-[40px] md:min-h-0 text-emerald-200/90 hover:text-emerald-300 transition-colors group cursor-pointer"
                  >
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0 group-hover:bg-emerald-400 transition-colors"/>
                    {s}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden md:block bg-emerald-900/50 border border-emerald-800/60 rounded-2xl p-4">
              <p className="text-emerald-100/80 text-xs italic leading-relaxed">
                {t('footer.specializations.quote')}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-emerald-900/60 d2-x py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-emerald-300/80">
          <p>{t('footer.copyright', { year })}</p>
        </div>
      </footer>

      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="hidden md:block fixed md:bottom-28 md:right-9 z-50 bg-ink text-white p-3.5 rounded-full border-2 border-haldi hover:bg-emerald-800 transition-colors duration-200 active:scale-90"
          aria-label={t('footer.scrollTop')}
        >
          <ArrowUp size={20}/>
        </button>
      )}
    </>
  );
};

export default Footer;
