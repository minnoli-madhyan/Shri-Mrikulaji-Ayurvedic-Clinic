// src/lazyPages.jsx — the site's lazy-loaded pages, each with a preload().
// Pages are split out so visitors don't download the dashboards. When a page arrives prerendered
// (scripts/prerender.mjs), src/main.jsx preloads that page's code before React's first render,
// so React draws the real page straight away instead of a "Loading…" placeholder over it.
import React, { lazy } from 'react';

function lazyPage(factory) {
  let Loaded = null;
  const load = () => factory().then((m) => { Loaded = m.default; return m; });
  const Lazy = lazy(load);
  const Page = (props) => (Loaded ? <Loaded {...props} /> : <Lazy {...props} />);
  Page.preload = load;
  return Page;
}

export const About = lazyPage(() => import('./pages/AboutUs'));
export const Services = lazyPage(() => import('./pages/Services'));
export const ServiceDetail = lazyPage(() => import('./pages/ServiceDetail'));
export const Products = lazyPage(() => import('./pages/products'));
export const History = lazyPage(() => import('./pages/History'));
export const Contact = lazyPage(() => import('./pages/ContactUs'));
export const Cart = lazyPage(() => import('./pages/Cart'));
export const Doctors = lazyPage(() => import('./pages/Doctors'));
export const AppointmentBooking = lazyPage(() => import('./pages/AppointmentBooking'));
export const AdminDashboard = lazyPage(() => import('./pages/AdminDashboard'));
export const DoctorDashboard = lazyPage(() => import('./pages/DoctorDashboard'));
export const Blogs = lazyPage(() => import('./pages/Blogs'));
export const BlogPost = lazyPage(() => import('./pages/BlogPost'));
export const ResetPassword = lazyPage(() => import('./pages/ResetPassword'));
export const PrakritiHome = lazyPage(() => import('./features/prakriti/pages/PrakritiHome'));
export const PrakritiAssess = lazyPage(() => import('./features/prakriti/pages/PrakritiAssess'));
export const PrakritiReport = lazyPage(() => import('./features/prakriti/pages/PrakritiReport'));
