// src/preloadPage.js — which lazy page a public URL shows (keep in step with the routes in App.jsx).
import * as P from './lazyPages';

const EXACT = {
  '/about': P.About, '/services': P.Services, '/products': P.Products, '/contact': P.Contact,
  '/doctors': P.Doctors, '/appointment': P.AppointmentBooking, '/blogs': P.Blogs, '/prakriti': P.PrakritiHome,
};

/** Loads the code for the page at `pathname`; resolves at once for the home page or unknown paths. */
export function preloadPage(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const page = EXACT[path]
    || (path.startsWith('/services/') && P.ServiceDetail)
    || (path.startsWith('/blogs/') && P.BlogPost);
  return page ? page.preload().catch(() => {}) : Promise.resolve();
}
