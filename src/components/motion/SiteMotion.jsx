// src/components/motion/SiteMotion.jsx — site-wide, low-cost motion layer (theme D2).
//
//  • Scroll reveal: every <section> inside <main> fades/rises in once when it scrolls into view;
//    items of lists and grids inside it follow one after another (stagger).
//    Opt out with data-no-reveal on a section (the home hero has its own load sequence).
//  • Scroll progress: a thin turmeric line at the very top of the page.
//
// Content is never hidden without JavaScript or for visitors who prefer reduced motion:
// the hidden start state only applies under html.rv-on, which is set here and only when
// IntersectionObserver exists and reduced motion is off. Sections already on screen
// reveal immediately.
import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion as Motion, useScroll, useSpring, useReducedMotion } from "framer-motion";
import { skipIntro, markNavigated } from "../../lib/prerendered";

let firstPath = null;

const ITEM_SEL = ":scope ul > li, :scope ol > li, :scope .grid > *, :scope dl > div";

function useScrollReveal() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (firstPath === null) firstPath = pathname;
    else if (pathname !== firstPath) markNavigated();
    const main = document.querySelector("main");
    // A prerendered first page is already on screen: do not hide and re-reveal it.
    if (!main || reduce || skipIntro() || typeof IntersectionObserver === "undefined") {
      document.documentElement.classList.remove("rv-on");
      return undefined;
    }
    document.documentElement.classList.add("rv-on");

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("rv-in");
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );

    const prepare = (section) => {
      if (section.dataset.rv || section.hasAttribute("data-no-reveal")) return;
      section.dataset.rv = "1";
      section.classList.add("rv");
      section.querySelectorAll(ITEM_SEL).forEach((el, i) => {
        if (el.closest("[data-no-reveal]") !== section.closest("[data-no-reveal]")) return;
        el.classList.add("rv-item");
        el.style.setProperty("--rv-i", String(Math.min(i % 12, 11)));
      });
      io.observe(section);
    };

    const scan = () => main.querySelectorAll("section").forEach(prepare);
    scan();
    // Pages are lazy-loaded and lists arrive from the database: pick up new sections as they appear.
    const mo = new MutationObserver(() => scan());
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname, reduce]);
}

/** Thin progress line at the top of the viewport. */
const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  const reduce = useReducedMotion();
  return (
    <Motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] bg-haldi origin-left z-[70] pointer-events-none"
      style={{ scaleX: reduce ? scrollYProgress : scaleX }}
    />
  );
};

/** Mount once inside the router: runs the scroll reveal for every page. */
const SiteMotion = () => {
  useScrollReveal();
  return <ScrollProgress />;
};

export default SiteMotion;
