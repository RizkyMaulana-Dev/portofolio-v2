import { useEffect, type RefObject } from "react";
import { useMotionValue, useSpring, type SpringOptions } from "framer-motion";

const DEFAULT_SPRING: SpringOptions = { stiffness: 90, damping: 22, mass: 0.6 };

/**
 * Raw scroll progress of a section, measured from its own rect every frame.
 * SSR-safe and immune to ref-hydration timing issues that affect
 * framer-motion's `useScroll({ target: ref })` (which measures the document
 * if the ref is still null when its layout effect runs).
 *
 * p = 0 → section top aligns with viewport top
 * p = 1 → section bottom aligns with viewport bottom (sticky pin ends)
 *
 * Pass `stageRef` when the pinned stage is not exactly the viewport height
 * (for example `h-svh` on mobile, where `innerHeight` includes browser chrome).
 * The travel is then measured against the real stage height, so progress
 * reaches 1 exactly when the sticky stage releases.
 */
export function useSectionProgressValue(
  ref: RefObject<HTMLElement | null>,
  stageRef?: RefObject<HTMLElement | null>
) {
  const progress = useMotionValue(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stage = stageRef?.current;

    let raf: number;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = stage
        ? stage.getBoundingClientRect().height
        : window.innerHeight;
      const travel = rect.height - viewportHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
      progress.set(p);
      raf = requestAnimationFrame(update);
    };

    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [ref, stageRef, progress]);

  return progress;
}

/** Smoothed version of {@link useSectionProgressValue}. */
export function useSectionProgress(
  ref: RefObject<HTMLElement | null>,
  options: SpringOptions = DEFAULT_SPRING
) {
  const progress = useSectionProgressValue(ref);
  return useSpring(progress, options);
}
