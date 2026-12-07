// src/seo/site.js
// Single source of truth for search-engine metadata.
// Used in the browser (RouteMeta / usePageMeta) and at build time
// (scripts/prerender-seo.mjs writes a static HTML head + sitemap.xml per route).
// Plain JS, no imports, so Node can load it directly.

// The public domain. Change it here (or set VITE_SITE_URL) if the site moves.
export const SITE_URL = 'https://shrimac.com';
export const SITE_NAME = 'Shree Mrikula Ji Ayurvedic Clinic';
export const DEFAULT_IMAGE = '/images/og/home.jpg'; // 1200×630, for link previews (made by scripts/og/make-og.cjs)
export const ogImage = (name) => (name ? `/images/og/${name}.jpg` : DEFAULT_IMAGE);

// Public routes. `key` is the translation prefix holding { title, description }.
// `index: false` → <meta name="robots" content="noindex"> and left out of the sitemap.
export const ROUTE_META = {
  '/':                { key: 'meta',             index: true,  priority: 1.0, changefreq: 'weekly' },
  '/prakriti':        { key: 'prakriti.meta',    index: true, og: 'prakriti',  priority: 0.9, changefreq: 'monthly' },
  '/doctors':         { key: 'doctorsPage.meta', index: true, og: 'doctors',  priority: 0.8, changefreq: 'monthly' },
  '/services':        { key: 'servicesPage.meta', index: true, og: 'services', priority: 0.8, changefreq: 'monthly' },
  '/appointment':     { key: 'appointmentPage.meta', index: true, og: 'appointment', priority: 0.8, changefreq: 'monthly' },
  '/products':        { key: 'products.meta',    index: true, og: 'products',  priority: 0.7, changefreq: 'weekly' },
  '/about':           { key: 'aboutPage.meta',   index: true, og: 'about',  priority: 0.6, changefreq: 'yearly' },
  '/contact':         { key: 'contactPage.meta', index: true, og: 'contact',  priority: 0.6, changefreq: 'yearly' },
  '/blogs':           { key: 'blogsPage.meta',   index: true, og: 'blogs',  priority: 0.6, changefreq: 'weekly' },
  // Personal / in-progress pages: reachable, but never indexed
  '/prakriti/assess': { key: 'prakriti.meta',    index: false },
  '/cart':            { key: 'cart.meta',        index: false },
  '/history':         { key: 'historyPage.meta', index: false },
};

// Prefix rules for routes with parameters or private areas (checked after ROUTE_META).
export const PREFIX_META = [
  { prefix: '/prakriti/report/', key: 'prakriti.meta', index: false },
  { prefix: '/admin-dashboard',  key: 'meta', index: false },
  { prefix: '/doctor-dashboard', key: 'meta', index: false },
  { prefix: '/reset-password',   key: 'meta', index: false },
  // Treatment pages and blog posts set their own title/description once loaded (usePageMeta)
  { prefix: '/services/', key: 'servicesPage.meta', index: true, dynamic: true, og: 'services' },
  { prefix: '/blogs/', key: 'blogsPage.meta', index: true, dynamic: true, og: 'blogs' },
];

export function routeMetaFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (ROUTE_META[path]) return { path, ...ROUTE_META[path] };
  const hit = PREFIX_META.find(r => path.startsWith(r.prefix));
  if (hit) return { path, ...hit };
  return { path, key: 'meta', index: false, notFound: true };
}

export const absoluteUrl = (p = '/') => (/^https?:\/\//.test(p) ? p : SITE_URL + (p.startsWith('/') ? p : '/' + p));

// Business facts for structured data. Keep in sync with src/lib/contact.js.
export const CLINIC_JSONLD = {
  '@context': 'https://schema.org',
  '@type': ['MedicalClinic', 'LocalBusiness'],
  '@id': SITE_URL + '/#clinic',
  name: SITE_NAME,
  alternateName: ['Shri Mrikula Ji Ayurvedic Clinic', 'SMAC', 'श्री मृकुला जी आयुर्वेदिक क्लिनिक'],
  description:
    'Ayurvedic clinic in Sikandra Rao, Hathras, run by three generations of one family since 1975. Consultation at the clinic or online, Panchakarma and Ayurvedic medicines.',
  url: SITE_URL + '/',
  logo: SITE_URL + '/images/SMAC_logo.webp',
  image: SITE_URL + DEFAULT_IMAGE,
  telephone: '+91-9759991759',
  email: 'shrimac.70@gmail.com',
  foundingDate: '1975',
  founder: { '@type': 'Person', name: 'Vaidh Rajendra Singh' },
  medicalSpecialty: 'Ayurveda',
  priceRange: '₹',
  currenciesAccepted: 'INR',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'GT Road',
    addressLocality: 'Sikandra Rao',
    addressRegion: 'Uttar Pradesh',
    postalCode: '204215',
    addressCountry: 'IN',
  },
  geo: { '@type': 'GeoCoordinates', latitude: 27.6845285, longitude: 78.3797649 },
  hasMap: 'https://www.google.com/maps/place/Shree+Mrikula+Ji+Ayurvedic+clinic/@27.6845285,78.3797649,17z',
  areaServed: ['Sikandra Rao', 'Hathras', 'Aligarh', 'Etah', 'Kasganj', 'Uttar Pradesh', 'India'],
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '08:00',
      closes: '14:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '16:00',
      closes: '18:00',
    },
  ],
  availableService: [
    { '@type': 'MedicalTherapy', name: 'Ayurvedic consultation (in clinic and online)' },
    { '@type': 'MedicalTherapy', name: 'Panchakarma therapy' },
  ],
  knowsAbout: [
    'Ayurveda', 'Fever and infections', 'Liver and digestion', 'Kidney and urinary problems',
    'Joint pain and paralysis', 'Heart and blood health', 'Skin problems', "Women's health",
    "Men's health", 'Child care (Bal Rog)', 'Prakriti (Ayurvedic body type)',
  ],
  sameAs: [
    'https://www.instagram.com/shrimac.70',
    'https://www.facebook.com/profile.php?id=61580725830547',
  ],
};

export const WEBSITE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': SITE_URL + '/#website',
  url: SITE_URL + '/',
  name: SITE_NAME,
  inLanguage: ['en-IN', 'hi-IN'],
  publisher: { '@id': SITE_URL + '/#clinic' },
};
