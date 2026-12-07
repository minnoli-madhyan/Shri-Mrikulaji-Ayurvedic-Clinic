// src/components/motion/CountUp.jsx — counts a figure like "50+", "5,00,000+" or "7 days" up
// from zero when it scrolls into view. Keeps the text around the number and Indian digit grouping.
// Screen readers and reduced-motion visitors get the final value straight away.
import React, { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion, animate } from "framer-motion";
import { skipIntro } from "../../lib/prerendered";

const parse = (text) => {
  const m = String(text).match(/^(\D*)([\d,]+)(.*)$/);
  if (!m) return null;
  return { prefix: m[1], value: Number(m[2].replace(/,/g, "")), suffix: m[3], grouped: m[2].includes(",") };
};
const fmt = (n, grouped) => (grouped ? Math.round(n).toLocaleString("en-IN") : String(Math.round(n)));

const CountUp = ({ value, duration = 1.4, className }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion() || skipIntro();
  const p = parse(value);
  const [shown, setShown] = useState(() => (p && !reduce ? fmt(0, p.grouped) : null));

  useEffect(() => {
    if (!p || reduce || !inView) return undefined;
    const controls = animate(0, p.value, {
      duration,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => setShown(fmt(v, p.grouped)),
    });
    return () => controls.stop();
  }, [inView, reduce, p?.value, p?.grouped, duration]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{String(value)}</span>
      <span aria-hidden="true">
        {p.prefix}
        {reduce || shown === null ? fmt(p.value, p.grouped) : shown}
        {p.suffix}
      </span>
    </span>
  );
};

export default CountUp;
