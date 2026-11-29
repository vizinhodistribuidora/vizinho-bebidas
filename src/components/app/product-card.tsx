import { useState, type CSSProperties } from "react";
import { Heart, Plus, AlertCircle, Snowflake, Recycle } from "lucide-react";
import { brl } from "@/lib/format";
import { getTemperatureBadge, getPriceDisplay, hasReturnableBadge, isSoldOut } from "@/lib/product-utils";
import type { Product } from "@/lib/database.types";
import { ProductImage } from "@/components/app/product-image";

export function Tag({ tag }: { tag: string }) {
  const Icon = tag === "Gelada" ? Snowflake : Recycle;
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
      <Icon className="size-3" /> {tag}
    </span>
  );
}

export function ProductCard({ product, onOpen, animationIndex }: { product: Product; onOpen: () => void; animationIndex?: number }) {
  const [favorite, setFavorite] = useState(false);
  const badge = getTemperatureBadge(product);
  const priceDisplay = getPriceDisplay(product);
  const soldOut = isSoldOut(product);
  const showReturnable = hasReturnableBadge(product);

  return (
    <article
      style={animationIndex === undefined ? undefined : { "--spring-stagger": `${animationIndex * 65}ms` } as CSSProperties & { "--spring-stagger": string }}
      className={`group relative grid w-full grid-cols-[minmax(0,1fr)_104px] gap-3 rounded-[10px] border border-border bg-card p-3 text-left shadow-card transition hover:border-primary/60 hover:shadow-float ${
        animationIndex !== undefined ? "spring-tactile animate-spring-card" : ""
      } ${soldOut ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        disabled={soldOut}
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
        </div>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">{product.name}</h3>
        {product.volume_label && (
          <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{product.volume_label}</p>
        )}
        {product.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-3">
          <span className="text-base font-extrabold text-foreground">{brl(priceDisplay.price)}</span>
          {priceDisplay.oldPrice && <span className="text-xs text-muted-foreground line-through">{brl(priceDisplay.oldPrice)}</span>}
        </div>
      </button>
      <div className="relative min-h-[124px] overflow-hidden rounded-[8px] bg-background">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Ver ${product.name}`}
          disabled={soldOut}
          className="size-full min-h-[124px]"
        >
          <ProductImage src={product.image_url} alt={product.name} className="size-full" imgClassName="size-full" />
        </button>
        <button
          type="button"
          aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          aria-pressed={favorite}
          onClick={(e) => { e.stopPropagation(); setFavorite((value) => !value); }}
          className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-[8px] border border-border/80 bg-card/95 text-foreground shadow-card backdrop-blur-sm"
        >
          <Heart className={`size-4 ${favorite ? "fill-accent-red text-accent-red" : ""}`} />
        </button>
        <button
          type="button"
          aria-label={soldOut ? "Esgotado" : `Adicionar ${product.name}`}
          onClick={onOpen}
          disabled={soldOut}
          className={`absolute bottom-1.5 right-1.5 flex size-9 items-center justify-center rounded-[8px] text-primary-foreground shadow-card transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark ${
            soldOut ? "bg-muted cursor-not-allowed" : "bg-primary"
          }`}
        >
          <Plus className="size-5" />
        </button>
      </div>
    </article>
  );
}