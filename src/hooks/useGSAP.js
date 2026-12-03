import { useEffect, useRef } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Safe GSAP hook — scoped cleanup using gsap.context().
 *
 * GSAP is loaded from a CDN with `defer`, so it may not exist yet on the first
 * render. Many animated elements start at opacity 0; if GSAP never ran they
 * would stay invisible. So we wait for the page `load` event before giving up,
 * and when the visitor asked for reduced motion every animation jumps straight
 * to its end state.
 */
export const useGSAP = (callback, deps = []) => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    let ctx;
    let cancelled = false;

    const run = () => {
      const gsap = window.gsap;
      if (cancelled || !gsap) return;
      const ST = window.ScrollTrigger;
      if (ST) gsap.registerPlugin(ST);

      ctx = gsap.context(() => {
        savedCallback.current(gsap, ST);
      });

      if (prefersReducedMotion()) {
        ctx.getTweens().forEach(tween => {
          tween.scrollTrigger?.kill();
          tween.progress(1);
        });
      }
    };

    if (window.gsap) run();
    else window.addEventListener('load', run, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener('load', run);
      ctx?.revert();
    };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

export default useGSAP;
