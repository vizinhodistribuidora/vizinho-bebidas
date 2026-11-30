import type { MouseEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, AlertCircle, Package } from "lucide-react";
import { brl } from "@/lib/format";
import { ProductImage } from "./product-image";
import { useCart } from "./cart-context";
import { pointFromEvent, useFlyToBag } from "./fly-to-bag";
import { tap } from "@/lib/motion";
import type { PublicCombo } from "@/hooks/use-public-combos";

function isComboAvailable(combo: PublicCombo): boolean {
  if (!combo.is_active) return false;
  return combo.combo_items.every((item) => {
    const product = item.product;
    if (!product) return false;
    const stock = item.temperature === "cold" ? product.stock_cold : product.stock_ambient;
    return stock >= item.quantity;
  });
}

function getUnavailableReason(combo: PublicCombo): string | null {
  if (!combo.is_active) return "Combo inativo";
  for (const item of combo.combo_items) {
    const product = item.product;
    if (!product) return "Produto não encontrado";
    const stock = item.temperature === "cold" ? product.stock_cold : product.stock_ambient;
    if (stock < item.quantity) {
      return `${product.name} sem estoque suficiente`;
    }
  }
  return null;
}

export function ComboCard({ combo, className = "" }: { combo: PublicCombo; className?: string }) {
  const { add } = useCart();
  const fly = useFlyToBag();
  const available = isComboAvailable(combo);
  const unavailableReason = getUnavailableReason(combo);
  const savings = (combo.original_price ?? 0) - combo.combo_price;

  const handleAddToCart = (event: MouseEvent<HTMLElement>) => {
    if (!available) return;
    if (add({ id: combo.id, name: combo.name, price: combo.combo_price }, 1)) fly(pointFromEvent(event));
  };

  return (
    <article
      className={`relative grid min-h-[172px] grid-cols-[minmax(0,1fr)_42%] overflow-hidden rounded-[10px] border border-border bg-card shadow-card ${!available ? "opacity-60" : ""} ${className}`}
    >
      <div className="flex min-w-0 flex-col p-4">
        {combo.show_in_hero && (
          <span className="mb-2 flex w-fit items-center gap-1 rounded-[6px] bg-primary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">
            <Sparkles className="size-3" /> Vitrine
          </span>
        )}
        {combo.show_in_perfect_combos && !combo.show_in_hero && (
          <span className="mb-2 flex w-fit items-center gap-1 rounded-[6px] bg-primary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">
            <Package className="size-3" /> Combos Perfeitos
          </span>
        )}
        <h3 className="text-base font-extrabold leading-tight text-foreground">{combo.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {combo.combo_items.map((item) => `${item.quantity}x ${item.product?.name ?? "Produto"}`).join(" + ")}
        </p>
        <div className="mt-auto pt-3">
          {savings > 0 && (
            <span className="text-[10px] font-extrabold tabular-nums text-accent-red">Economize {brl(savings)}</span>
          )}
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="text-lg font-extrabold tabular-nums text-foreground">{brl(combo.combo_price)}</span>
            <motion.button
              type="button"
              {...tap}
              onClick={handleAddToCart}
              disabled={!available}
              className={`flex min-h-11 items-center gap-2 border-2 px-3 py-2 text-xs font-extrabold uppercase tracking-wide transition-[translate,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f2126] ${
                !available
                  ? "cursor-not-allowed border-border bg-muted text-muted-foreground"
                  : "border-[#1f2126] bg-[#f2b63d] text-[#1f2126] shadow-[3px_3px_0_#ff0000] hover:-translate-y-0.5"
              }`}
            >
              {available ? "Adicionar" : "Indisponível"}
              {available && <ArrowRight className="size-3.5" />}
            </motion.button>
          </div>
          {!available && unavailableReason && (
            <p className="mt-1 flex items-center gap-1 text-[10px] text-accent-red">
              <AlertCircle className="size-3" /> {unavailableReason}
            </p>
          )}
        </div>
      </div>
      <div className="relative min-h-full overflow-hidden bg-background">
        <ProductImage
          src={combo.image_url}
          alt={combo.name}
          className="absolute inset-0 size-full"
          imgClassName="absolute inset-0 size-full object-cover"
          rounded="rounded-none"
        />
        <span className="absolute bottom-3 right-3 rounded-[6px] bg-primary px-2 py-1 text-[10px] font-extrabold text-primary-foreground">COMBO</span>
      </div>
    </article>
  );
}
