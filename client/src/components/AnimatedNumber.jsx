import { useEffect, useState } from "react";

export default function AnimatedNumber({ value = 0, duration = 900 }) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (numericTarget === 0) {
      setDisplay(0);
      return undefined;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setDisplay(numericTarget);
      return undefined;
    }

    let rafId = 0;
    const start = performance.now();

    function frame(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numericTarget * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, duration]);

  return <>{display.toLocaleString()}</>;
}
