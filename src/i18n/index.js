// src/i18n/index.js
// Production-grade i18n configuration
// - Auto-detects browser language (en/hi)
// - Persists selection to localStorage
// - Lazy-loads translation JSONs for scalability
// - Falls back gracefully to English

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from '../locales/en/translation.json';
// The few Hindi strings shown on the English home page (bilingual headline, treatment names).
// Built by the hi-core plugin in vite.config.js, so only these sections ship in the first download.
import hiCore from 'virtual:hi-core';

const SUPPORTED_LANGUAGES = ['en', 'hi'];
const FALLBACK_LANGUAGE = 'en';
const STORAGE_KEY = 'smac_language';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // Resources (add more languages here in future)
    resources: {
      en: { translation: enTranslation },
      // The rest of Hindi is loaded on demand (loadHindi) to keep the first download small.
      hi: { translation: hiCore },
    },

    // Language detection order: localStorage → browser → fallback
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
      // Only accept supported languages; fall back to 'en' otherwise
      convertDetectedLanguage: (lng) => {
        const base = lng?.split('-')[0]; // e.g. 'en-US' → 'en'
        return SUPPORTED_LANGUAGES.includes(base) ? base : FALLBACK_LANGUAGE;
      },
    },

    partialBundledLanguages: true,
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,

    // Interpolation
    interpolation: {
      escapeValue: false, // React already sanitizes
    },

    // Namespace
    defaultNS: 'translation',
    ns: ['translation'],

    // Debugging (disable in production)
    debug: import.meta.env.DEV,

    // React-specific settings
    react: {
      useSuspense: false, // Disable suspense for easier error boundaries
    },
  });

let hiLoading = null;
/** Fetches the Hindi translations once and registers them. */
export const loadHindi = () =>
  (hiLoading ??= import('../locales/hi/translation.json').then((m) => {
    i18n.addResourceBundle('hi', 'translation', m.default, true, true);
  }));

// A visitor who chose Hindi before: fetch it now and re-render once it arrives.
if (i18n.language === 'hi') loadHindi().then(() => i18n.changeLanguage('hi'));

/**
 * Change language and persist to localStorage.
 * @param {'en'|'hi'} lang
 */
export const changeLanguage = (lang) => {
  if (!SUPPORTED_LANGUAGES.includes(lang)) return;
  (lang === 'hi' ? loadHindi() : Promise.resolve()).then(() => i18n.changeLanguage(lang));
  localStorage.setItem(STORAGE_KEY, lang);
  // Update html lang attribute for accessibility + SEO
  document.documentElement.lang = lang;
  // Apply Hindi font class for clean rendering
  if (lang === 'hi') {
    document.body.classList.add('lang-hi');
  } else {
    document.body.classList.remove('lang-hi');
  }
};

export { SUPPORTED_LANGUAGES, FALLBACK_LANGUAGE, STORAGE_KEY };
export default i18n;
