// src/seo/RouteMeta.jsx
// Sets title / description / canonical / robots / social tags for the current route,
// in the visitor's language. Routes marked `dynamic` (blog posts) set their own via usePageMeta.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { applyMeta } from './applyMeta.js';
import { routeMetaFor, absoluteUrl, ogImage, SITE_NAME } from './site.js';

function breadcrumbJsonLd(path, title) {
  if (!path || path === '/') return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: (title || '').split(' — ')[0], item: absoluteUrl(path) },
    ],
  };
}

const RouteMeta = () => {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.split('-')[0] || 'en';

  useEffect(() => {
    const r = routeMetaFor(pathname);
    if (r.dynamic) return;
    const title = r.notFound ? `Page not found — ${SITE_NAME}` : t(`${r.key}.title`);
    const description = t(`${r.key}.description`, { defaultValue: t('meta.description') });
    applyMeta({
      title,
      description,
      path: r.path,
      image: ogImage(r.og),
      index: r.index,
      lang,
      jsonLd: r.index ? breadcrumbJsonLd(r.path, title) : null,
    });
  }, [pathname, lang, t]);

  return null;
};

export default RouteMeta;
