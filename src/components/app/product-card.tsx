import { useState, type MouseEvent } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Heart, Plus, AlertCircle, Snowflake, Recycle } from "lucide-react";
import { useFavorites } from "@/components/app/favorites-context";
import { brl } from "@/lib/format";
import { SPRING, tap } from "@/lib/motion";
import { getTemperatureBadge, getPriceDisplay, hasReturnableBadge, isSoldOut } from "@/lib/product-utils";
import type { Product } from "@/lib/database.types";
import { ProductImage } from "@/components/app/product-image";
import { useCart } from "@/components/app/cart-context";
import { pointFromEvent, useFlyToBag } from "@/components/app/fly-to-bag";

export function Tag({ tag }: { tag: string }) {
  const Icon = tag === "Gelada" ? Snowflake : Recycle;
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
      <Icon className="size-3" /> {tag}
    </span>
  );
}

export function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const { productIds, ready, toggle } = useFavorites();
  const favorite = productIds.includes(product.id);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const badge = getTemperatureBadge(product);
  const priceDisplay = getPriceDisplay(product);
  const soldOut = isSoldOut(product);
  const showReturnable = hasReturnableBadge(product);
  const { add } = useCart();
  const fly = useFlyToBag();
  // Sem escolhas pendentes (temperatura/casco/sabor), o "+" adiciona direto; caso contrário abre o modal.
  const needsChoices = product.temperature_mode === "dual" || product.is_returnable || product.flavor_mode === "multiple";

  const handleQuickAdd = (event: MouseEvent<HTMLElement>) => {
    if (soldOut) return;
    if (needsChoices) { onOpen(); return; }
    const added = add({
      id: product.id,
      name: product.name,
      price: priceDisplay.price,
      temperature: product.temperature_mode === "always_cold" ? "cold" : "none",
      is_returnable: false,
      has_bottle: true,
    }, 1);
    if (added) fly(pointFromEvent(event));
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={SPRING}
      className={`group relative grid w-full grid-cols-[minmax(0,1fr)_104px] gap-3 rounded-[10px] border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-primary/60 ${
        soldOut ? "opacity-60" : ""
      }`}
    >
      <motion.button
        type="button"
        onClick={onOpen}
        disabled={soldOut}
        {...tap}
        className="flex min-w-0 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="mb-1.5 flex flex-wrap gap-1">
          {badge.showBadge && (
            <span
              className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[10px] font-semibold ${
                badge.variant === "destructive"
                  ? "bg-accent-red text-accent-red-foreground"
                  : "border border-border bg-background text-muted-foreground"
              }`}
            >
              {badge.variant === "destructive" && <AlertCircle className="size-3" />}
              {badge.label}
            </span>
          )}
          {showReturnable && (
            <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              <Recycle className="size-3" /> Retornável
            </span>
          )}
          {priceDisplay.showPromo && (
            <span className="inline-flex items-center rounded-[6px] bg-accent-red px-2 py-0.5 text-[10px] font-bold text-accent-red-foreground">
              Promo
            </span>
          )}
          {(product.card_surcharge ?? 0) > 0 && <span className="inline-flex items-center rounded-[6px] border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-foreground">+{brl(product.card_surcharge)} no cartão</span>}
        </div>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">{product.name}</h3>
        {product.volume_label && (
          <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{product.volume_label}</p>
        )}
        {product.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-3">
          <span className="text-base font-extrabold tabular-nums text-foreground">{brl(priceDisplay.price)}</span>
          {priceDisplay.oldPrice && <span className="text-xs font-extrabold tabular-nums text-muted-foreground line-through">{brl(priceDisplay.oldPrice)}</span>}
        </div>
      </motion.button>
      <div className="relative min-h-[124px] overflow-hidden rounded-[8px] bg-background">
        <motion.button
          type="button"
          onClick={onOpen}
          aria-label={`Ver ${product.name}`}
          disabled={soldOut}
          {...tap}
          className="size-full min-h-[124px]"
        >
          <ProductImage src={product.image_url} alt={product.name} className="size-full" imgClassName="size-full" />
        </motion.button>
        <motion.button
          type="button"
          aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          aria-pressed={favorite}
          disabled={!ready || savingFavorite}
          onClick={(e) => { e.stopPropagation(); setSavingFavorite(true); void toggle(product.id).catch((error: Error) => toast.error(error.message || "Não foi possível atualizar os curtidos.")).finally(() => setSavingFavorite(false)); }}
          {...tap}
          className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-[8px] border border-border bg-card text-foreground shadow-card disabled:opacity-60"
        >
          <Heart className={`size-4 ${favorite ? "fill-accent-red text-accent-red" : ""}`} />
        </motion.button>
        <motion.button
          type="button"
          aria-label={soldOut ? "Esgotado" : `Adicionar ${product.name}`}
          onClick={handleQuickAdd}
          disabled={soldOut}
          {...tap}
          className={`absolute bottom-1.5 right-1.5 flex size-9 items-center justify-center rounded-[8px] text-primary-foreground shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark ${
            soldOut ? "bg-muted cursor-not-allowed" : "bg-primary"
          }`}
        >
          <Plus className="size-5" />
        </motion.button>
      </div>
    </motion.article>
  );
}
