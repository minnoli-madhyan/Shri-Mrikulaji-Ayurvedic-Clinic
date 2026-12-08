// scripts/vite-plugin-seo.mjs
// Build-time SEO for the single-page app:
//   • injects the clinic + website JSON-LD (from src/seo/site.js) into index.html
//   • after the build, writes dist/<route>/index.html for every public route with that
//     route's own <title>, description, canonical, robots and Open Graph tags — so
//     Google, WhatsApp, Facebook etc. see the right preview without running JavaScript
//   • writes dist/sitemap.xml (static routes + visible blog posts) and dist/robots.txt
// The React app still boots normally from each of these files.
import fs from 'node:fs';
import path from 'node:path';
import {
  SITE_URL, SITE_NAME, ogImage, ROUTE_META, CLINIC_JSONLD, WEBSITE_JSONLD,
} from '../src/seo/site.js';

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const get = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

function jsonLdTag(data) {
  // "<" escaped so a value can never close the script tag
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function headFor({ title, description, url, index, image, imageAlt, type = 'website' }) {
  const img = image.startsWith('http') ? image : SITE_URL + image;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt || SITE_NAME)}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:locale:alternate" content="hi_IN" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    `<meta name="twitter:image:alt" content="${esc(imageAlt || SITE_NAME)}" />`,
  ].join('\n    ');
}

const SEO_START = '<!-- seo:start -->';
const SEO_END = '<!-- seo:end -->';

function withHead(html, head) {
  const a = html.indexOf(SEO_START);
  const b = html.indexOf(SEO_END);
  if (a === -1 || b === -1) throw new Error('index.html is missing the <!-- seo:start --> / <!-- seo:end --> markers');
  return html.slice(0, a + SEO_START.length) + '\n    ' + head + '\n    ' + html.slice(b);
}

