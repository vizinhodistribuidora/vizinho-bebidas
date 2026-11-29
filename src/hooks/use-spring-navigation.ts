import { useCallback, useEffect, useRef, useState } from "react";

export function useSpringNavigation() {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const frameRef = useRef<number | null>(null);

  const navigateToSection = useCallback((sectionId: string, offset = 88) => {
    const target = document.getElementById(sectionId);
    if (!target) return;

    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);

    const startY = window.scrollY;
    const targetY = target.getBoundingClientRect().top + startY - offset;
    const distance = targetY - startY;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      window.scrollTo(0, targetY);
      setActiveSection(sectionId);
      setPulseKey((previous) => previous + 1);
      return;
    }

    const duration = Math.min(2400, Math.max(1500, Math.abs(distance) * 0.85));
    let startTime: number | null = null;

    const step = (currentTime: number) => {
      if (startTime === null) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = null;
        setActiveSection(sectionId);
        setPulseKey((previous) => previous + 1);
      }
    };

    frameRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  return { activeSection, pulseKey, navigateToSection };
}
