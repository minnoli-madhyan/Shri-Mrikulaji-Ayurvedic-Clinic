// src/lib/prerendered.js — was this page load served as a prerendered snapshot?
// scripts/prerender.mjs saves each public page's finished HTML into dist/<route>/index.html,
// so the visitor sees content before JavaScript runs. React then renders the same page over it.
// Entry animations (hero intro, count-ups, scroll reveal of sections already on screen) would make
// that visible content vanish and come back, so they are skipped for the first page only.
// Evaluated when this module loads, i.e. before React's first render replaces the snapshot.
let live = typeof document !== 'undefined' && !!document.getElementById('root')?.firstElementChild;

/** True until the visitor navigates to another page. */
export const skipIntro = () => live;

/** Called on the first route change: later pages animate as usual. */
export const markNavigated = () => {
  live = false;
};
