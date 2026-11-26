import { LazyMotion, domAnimation, m, type Variants } from "framer-motion";
import type { ReactNode } from "react";

/**
 * LazyMotion + domAnimation loads ~18kb instead of framer-motion's full ~34kb.
 * Use `m.*` rather than `motion.*` everywhere so the lighter bundle applies.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

/** Parent that staggers its children in. Pair with `childVariants`. */
export const listVariants: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.04, delayChildren: 0.02 } },
};

export const childVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
};

/**
 * Kept as a plain wrapper. Section-by-section scroll reveals read as motion
 * for its own sake and make content invisible until scrolled to, so the page
 * is static and only the hero carries a single entrance.
 */
export function Reveal({ children, className }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>;
}

export { AnimatePresence } from "framer-motion";
export { m };
