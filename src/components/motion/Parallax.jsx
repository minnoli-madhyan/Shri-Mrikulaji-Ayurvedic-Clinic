// src/components/motion/Parallax.jsx — moves its child a little slower than the page while it
// scrolls past (depth effect). Off for reduced-motion visitors. Wrap an <img> in an element that
// clips (overflow-hidden) and give the image a small scale so the edges never show.
import React, { useRef } from "react";
import { motion as Motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

const Parallax = ({ children, strength = 40, className = "" }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength]);
  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <Motion.div style={reduce ? undefined : { y, scale: 1.12 }} className="w-full h-full">
        {children}
      </Motion.div>
    </div>
  );
};

export default Parallax;
