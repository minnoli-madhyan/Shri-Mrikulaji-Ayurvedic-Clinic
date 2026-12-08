// scripts/prerender.mjs — run after `vite build` (npm run build:prerender).
//
// Opens every public page of the built site in headless Chrome and saves the finished page
// into dist/<route>/index.html, inside <div id="root">. Visitors (and search / AI crawlers)
// then get real content in the first HTML response instead of an empty page that waits for
// JavaScript. src/main.jsx then hydrates it: React adopts this HTML instead of redrawing it.
// For that the HTML must look like React's own server output (see the markers below), and
// src/lib/prerendered.js + src/lib/pageData.js make the first client render match the snapshot.
//
// Needs puppeteer-core (devDependency) and a local Chrome. Set CHROME_PATH if Chrome is elsewhere.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import { ROUTE_META } from '../src/seo/site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const CHROME = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => fs.existsSync(p));
const ROOT_TAG = '<div id="root"></div>';

const fileFor = (route) => (route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, route.slice(1), 'index.html'));
const subRoutes = (dir) => {
  const d = path.join(DIST, dir);
  return fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `/${dir}/${e.name}`)
    : [];
};

const routes = [
  ...Object.entries(ROUTE_META).filter(([, m]) => m.index).map(([r]) => r),
  ...subRoutes('services'),
  ...subRoutes('blogs'),
].filter((r) => fs.existsSync(fileFor(r)));

if (!CHROME) {
  console.warn('[prerender] Chrome not found — set CHROME_PATH. Skipping (pages stay client-rendered).');
  process.exit(0);
}

// Runs inside the page: turns the live DOM into HTML that React can hydrate.
function serializeRoot() {
  const root = document.getElementById('root');
  // Mark an element data-no-prerender to leave it empty in the saved HTML.
  root.querySelectorAll('[data-no-prerender]').forEach((el) => { el.textContent = ''; });
  // App.jsx wraps the routes in <Suspense> inside <main>. React's server renderer marks such a
  // boundary with <!--$--> ... <!--/$-->, and hydration expects the same markers.
  const main = root.querySelector('main');
  if (main) {
    main.prepend(document.createComment('$'));
    main.append(document.createComment('/$'));
  }
  // Keep neighbouring text nodes apart the way React's server renderer does (<!-- -->);
  // otherwise the HTML parser merges them and hydration sees different text.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const t of texts) {
    if (t.previousSibling && t.previousSibling.nodeType === Node.TEXT_NODE) {
      t.parentNode.insertBefore(document.createComment(' '), t);
    }
  }
  // Structured data the page adds at runtime (src/seo/useJsonLd.js): FAQ, doctors, products.
  const jsonld = [...document.head.querySelectorAll('script[data-jsonld]')].map((s) => s.outerHTML).join('');
  return { html: root.innerHTML, data: window.__SMAC_DATA__ || null, jsonld };
}

// Serve the fresh build; pages are captured first and written at the end, so the server
// always hands out the clean shells.
const server = await preview({ root: ROOT, preview: { port: 4179, strictPort: true, open: false }, logLevel: 'warn' });
const base = 'http://localhost:4179';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const snapshots = [];

try {
  for (const route of routes) {
    const page = await browser.newPage();
    // Final animation states, English, phone width (markup is the same at every width).
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.evaluateOnNewDocument(() => {
      try { localStorage.setItem('smac_language', 'en'); } catch { /* ignore */ }
    });
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(base + route, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('#root main')?.textContent.trim().length > 40, { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 700));
    const { html, data, jsonld } = await page.evaluate(serializeRoot);
    await page.close();
    snapshots.push([route, html, data, jsonld]);
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

let done = 0;
for (const [route, html, data, jsonld] of snapshots) {
  const file = fileFor(route);
  const shell = fs.readFileSync(file, 'utf8');
  if (!shell.includes(ROOT_TAG)) {
    console.warn('[prerender] no empty root in', file, '— skipped');
    continue;
  }
  // Lists the page loaded (src/lib/pageData.js); '<' escaped so the JSON cannot close the script tag.
  const json = data ? JSON.stringify(data).split('<').join('\\u003c') : '';
  const dataTag = data ? `<script type="application/json" id="smac-data">${json}</script>` : '';
  // A function replacer, so "$" in the page text is never read as a replacement pattern.
  const out = shell.replace(ROOT_TAG, () => `${dataTag}<div id="root">${html}</div>`);
  fs.writeFileSync(file, jsonld ? out.replace('</head>', () => `${jsonld}</head>`) : out);
  done += 1;
  console.log('[prerender]', route, `${Math.round(html.length / 1024)} KB`);
}
console.log(`[prerender] ${done}/${routes.length} pages`);
