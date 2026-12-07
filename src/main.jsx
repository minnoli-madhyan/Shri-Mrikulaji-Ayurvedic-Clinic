// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
// Fonts are served from this site (no third-party request blocking the first paint).
import '@fontsource/rozha-one/400.css';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import '@fontsource/mukta/800.css';
import './index.css'
import './App.css';

// ⚡ Initialize i18n BEFORE rendering (synchronous with bundled translations)
import './i18n/index.js';

import { preloadPage } from './preloadPage';

const rootEl = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// A prerendered page (scripts/prerender.mjs) is already on screen. Load its code, then let React
// adopt that HTML (hydrate) instead of rebuilding it, so nothing is repainted. If the page differs
// for this visitor (Hindi, signed in), React quietly falls back to rendering it fresh.
if (rootEl.firstElementChild) {
  preloadPage(window.location.pathname).then(() => {
    ReactDOM.hydrateRoot(rootEl, app, {
      onRecoverableError: (err, info) => {
        if (import.meta.env.DEV || import.meta.env.VITE_DEBUG_HYDRATE) console.warn('[hydrate]', err?.message, info?.componentStack);
      },
    });
  });
} else {
  ReactDOM.createRoot(rootEl).render(app);
}
