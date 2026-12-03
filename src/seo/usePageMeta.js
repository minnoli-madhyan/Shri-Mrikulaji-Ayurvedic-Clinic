// src/seo/usePageMeta.js
// For pages whose title comes from data (blog posts). Pass null fields until loaded.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { applyMeta } from './applyMeta.js';

export function usePageMeta({ title, description, path, image, index = true, type = 'website', jsonLd }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.split('-')[0] || 'en';
  const ld = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    applyMeta({ title, description, path, image, index, type, lang, jsonLd: ld ? JSON.parse(ld) : null });
  }, [title, description, path, image, index, type, lang, ld]);
}
