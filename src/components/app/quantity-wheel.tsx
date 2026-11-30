import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SPRING } from "@/lib/motion";

const ITEM_HEIGHT = 36;
const STEP_PX = 22;
const DEPTH = [
  { scale: 1, opacity: 1 },
  { scale: 0.6, opacity: 0.5 },
  { scale: 0.42, opacity: 0.22 },
];

/** Marcos de celebração: 6 e 18 = PACK, 12 e 24 = FARDO. */
export function milestoneOf(quantity: number): "PACK" | "FARDO" | null {
  if (![6, 12, 18, 24].includes(quantity)) return null;
  return quantity % 12 === 0 ? "FARDO" : "PACK";
}

type Props = {
  qty: number;
  max: number;
  onSelect: (value: number) => void;
  onStep: (delta: number) => void;
  className?: string;
};

export function QuantityWheel({ qty, max, onSelect, onStep, className = "" }: Props) {
  const reduce = useReducedMotion();
  const [dragOffset, setDragOffset] = useState(0);
  const drag = useRef({ y: 0, remainder: 0, scroll: 0 });
  const wasDragged = useRef(false);
  const limit = Math.max(max, 1);
  const tag = milestoneOf(qty);
  const visible = Array.from({ length: 5 }, (_, index) => qty + index - 2).filter((value) => value >= 1 && value <= limit);

  return (
    <div
      role="spinbutton"
      aria-label="Quantidade"
      aria-valuemin={1}
      aria-valuemax={limit}
      aria-valuenow={qty}
      tabIndex={0}
      onWheel={(event) => {
        event.preventDefault();
        drag.current.scroll += event.deltaY;
        if (Math.abs(drag.current.scroll) >= 24) {
          onStep(drag.current.scroll > 0 ? 1 : -1);
          drag.current.scroll = 0;
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowRight") { event.preventDefault(); onStep(1); }
        if (event.key === "ArrowDown" || event.key === "ArrowLeft") { event.preventDefault(); onStep(-1); }
      }}
      onPointerDown={(event) => {
        drag.current = { y: event.clientY, remainder: 0, scroll: 0 };
        wasDragged.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const delta = drag.current.y - event.clientY;
        drag.current.y = event.clientY;
        drag.current.remainder += delta;
        if (Math.abs(drag.current.remainder) > 5) wasDragged.current = true;
        const steps = Math.trunc(drag.current.remainder / STEP_PX);
        if (steps) {
          drag.current.remainder -= steps * STEP_PX;
          onStep(steps);
        }
        setDragOffset(drag.current.remainder);
      }}
      onPointerUp={(event) => {
        setDragOffset(0);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => setDragOffset(0)}
      className={`relative min-w-0 touch-none select-none overflow-hidden rounded-[10px] border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-2 top-1/2 z-0 h-[52px] -translate-y-1/2 rounded-[10px] border transition-colors duration-150 ${
          tag ? "border-[#1f2126] bg-[#1f2126]" : "border-border bg-card shadow-card"
        }`}
      />

      {visible.map((value) => {
        const offset = value - qty;
        const depth = DEPTH[Math.min(Math.abs(offset), 2)];
        const selected = offset === 0;
        return (
          <motion.button
            key={value}
            type="button"
            tabIndex={-1}
            initial={false}
            animate={{ y: offset * ITEM_HEIGHT - dragOffset, scale: depth.scale, opacity: depth.opacity }}
            transition={reduce ? { duration: 0 } : SPRING}
            onClick={(event) => {
              event.stopPropagation();
              if (wasDragged.current) { wasDragged.current = false; return; }
              onSelect(value);
            }}
            aria-label={`Selecionar ${value} ${value === 1 ? "unidade" : "unidades"}`}
            className={`absolute inset-x-0 top-1/2 z-10 -mt-[18px] flex h-9 items-center justify-center text-3xl leading-none tabular-nums transition-colors duration-150 ${
              selected ? (tag ? "font-black text-[#f2b63d]" : "font-black text-[#1f2126]") : "font-bold text-muted-foreground"
            }`}
          >
            {value}
          </motion.button>
        );
      })}

      <AnimatePresence>
        {tag && (
          <motion.span
            key={qty}
            aria-hidden="true"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, transition: { duration: 0.1 } }}
            transition={SPRING}
            className="pointer-events-none absolute left-1.5 top-1/2 z-30 -mt-[7px] rounded-[4px] bg-[#f2b63d] px-1 py-[3px] text-[8px] font-black leading-none text-[#1f2126]"
          >
            {tag}
          </motion.span>
        )}
      </AnimatePresence>

      <span className={`pointer-events-none absolute right-2 top-1/2 z-30 -translate-y-1/2 text-[9px] font-bold uppercase tracking-wider ${tag ? "text-white/70" : "text-muted-foreground"}`}>un</span>
    </div>
  );
}
