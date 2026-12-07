// src/components/hero/NadiPulse.jsx — hero signature: the three classical pulse gaits (nadi gati)
// Vata = Sarpa (snake), Pitta = Manduka (frog), Kapha = Hamsa (swan). An illustration, not a diagnosis.
// The line is drawn on an SVG path each frame; it pauses when off-screen or the tab is hidden,
// and stays still for visitors who prefer reduced motion.
import React, { useEffect, useRef, useState } from "react";
import { motion as Motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

const W = 600;
const H = 160;
const MID = H / 2;

// y-offset for x at time t (seconds), per dosha
const GAITS = {
  V: { color: "#2F6B8A", speed: 2.2, f: (x, t) => Math.sin(x * 0.045 + t * 3) * 24 + Math.sin(x * 0.11 + t * 5) * 12 },
  P: {
    color: "#B8580E",
    speed: 1.6,
    f: (x, t) => {
      const ph = (x * 0.02 + t * 2) % (Math.PI * 2);
      return ph < 1.2 ? -Math.sin((ph / 1.2) * Math.PI) * 52 : Math.sin(ph * 1.5) * 4;
    },
  },
  K: { color: "#1E5B3A", speed: 0.8, f: (x, t) => Math.sin(x * 0.018 + t * 1.1) * 28 },
};
const KEYS = ["V", "P", "K"];

const NadiPulse = () => {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [dosha, setDosha] = useState("V");
  const pathRef = useRef(null);
  const dotRef = useRef(null);
  const glowRef = useRef(null);
  const svgRef = useRef(null);
  const doshaRef = useRef(dosha);
  useEffect(() => {
    doshaRef.current = dosha;
  }, [dosha]);

  useEffect(() => {
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const draw = (now) => {
      const g = GAITS[doshaRef.current];
      const time = reduce ? 0.6 : (now - start) / 1000;
      let d = "";
      for (let x = 0; x <= W; x += 6) d += `${x ? "L" : "M"}${x},${(MID + g.f(x, time)).toFixed(1)}`;
      pathRef.current?.setAttribute("d", d);
      pathRef.current?.setAttribute("stroke", g.color);
      glowRef.current?.setAttribute("d", d);
      glowRef.current?.setAttribute("stroke", g.color);
      const dx = reduce ? W - 40 : (time * 120 * g.speed) % W;
      dotRef.current?.setAttribute("cx", dx);
      dotRef.current?.setAttribute("cy", MID + g.f(dx, time));
      dotRef.current?.setAttribute("fill", g.color);
    };
    const loop = (now) => {
      draw(now);
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const resume = () => {
      cancelAnimationFrame(raf);
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    draw(performance.now());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      resume();
    });
    if (svgRef.current) io.observe(svgRef.current);
    document.addEventListener("visibilitychange", resume);
    // Start moving once the page has finished loading, so the animation does not compete with it.
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;
    let idleId = 0;
    const startWhenIdle = () => { idleId = idle(resume, { timeout: 3000 }); };
    if (document.readyState === "complete") startWhenIdle();
    else window.addEventListener("load", startWhenIdle, { once: true });
    return () => {
      cancelIdle(idleId);
      window.removeEventListener("load", startWhenIdle);
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [reduce]);

  // In reduced-motion mode redraw once when the dosha changes
  useEffect(() => {
    if (!reduce) return;
    const g = GAITS[dosha];
    let d = "";
    for (let x = 0; x <= W; x += 6) d += `${x ? "L" : "M"}${x},${(MID + g.f(x, 0.6)).toFixed(1)}`;
    pathRef.current?.setAttribute("d", d);
    pathRef.current?.setAttribute("stroke", g.color);
    glowRef.current?.setAttribute("d", d);
    glowRef.current?.setAttribute("stroke", g.color);
  }, [dosha, reduce]);

  const info = t(`hero2.nadi.${dosha}`, { returnObjects: true });

  return (
    <div className="bg-white border-2 border-ink rounded-2xl p-3 md:p-5 shadow-[6px_6px_0_#1C1A17]">
      <div className="flex items-baseline justify-between gap-3 mb-2 md:mb-3">
        <h2 className="font-display text-ink text-[1.15rem] md:text-2xl leading-tight">{t("hero2.nadi.title")}</h2>
        <span className="text-xs md:text-sm d2-muted shrink-0">{t("hero2.nadi.hint")}</span>
      </div>

      <div className="rounded-xl bg-gradient-to-b from-white to-[#FFF6E2] border border-ink/10 overflow-hidden">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-[120px] md:h-[170px] block" aria-hidden="true">
          {[40, 80, 120].map((y) => (
            <line key={y} x1="0" y1={y} x2={W} y2={y} stroke="#1C1A17" strokeOpacity={y === MID ? 0.12 : 0.05} strokeWidth="2" />
          ))}
          <path ref={glowRef} fill="none" strokeWidth="14" strokeOpacity="0.12" strokeLinecap="round" strokeLinejoin="round" />
          <path ref={pathRef} fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle ref={dotRef} r="9" stroke="#fff" strokeWidth="3" />
        </svg>
      </div>

      <div role="radiogroup" aria-label={t("hero2.nadi.title")} className="relative grid grid-cols-3 gap-1.5 md:gap-2 mt-3 p-1 bg-paper border-2 border-ink rounded-full">
        {KEYS.map((k) => {
          const on = dosha === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setDosha(k)}
              className={`relative z-[1] rounded-full py-2 md:py-2.5 text-[13px] md:text-base font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-haldi ${on ? "text-white" : "text-ink hover:bg-haldi-light"}`}
            >
              {on && (
                <Motion.span
                  layoutId="nadi-pill"
                  className="absolute inset-0 -z-[1] rounded-full bg-ink"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              {t(`hero2.nadi.${k}.chip`)} <span className={`font-semibold ${on ? "text-haldi" : "text-ink/60"}`}>· {t(`hero2.nadi.${k}.gait`)}</span>
            </button>
          );
        })}
      </div>

      <Motion.div
        key={dosha}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-3 min-h-[64px]"
        aria-live="polite"
      >
        <p className="font-display text-lg md:text-xl leading-tight" style={{ color: GAITS[dosha].color }}>{info.name}</p>
        <p className="text-[14.5px] md:text-base text-[#3A362F] leading-snug">{info.desc}</p>
      </Motion.div>
      <p className="text-xs d2-muted mt-1.5">{t("hero2.nadi.note")}</p>
    </div>
  );
};

export default NadiPulse;
