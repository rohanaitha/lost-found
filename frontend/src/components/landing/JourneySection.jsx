import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { JOURNEY_STAGES } from "./constants";
import usePrefersReducedMotion from "./useReducedMotion";

export default function JourneySection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, margin: "-100px" });
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return undefined;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % JOURNEY_STAGES.length);
    }, 1900);
    return () => clearInterval(id);
  }, [inView, reduced]);

  const stage = JOURNEY_STAGES[index];

  return (
    <section
      ref={ref}
      className="relative flex min-h-[46vh] w-full flex-col items-center justify-center overflow-hidden px-6 py-16"
    >
      <div
        className="pointer-events-none absolute inset-0 -z-10 transition-colors duration-[1200ms]"
        style={{
          background: `radial-gradient(50% 65% at 50% 50%, ${stage.glow}, transparent 70%)`,
        }}
      />

      <AnimatePresence mode="wait">
        <motion.h2
          key={stage.key}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className={`text-6xl font-bold tracking-tight sm:text-8xl ${stage.text}`}
        >
          {stage.key}
        </motion.h2>
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.p
          key={`${stage.key}-line`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="mt-6 text-gray-500"
        >
          {stage.line}
        </motion.p>
      </AnimatePresence>

      <div className="mt-10 flex items-center gap-2">
        {JOURNEY_STAGES.map((s, i) => (
          <span
            key={s.key}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === index ? `w-6 ${s.dot}` : "w-1.5 bg-white/15"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
