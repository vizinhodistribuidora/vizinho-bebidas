import { useCallback, useEffect, useRef, useState } from "react";

export function useSpringNavigation() {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const frameRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigateToSection = useCallback((sectionId: string, offset = 88) => {
    const target = document.getElementById(sectionId);
    if (!target) return;

    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);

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

    const duration = Math.min(1050, Math.max(650, Math.abs(distance) * 0.55));
    let startTime: number | null = null;

    const step = (currentTime: number) => {
      if (startTime === null) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 5);

      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(step);
    timeoutRef.current = setTimeout(() => {
      setActiveSection(sectionId);
      setPulseKey((previous) => previous + 1);
      timeoutRef.current = null;
    }, duration * 0.65);
  }, []);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
  }, []);

  return { activeSection, pulseKey, navigateToSection };
}
