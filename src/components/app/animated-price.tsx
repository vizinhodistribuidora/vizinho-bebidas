import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { brl } from "@/lib/format";

/** Valor em R$ com efeito de contagem rápida (odômetro). Dígitos tabulares: nunca tremem. */
export function AnimatedPrice({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const motionValue = useMotionValue(value);
  const text = useTransform(motionValue, (latest) => brl(latest));

  useEffect(() => {
    if (reduce) {
      motionValue.set(value);
      return;
    }
    const controls = animate(motionValue, value, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [value, reduce, motionValue]);

  return <motion.span className={`font-extrabold tabular-nums ${className}`}>{text}</motion.span>;
}
