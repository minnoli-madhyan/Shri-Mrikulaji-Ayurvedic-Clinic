// src/components/LanguageSwitcher.jsx — compact icon button (theme D2)
// Shows a globe-style icon with a tiny label of the language it switches TO.
import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../i18n';

const LanguageSwitcher = ({ className = '' }) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language?.split('-')[0] || 'en';
  const next = currentLang === 'en' ? 'hi' : 'en';
  const label = next === 'hi' ? 'हिंदी में देखें' : 'View in English';

  return (
    <button
      type="button"
      onClick={() => changeLanguage(next)}
      aria-label={label}
      title={label}
      className={`relative w-10 h-11 sm:w-11 flex items-center justify-center rounded-lg text-ink hover:bg-haldi-light transition-colors ${className}`}
    >
      <Languages size={22} aria-hidden="true" />
      <span
        aria-hidden="true"
        className={`absolute -bottom-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-md bg-ink text-white text-[10px] font-bold leading-5 text-center ${next === 'hi' ? 'font-devanagari' : ''}`}
      >
        {next === 'hi' ? 'हि' : 'EN'}
      </span>
    </button>
  );
};

export default LanguageSwitcher;
