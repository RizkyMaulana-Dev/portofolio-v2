"use client";

import { useEffect } from "react";
import Lenis from "lenis";

interface SmoothScrollProps {
  children: React.ReactNode;
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      syncTouch: false,
      touchMultiplier: 2,
    });

    // Expose the instance so section-level controls (e.g. the work gallery
    // scroll snap) can request programmatic scrolls through Lenis.
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;

    // The homepage intro owns the scroll until it finishes: keep Lenis parked
    // at the top, then hand control back on `intro:done` (respecting a hash).
    const introState = document.documentElement.dataset.intro;
    const introActive = introState === "show" || introState === "running";

    if (introActive) {
      lenis.stop();
      // scrollTo is a no-op while Lenis is stopped unless forced.
      lenis.scrollTo(0, { immediate: true, force: true });
    }

    const onIntroDone = (event: Event) => {
      const hash = (event as CustomEvent<{ hash?: string }>).detail?.hash;
      let target: Element | null = null;

      if (hash && hash.length > 1) {
        try {
          target = document.querySelector(hash);
        } catch {
          target = null;
        }
      }

      lenis.start();
      lenis.scrollTo(target ?? 0, { immediate: true, force: true });
    };

    window.addEventListener("intro:done", onIntroDone);

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      window.removeEventListener("intro:done", onIntroDone);
      if ((window as unknown as { __lenis?: Lenis }).__lenis === lenis) {
        delete (window as unknown as { __lenis?: Lenis }).__lenis;
      }
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}