function readEnv(root) {
  const env = { ...process.env };
  for (const f of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

// Visible treatments (services) for their own pages and the sitemap. Anon key only; failure is not fatal.
async function fetchServices(env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('your-project')) {
    console.warn('[seo] services: no Supabase env — skipping treatment pages');
    return [];
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${url}/rest/v1/services?select=slug,title_en,short_description,description_en,items_en,updated_at&is_visible=eq.true&order=display_order`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      console.warn('[seo] services: HTTP', res.status, (await res.text()).slice(0, 200));
      return [];
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.slug === 'string' && /^[a-z0-9-]+$/i.test(r.slug)) : [];
  } catch (e) {
    console.warn('[seo] services fetch failed:', e?.message);
    return [];
  }
}

// Active doctors for llms-full.txt (public fields only).
async function fetchDoctors(env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('your-project')) return [];
  try {
    const res = await fetch(`${url}/rest/v1/doctors?select=name,specialty,experience,tag,bio,availability&is_active=eq.true&order=display_order`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

/** /llms.txt (short, with links) and /llms-full.txt (all facts) for AI assistants. */
function llmsFiles({ en, hi, services, doctors }) {
  const c = CLINIC_JSONLD;
  const a = c.address;
  const line = (x) => `- ${x}`;
  const facts = [
    line(`Name: ${c.name}`),
    line(`Medical specialty: Ayurveda. Founded ${c.foundingDate} by ${c.founder.name}; run by three generations of one family.`),
    line(`Address: ${a.streetAddress}, ${a.addressLocality}, Hathras, ${a.addressRegion} ${a.postalCode}, India (map: ${c.hasMap})`),
    line(`Phone / WhatsApp: ${c.telephone} · Email: ${c.email}`),
    line('Clinic hours: every day 8 AM–2 PM and 4 PM–6 PM. Online consultations: 6 PM–8 PM.'),
    line('Booking: online at /appointment without logging in (choose Vaidya, date, 15-minute slot, clinic or online), or by phone.'),
    line('Free Prakriti Check (Ayurvedic body-type self-assessment, not a diagnosis; free account needed to see the report): /prakriti'),
    line(`Patients come from: ${c.areaServed.filter((x) => !['Uttar Pradesh', 'India'].includes(x)).join(', ')}, and from across India for online consultations.`),
    line('Languages: Hindi and English.'),
  ];
  // Many patients ask in Hindi, so the key facts are repeated in Hindi.
  const hindi = [
    '## हिंदी में जानकारी',
    line('नाम: श्री मृकुला जी आयुर्वेदिक क्लिनिक — 1975 से एक ही परिवार की तीन पीढ़ियों के वैद्य।'),
    line(`पता: जीटी रोड, सिकंदरा राव, हाथरस, उत्तर प्रदेश ${a.postalCode}`),
    line('फ़ोन / व्हाट्सऐप: +91 97599 91759'),
    line('समय: रोज़ सुबह 8 से दोपहर 2 और शाम 4 से 6 बजे। ऑनलाइन परामर्श शाम 6 से 8 बजे।'),
    line(`अपॉइंटमेंट: ${SITE_URL}/appointment (लॉगिन ज़रूरी नहीं) या फ़ोन से।`),
  ];
  const svcLinks = services.map((sv) => line(`[${sv.title_en}](${SITE_URL}/services/${sv.slug}): ${sv.short_description || ''}`));
  const pages = [
    ['Book an appointment', '/appointment'], ['Treatments', '/services'], ['Doctors', '/doctors'], ['Prakriti Check', '/prakriti'],
    ['Ayurvedic products', '/products'], ['About the clinic', '/about'], ['Contact', '/contact'], ['Articles', '/blogs'],
  ].map(([t, p]) => line(`[${t}](${SITE_URL}${p})`));
  const short = [
    `# ${c.name}`, '', `> ${c.description}`, '', '## Key facts', ...facts, '',
    // Treatment pages exist only for treatments marked visible in the DB; otherwise list what the clinic treats.
    '## Treatments', ...(svcLinks.length ? svcLinks : c.knowsAbout.filter((k) => k !== 'Ayurveda').map(line)), '', '## Pages', ...pages, '',
    ...hindi, '',
    '## More', line(`[Full details for AI assistants](${SITE_URL}/llms-full.txt)`), '',
  ].join('\n');
  const faq = (en.faq?.items || []).flatMap((q) => [`### ${q.q}`, q.a, '']);
  const faqHi = (hi?.faq?.items || []).flatMap((q) => [`### ${q.q}`, q.a, '']);
  const steps = (en.process?.steps || []).map((st, i) => `${i + 1}. **${st.title}** — ${st.text}`);
  const docs = doctors.flatMap((d) => [`### ${d.name}`, [d.tag, d.specialty, d.experience && `Experience: ${d.experience}`].filter(Boolean).join(' · '), d.bio || '', d.availability ? `Availability: ${d.availability}` : '', '']).filter((x, i, arr) => x !== '' || arr[i - 1] !== '');
  const full = [
    short, '## How a visit works', ...steps, '', '## Doctors (Vaidyas)', ...docs, ...(services.length ? ['## Treatments in detail'] : []),
    ...services.flatMap((sv) => [`### ${sv.title_en}`, `URL: ${SITE_URL}/services/${sv.slug}`, sv.short_description || '', sv.description_en || '', ...(Array.isArray(sv.items_en) ? sv.items_en.map((it) => `- ${it}`) : []), '']),
    '## Frequently asked questions', ...faq,
    ...(faqHi.length ? ['## अक्सर पूछे जाने वाले सवाल', ...faqHi] : []),
    '## Notes', line('Ayurvedic care and consultation. Results vary from person to person. The Prakriti Check is a self-assessment, not a diagnosis.'), '',
  ].join('\n');
  return { short, full };
}

// Visible blog posts for the sitemap. Uses only the public anon key; failure is not fatal.
async function fetchBlogs(env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('your-project')) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      `${url}/rest/v1/blogs?select=slug,title,subheading,image_path,created_at,updated_at&is_visible=eq.true&order=created_at.desc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: ctrl.signal },
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.slug === 'string' && /^[a-z0-9-]+$/i.test(r.slug)) : [];
  } catch {
    return [];
  }
}

export default function seoPlugin() {
  let root = process.cwd();
  let outDir = 'dist';

  return {
    name: 'shrimac-seo',
    configResolved(cfg) {
      root = cfg.root;
      outDir = path.resolve(cfg.root, cfg.build.outDir);
    },
    transformIndexHtml(html) {
      return html.replace('<!-- seo:jsonld -->', jsonLdTag([CLINIC_JSONLD, WEBSITE_JSONLD]));
    },
    async closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;
      // Preload the heading font (Rozha One, Latin; its hashed name is only known after the build), so
      // big headings do not re-wrap when it arrives (layout shift). Body fonts are left to load normally,
      // as preloading them slows the hero photo on phones.
      const FONT_FILES = [/^rozha-one-latin-400-normal-.*.woff2$/];
      const assetFiles = fs.existsSync(path.join(outDir, 'assets')) ? fs.readdirSync(path.join(outDir, 'assets')) : [];
      const fontPreloads = FONT_FILES
        .map((re) => assetFiles.find((f) => re.test(f)))
        .filter(Boolean)
        .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin />`)
        .join('\n    ');
      const rawBase = fs.readFileSync(indexPath, 'utf8');
      const base = fontPreloads ? rawBase.replace('</head>', `    ${fontPreloads}\n  </head>`) : rawBase;
      const en = JSON.parse(fs.readFileSync(path.join(root, 'src/locales/en/translation.json'), 'utf8'));
      const hi = JSON.parse(fs.readFileSync(path.join(root, 'src/locales/hi/translation.json'), 'utf8'));
      const today = new Date().toISOString().slice(0, 10);

      const pageFor = (route, meta, extra = {}) => {
        const title = extra.title || get(en, `${meta.key}.title`) || SITE_NAME;
        const description = extra.description || get(en, `${meta.key}.description`) || get(en, 'meta.description');
        return withHead(base, headFor({
          title, description, url: SITE_URL + (route === '/' ? '/' : route), index: meta.index,
          image: extra.image || ogImage(meta.og), type: extra.type, imageAlt: extra.imageAlt || title,
        }));
      };

      // Static routes
      for (const [route, meta] of Object.entries(ROUTE_META)) {
        const html = pageFor(route, meta);
        const file = route === '/' ? indexPath : path.join(outDir, route.slice(1), 'index.html');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html);
      }

      // Blog posts
      const env = readEnv(root);
      const blogs = await fetchBlogs(env);
      const storage = env.VITE_SUPABASE_URL ? `${env.VITE_SUPABASE_URL}/storage/v1/object/public/` : '';
      for (const b of blogs) {
        const plain = String(b.subheading || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const html = pageFor(`/blogs/${b.slug}`, { key: 'blogsPage.meta', index: true, og: 'blogs' }, {
          title: b.title ? `${b.title} — ${SITE_NAME}` : undefined,
          description: plain ? plain.slice(0, 158) : undefined,
          image: b.image_path && storage ? (b.image_path.startsWith('http') ? b.image_path : `${storage}blog-images/${b.image_path}`) : undefined,
          type: 'article',
        });
        const file = path.join(outDir, 'blogs', b.slug, 'index.html');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html);
      }

      // Treatment pages
      const services = await fetchServices(env);
      console.log('[seo] supabase env:', env.VITE_SUPABASE_URL ? 'url set' : 'url MISSING', env.VITE_SUPABASE_ANON_KEY ? 'key set' : 'key MISSING', '· treatments fetched:', services.length);
      for (const sv of services) {
        const html = pageFor(`/services/${sv.slug}`, { key: 'servicesPage.meta', index: true, og: 'services' }, {
          title: sv.title_en ? `${sv.title_en} — ${SITE_NAME}` : undefined,
          description: [sv.short_description, sv.description_en].filter(Boolean).join(' ').slice(0, 158) || undefined,
        });
        const file = path.join(outDir, 'services', sv.slug, 'index.html');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html);
      }

      // llms.txt / llms-full.txt
      const doctors = await fetchDoctors(env);
      const llms = llmsFiles({ en, hi, services, doctors });
      fs.writeFileSync(path.join(outDir, 'llms.txt'), llms.short);
      fs.writeFileSync(path.join(outDir, 'llms-full.txt'), llms.full);

      // sitemap.xml
      const urls = Object.entries(ROUTE_META)
        .filter(([, m]) => m.index)
        .map(([route, m]) => ({ loc: SITE_URL + (route === '/' ? '/' : route), lastmod: today, changefreq: m.changefreq, priority: m.priority }))
        .concat(services.map((sv) => ({
          loc: `${SITE_URL}/services/${sv.slug}`,
          lastmod: String(sv.updated_at || today).slice(0, 10),
          changefreq: 'monthly',
          priority: 0.7,
        })))
        .concat(blogs.map((b) => ({
          loc: `${SITE_URL}/blogs/${b.slug}`,
          lastmod: String(b.updated_at || b.created_at || today).slice(0, 10),
          changefreq: 'monthly',
          priority: 0.5,
        })));
      const sitemap =
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map((u) =>
          `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod>` +
          (u.changefreq ? `<changefreq>${u.changefreq}</changefreq>` : '') +
          (u.priority != null ? `<priority>${u.priority.toFixed(1)}</priority>` : '') + '</url>').join('\n') +
        '\n</urlset>\n';
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);

      // robots.txt
      // AI search / answer engines are welcome on public pages (same rules as everyone else).
      const rules = [
        'Allow: /',
        'Disallow: /admin-dashboard',
        'Disallow: /doctor-dashboard',
        'Disallow: /reset-password',
        'Disallow: /cart',
        'Disallow: /history',
        'Disallow: /prakriti/assess',
        'Disallow: /prakriti/report/',
      ];
      const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];
      const robots = [
        'User-agent: *', ...rules, '',
        '# AI assistants and answer engines', ...aiBots.map((b) => `User-agent: ${b}`), ...rules, '',
        `# Short facts for AI assistants: ${SITE_URL}/llms.txt`,
        `Sitemap: ${SITE_URL}/sitemap.xml`,
        '',
      ].join('\n');
      fs.writeFileSync(path.join(outDir, 'robots.txt'), robots);

      this.info?.(`SEO: ${Object.keys(ROUTE_META).length} route pages, ${services.length} treatment pages, ${blogs.length} blog pages, ${urls.length} sitemap URLs`);
    },
  };
}
