// src/seo/useJsonLd.js
// Adds a page's own structured data (e.g. the doctor list, the product list) as a
// <script type="application/ld+json" data-jsonld="<id>"> in <head>, and removes it
// when the page unmounts. Separate from RouteMeta's breadcrumb script, so they never clash.
import { useEffect } from 'react';

export function useJsonLd(id, data) {
  const json = data ? JSON.stringify(data).replace(/</g, '\\u003c') : null;

  useEffect(() => {
    if (!json) return undefined;
    // A prerendered page already carries this script in its HTML (scripts/prerender.mjs): replace it.
    document.head.querySelectorAll('script[data-jsonld]').forEach((s) => { if (s.getAttribute('data-jsonld') === id) s.remove(); });
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-jsonld', id);
    el.textContent = json;
    document.head.appendChild(el);
    return () => el.remove();
  }, [id, json]);
}
