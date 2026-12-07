// src/seo/applyMeta.js
// Writes the page's <title>, description, canonical, robots, Open Graph / Twitter tags
// and optional JSON-LD into <head>. Tags are updated in place (no duplicates).
import { SITE_NAME, DEFAULT_IMAGE, absoluteUrl } from './site.js';

function upsert(selector, create) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

function setMetaTag(attr, name, content) {
  const el = upsert(`meta[${attr}="${name}"]`, () => {
    const m = document.createElement('meta');
    m.setAttribute(attr, name);
    return m;
  });
  el.setAttribute('content', content);
}

function removeTag(selector) {
  document.head.querySelector(selector)?.remove();
}

/**
 * @param {object} m
 * @param {string} m.title
 * @param {string} [m.description]
 * @param {string} m.path          canonical path, e.g. "/doctors"
 * @param {string} [m.image]       absolute or site-relative image URL
 * @param {boolean} [m.index=true] false → noindex
 * @param {string} [m.type='website']
 * @param {string} [m.lang='en']
 * @param {object|object[]} [m.jsonLd]  page-specific structured data
 */
export function applyMeta({ title, description, path, image, index = true, type = 'website', lang = 'en', jsonLd }) {
  if (typeof document === 'undefined') return;
  const url = absoluteUrl(path || '/');
  const img = absoluteUrl(image || DEFAULT_IMAGE);

  if (title) document.title = title;
  if (description) setMetaTag('name', 'description', description);
  setMetaTag('name', 'robots', index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');

  const canonical = upsert('link[rel="canonical"]', () => {
    const l = document.createElement('link');
    l.rel = 'canonical';
    return l;
  });
  canonical.href = url;

  setMetaTag('property', 'og:site_name', SITE_NAME);
  setMetaTag('property', 'og:type', type);
  setMetaTag('property', 'og:url', url);
  if (title) setMetaTag('property', 'og:title', title);
  if (description) setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', img);
  setMetaTag('property', 'og:image:alt', title || SITE_NAME);
  setMetaTag('name', 'twitter:image:alt', title || SITE_NAME);
  setMetaTag('property', 'og:locale', lang === 'hi' ? 'hi_IN' : 'en_IN');
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  if (title) setMetaTag('name', 'twitter:title', title);
  if (description) setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', img);

  removeTag('script[data-page-jsonld]');
  if (jsonLd) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-page-jsonld', '');
    s.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(s);
  }
}
