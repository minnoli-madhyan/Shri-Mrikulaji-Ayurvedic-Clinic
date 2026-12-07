// src/lib/pageData.js — public lists (doctors, treatments, products, articles) captured at build time.
// scripts/prerender.mjs saves what each page loaded into <script type="application/json" id="smac-data">
// next to the prerendered HTML. The hooks start from that copy, so React's first render matches the
// page already on screen (no loading skeleton, no layout jump), then refresh it from the database.
const SCRIPT_ID = 'smac-data';

let seed = null;
try {
  const el = typeof document !== 'undefined' ? document.getElementById(SCRIPT_ID) : null;
  seed = el ? JSON.parse(el.textContent) : null;
} catch {
  seed = null;
}

/** Build-time copy of a list, or undefined when the page was not prerendered. */
export const seeded = (name) => (seed && Array.isArray(seed[name]) ? seed[name] : undefined);

/** Remember a freshly loaded list so the prerender script can save it with the page. */
export const record = (name, rows) => {
  if (typeof window === 'undefined' || !Array.isArray(rows)) return;
  window.__SMAC_DATA__ = { ...(window.__SMAC_DATA__ || {}), [name]: rows };
};
