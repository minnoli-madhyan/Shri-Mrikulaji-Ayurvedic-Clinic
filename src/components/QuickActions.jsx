import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion as Motion } from 'framer-motion';
import { Phone, MessageCircle, CalendarCheck, Home, Leaf } from 'lucide-react';
import { CLINIC_PHONE, whatsappLink } from '../lib/contact';

// Pages where patients should not see the contact shortcuts
const HIDDEN_ON = ['/admin-dashboard', '/doctor-dashboard', '/reset-password'];

const itemCls = 'relative flex flex-col items-center justify-center gap-0.5 min-h-[58px] text-[11px] font-bold active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-haldi';

// Turmeric marker that slides to the current section
const Marker = ({ id, active }) =>
  active === id ? (
    <Motion.span layoutId="qa-marker" className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b bg-haldi" transition={{ type: 'spring', stiffness: 500, damping: 36 }} aria-hidden="true" />
  ) : null;

/**
 * Mobile: a bottom icon bar — Home, Treatments, Book (raised, centre), Call, WhatsApp.
 * The current section gets a turmeric marker that slides between items.
 * Desktop: a single round WhatsApp button in the bottom-right corner.
 */
const QuickActions = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  if (HIDDEN_ON.some(p => pathname.startsWith(p))) return null;

  const waHref = whatsappLink(t('quickActions.whatsappMessage'));
  const active = pathname === '/' ? 'home' : pathname.startsWith('/services') ? 'services' : pathname.startsWith('/appointment') ? 'book' : null;

  return (
    <>
      {/* Mobile bottom bar */}
      <nav
        aria-label={t('quickActions.whatsappLabel')}
        className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-paper border-t-2 border-ink pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-end">
          <Link to="/" aria-current={active === 'home' ? 'page' : undefined} className={`${itemCls} ${active === 'home' ? 'text-ink' : 'text-ink/70'}`}>
            <Marker id="home" active={active} />
            <Home size={20} aria-hidden="true" />
            {t('nav.home')}
          </Link>
          <Link to="/services" aria-current={active === 'services' ? 'page' : undefined} className={`${itemCls} ${active === 'services' ? 'text-ink' : 'text-ink/70'}`}>
            <Marker id="services" active={active} />
            <Leaf size={20} aria-hidden="true" />
            {t('nav.services')}
          </Link>
          <Link to="/appointment" aria-current={active === 'book' ? 'page' : undefined} className={`${itemCls} text-ink`}>
            <span className="-mt-6 mb-0.5 w-12 h-12 rounded-full bg-emerald-700 text-white border-[3px] border-paper shadow-[0_0_0_2px_#1C1A17] flex items-center justify-center" aria-hidden="true">
              <CalendarCheck size={22} />
            </span>
            {t('quickActions.book')}
          </Link>
          <a href={`tel:${CLINIC_PHONE}`} className={`${itemCls} text-emerald-800`}>
            <Phone size={20} aria-hidden="true" />
            {t('quickActions.call')}
          </a>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className={`${itemCls} text-[#075E54]`}>
            <MessageCircle size={20} aria-hidden="true" />
            {t('quickActions.whatsapp')}
          </a>
        </div>
      </nav>

      {/* Desktop WhatsApp button */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('quickActions.whatsappLabel')}
        title={t('quickActions.whatsappLabel')}
        className="hidden md:flex fixed bottom-8 right-8 z-50 w-14 h-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl hover:scale-105 active:scale-95 transition-transform"
      >
        <MessageCircle size={26} aria-hidden="true" />
      </a>
    </>
  );
};

export default QuickActions;
