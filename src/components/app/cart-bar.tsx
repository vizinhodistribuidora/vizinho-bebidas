import { ShoppingBag, ChevronRight } from "lucide-react";
import { useCart } from "./cart-context";
import { brl } from "@/lib/format";

export function CartBar() {
  const { count, total, setOpen } = useCart();
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-4">
      <button onClick={() => setOpen(true)} className="mx-auto flex w-full max-w-md items-center gap-3 rounded-[10px] border border-border bg-card/95 px-4 py-3 shadow-float backdrop-blur-xl">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
          <ShoppingBag className="size-5" />
          <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-[6px] bg-accent-red text-[10px] font-bold text-accent-red-foreground">{count}</span>
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-xs text-muted-foreground">Ver minha sacola</span>
          <span className="block text-base font-bold text-foreground">{brl(total)}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-foreground" />
      </button>
    </div>
  );
}
