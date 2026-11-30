import type { PointerEvent, ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ProductImage } from "./product-image";

const RETURN_SPRING = { stiffness: 420, damping: 28 };
const MAX_ROTATE_Y = 16;
const MAX_ROTATE_X = 11;

/** Cristais discretos (posição em % do palco). Só `transform` e `opacity` são animados. */
const CRYSTALS = [
  { x: 12, y: 12, size: 8 },
  { x: 85, y: 18, size: 6 },
  { x: 7, y: 50, size: 5 },
  { x: 91, y: 56, size: 7 },
  { x: 20, y: 90, size: 6 },
  { x: 79, y: 88, size: 5 },
];

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

type Props = { src: string | null; alt: string; cold: boolean; children?: ReactNode };

/** Palco do produto: inclinação 3D ao arrastar (retorno em mola), sombra elíptica e reação ao "Gelado". */
export function ProductStage({ src, alt, cold, children }: Props) {
  const reduce = useReducedMotion();
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const rotateX = useSpring(targetX, RETURN_SPRING);
  const rotateY = useSpring(targetY, RETURN_SPRING);
  const shadowX = useTransform(rotateY, (value) => -value * 0.8);
  const shadowScale = useTransform(rotateY, (value) => 1 - Math.abs(value) / 70);

  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    targetY.set(clamp(((event.clientX - rect.left) / rect.width) * 2 - 1) * MAX_ROTATE_Y);
    targetX.set(-clamp(((event.clientY - rect.top) / rect.height) * 2 - 1) * MAX_ROTATE_X);
  };
  const release = () => {
    targetX.set(0);
    targetY.set(0);
  };

  return (
    <div
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); tilt(event); }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) tilt(event); }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onDragStart={(event) => event.preventDefault()}
      className={`relative h-[240px] min-w-0 cursor-grab touch-none select-none overflow-hidden rounded-[10px] border bg-[#F6F5F2] transition-colors duration-200 active:cursor-grabbing ${cold ? "border-[#38BDF8]/40" : "border-border"}`}
    >
      <div style={{ perspective: 800 }} className="absolute inset-0">
        <motion.div
          style={{ rotateX, rotateY }}
          className="absolute inset-x-5 bottom-11 top-5 overflow-hidden rounded-[8px] border border-border bg-card shadow-card"
        >
          <ProductImage src={src} alt={alt} className="size-full" imgClassName="size-full object-cover" rounded="rounded-none" />
        </motion.div>
      </div>

      <motion.div
        aria-hidden="true"
        style={{ x: shadowX, scaleX: shadowScale }}
        className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto h-3 w-[62%] rounded-[50%] bg-[#1f2126]/25 blur-[5px]"
      />

      <AnimatePresence>
        {cold && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {CRYSTALS.map((crystal, index) => (
              <motion.span
                key={index}
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: 1,
                  opacity: 0.8,
                  y: reduce ? 0 : [0, -4, 0],
                  transition: {
                    scale: { type: "spring", stiffness: 420, damping: 28, delay: index * 0.04 },
                    opacity: { duration: 0.2, delay: index * 0.04 },
                    y: { duration: 2.4 + index * 0.35, repeat: Infinity, ease: "easeInOut", delay: index * 0.2 },
                  },
                }}
                exit={{ scale: 0, opacity: 0, transition: { duration: 0.12 } }}
                style={{ left: `${crystal.x}%`, top: `${crystal.y}%`, width: crystal.size, height: crystal.size, rotate: 45 }}
                className="absolute rounded-[1px] border border-white bg-[#38BDF8]"
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {children}
    </div>
  );
}
