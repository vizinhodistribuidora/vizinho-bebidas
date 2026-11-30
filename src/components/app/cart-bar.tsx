import { useEffect, useRef } from "react";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { ShoppingBag, ChevronRight } from "lucide-react";
import { useCart } from "./cart-context";
import { AnimatedPrice } from "./animated-price";
import { tap } from "@/lib/motion";

const BUMP_DELAY_MS = 560;

export function CartBar() {
  const { count, total, ready, setOpen } = useCart();
  const bump = useAnimationControls();
  const reduce = useReducedMotion();
  const previous = useRef<number | null>(null);

  // "Salto de recepção": ocorre quando a bolinha pousa, só em adições reais (não ao restaurar a sacola).
  useEffect(() => {
    if (!ready) return;
    const increased = previous.current !== null && count > previous.current;
    previous.current = count;
    if (!increased || reduce) return;
    const id = window.setTimeout(() => void bump.start({ scale: [1, 1.05, 1], transition: { duration: 0.32, ease: "easeOut" } }), BUMP_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [count, ready, reduce, bump]);

  const filled = count > 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4">
      <motion.div animate={bump} className="pointer-events-auto flex w-full justify-center">
        <motion.button
          layout
          type="button"
          onClick={() => setOpen(true)}
          aria-label={filled ? `Ver minha sacola, ${count} ${count === 1 ? "item" : "itens"}` : "Abrir sacola"}
          {...tap}
          style={{ borderRadius: 9999 }}
          className={`flex items-center gap-3 bg-[#1f2126] text-white shadow-float ${filled ? "w-full max-w-md py-2.5 pl-2.5 pr-4" : "py-2.5 pl-2.5 pr-4"}`}
        >
          <motion.span layout="position" data-cart-pill className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f2b63d] text-[#1f2126]">
            <ShoppingBag className="size-5" />
            {filled && (
              <motion.span
                key={count}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full border-2 border-[#1f2126] bg-[#ff0000] px-1 text-[10px] font-extrabold tabular-nums text-white"
              >
                {count}
              </motion.span>
            )}
          </motion.span>
          {filled ? (
            <>
              <motion.span layout="position" className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-semibold text-white/70">Ver minha sacola</span>
                <AnimatedPrice value={total} className="block text-base text-[#f2b63d]" />
              </motion.span>
              <ChevronRight className="size-5 shrink-0 text-white" />
            </>
          ) : (
            <motion.span layout="position" className="text-sm font-bold">Sacola</motion.span>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
