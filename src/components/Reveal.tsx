"use client";
import { motion, useReducedMotion } from "motion/react";

/** Fades/rises into view once. `from` lets items open out of a point (e.g. a fan). */
export default function Reveal({
  children, delay = 0, className, from,
}: { children: React.ReactNode; delay?: number; className?: string; from?: { x?: number; y?: number; rotate?: number; scale?: number } }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28, ...from }}
      whileInView={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
