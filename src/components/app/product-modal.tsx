import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Snowflake, ThermometerSun, X, ChevronLeft, Heart, Recycle, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { brl } from "@/lib/format";
import { getAvailableStock, getPriceDisplay, isSoldOut } from "@/lib/product-utils";
import type { Product } from "@/lib/database.types";
import { useCart } from "./cart-context";
import { ProductImage } from "./product-image";

type Temperature = "cold" | "ambient" | "none";

export function ProductModal({
  product,
  onClose,
  onSelect,
}: {
  product: Product | null;
  onClose: () => void;
  onSelect: (p: Product) => void;
}) {
  const [qty, setQty] = useState(1);
  const [temp, setTemp] = useState<Temperature>("cold");
  const [hasBottle, setHasBottle] = useState(true);
  const [favorite, setFavorite] = useState(false);
  const { add } = useCart();

  const priceDisplay = product ? getPriceDisplay(product) : null;
  const soldOut = product ? isSoldOut(product) : false;

  // Determine max quantity based on temperature mode and selected temperature
  const maxQty = useMemo(() => {
    if (!product) return 1;
    if (product.temperature_mode === "dual") {
      return temp === "cold" ? product.stock_cold : product.stock_ambient;
    }
    if (product.temperature_mode === "always_cold") {
      return product.stock_cold;
    }
    return product.stock_ambient;
  }, [product, temp]);

  // Determine if the selected temperature is available
  const isTempAvailable = useMemo(() => {
    if (!product) return false;
    if (product.temperature_mode === "dual") {
      return temp === "cold" ? product.stock_cold > 0 : product.stock_ambient > 0;
    }
    if (product.temperature_mode === "always_cold") {
      return product.stock_cold > 0;
    }
    return product.stock_ambient > 0;
  }, [product, temp]);

  // Calculate subtotal including bottle deposit
  const subtotal = useMemo(() => {
    if (!product || !priceDisplay) return 0;
    const basePrice = priceDisplay.price;
    const deposit = product.is_returnable && !hasBottle ? (product.bottle_deposit_price ?? 0) : 0;
    return (basePrice + deposit) * qty;
  }, [product, priceDisplay, hasBottle, qty]);

  // Reset state when product changes
  useEffect(() => {
    if (!product) {
      setQty(1);
      setTemp("cold");
      setHasBottle(true);
      setFavorite(false);
      return;
    }

    // Set initial temperature based on mode
    if (product.temperature_mode === "dual") {
      // Default to cold if available, otherwise ambient
      setTemp(product.stock_cold > 0 ? "cold" : "ambient");
    } else if (product.temperature_mode === "always_cold") {
      setTemp("cold");
    } else {
      setTemp("none");
    }

    setQty(1);
    setHasBottle(true);
    setFavorite(false);
  }, [product]);

  // Clamp quantity when max changes
  useEffect(() => {
    if (qty > maxQty && maxQty > 0) {
      setQty(maxQty);
    }
  }, [maxQty, qty]);

  const handleAddToCart = () => {
    if (!product || soldOut || !isTempAvailable) return;
    const deposit = product.is_returnable && !hasBottle ? (product.bottle_deposit_price ?? 0) : 0;
    const unitPrice = (priceDisplay?.price ?? 0) + deposit;
    add(
      {
        id: product.id,
        name: product.name,
        price: unitPrice,
        temperature: temp,
        is_returnable: product.is_returnable,
        has_bottle: hasBottle,
      },
      qty
    );
    onClose();
  };

  if (!product) return null;

  const showTempSelector = product.temperature_mode === "dual";
  const showColdBadge = product.temperature_mode === "always_cold";
  const showReturnable = product.is_returnable;

  return (
    <Dialog open={!!product} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[94dvh] w-[calc(100%-1rem)] max-w-lg gap-0 overflow-hidden rounded-[10px] border-border bg-card p-0 shadow-float [&>button]:hidden">
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-28">
          <div className="relative h-64 bg-background sm:h-72">
            <ProductImage src={product.image_url} alt={product.name} className="size-full" imgClassName="size-full" rounded="rounded-none" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-card to-transparent" />
            <DialogClose aria-label="Voltar" className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-[8px] border border-border bg-card/95 text-foreground shadow-float">
              <ChevronLeft className="size-5" />
            </DialogClose>
            <button
              type="button"
              aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
              aria-pressed={favorite}
              onClick={() => setFavorite((value) => !value)}
              className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-[8px] border border-border bg-card/95 text-foreground shadow-float"
            >
              <Heart className={`size-5 ${favorite ? "fill-accent-red text-accent-red" : ""}`} />
            </button>
            {priceDisplay?.showPromo && (
              <span className="absolute bottom-4 left-5 rounded-[6px] bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground">
                Oferta especial
              </span>
            )}
            {soldOut && (
              <span className="absolute bottom-4 left-5 flex items-center gap-1 rounded-[6px] bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground">
                <AlertCircle className="size-3" /> Esgotado
              </span>
            )}
          </div>
          <div className="space-y-5 p-5">
            <div>
              <div className="mb-2 flex flex-wrap gap-1">
                {showColdBadge && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    <Snowflake className="size-3" /> Produto Gelado
                  </span>
                )}
                {showReturnable && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    <Recycle className="size-3" /> Retornável
                  </span>
                )}
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <DialogTitle className="text-xl font-extrabold leading-tight text-foreground">{product.name}</DialogTitle>
                  {product.volume_label && (
                    <p className="mt-1 text-sm text-muted-foreground">{product.volume_label}</p>
                  )}
                  {product.description && (
                    <DialogDescription className="mt-1 text-sm text-muted-foreground">{product.description}</DialogDescription>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xl font-extrabold text-foreground">{brl(priceDisplay?.price ?? 0)}</p>
                  {priceDisplay?.oldPrice && (
                    <p className="text-xs text-muted-foreground line-through">{brl(priceDisplay.oldPrice)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Temperature selector for dual mode */}
            {showTempSelector && (
              <section>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Como prefere?</p>
                <div className="grid grid-cols-2 gap-2">
                  {(["cold", "ambient"] as const).map((t) => {
                    const Icon = t === "cold" ? Snowflake : ThermometerSun;
                    const available = t === "cold" ? product.stock_cold > 0 : product.stock_ambient > 0;
                    const label = t === "cold" ? "Gelada" : "Natural";
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { if (available) setTemp(t); }}
                        disabled={!available}
                        aria-pressed={temp === t}
                        className={`flex items-center justify-center gap-2 rounded-[8px] border py-3 text-sm font-bold transition ${
                          !available
                            ? "border-border bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                            : temp === t
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-4" />
                        {label}
                        {!available && <span className="text-[10px]">(Esgotada)</span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Returnable bottle selection */}
            {showReturnable && (
              <section>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Casco retornável</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHasBottle(true)}
                    aria-pressed={hasBottle}
                    className={`flex flex-col items-center gap-1 rounded-[8px] border py-3 text-sm font-bold transition ${
                      hasBottle
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    <span>Tenho o casco</span>
                    <span className="text-[10px] font-normal">R$ 0,00</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasBottle(false)}
                    aria-pressed={!hasBottle}
                    className={`flex flex-col items-center gap-1 rounded-[8px] border py-3 text-sm font-bold transition ${
                      !hasBottle
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    <span>Não tenho casco</span>
                    <span className="text-[10px] font-normal">+ {brl(product.bottle_deposit_price ?? 0)}/un</span>
                  </button>
                </div>
              </section>
            )}

            {/* Stock info */}
            {!soldOut && isTempAvailable && (
              <p className="text-xs text-muted-foreground">
                {maxQty} {maxQty === 1 ? "unidade disponível" : "unidades disponíveis"}
              </p>
            )}
          </div>
        </div>
        <footer className="absolute inset-x-0 bottom-0 border-t border-border bg-card/95 p-3 shadow-float backdrop-blur-xl">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="flex h-12 shrink-0 items-center gap-1 rounded-[8px] border border-border bg-background p-1">
              <button
                type="button"
                aria-label="Diminuir quantidade"
                onClick={() => setQty((value) => Math.max(1, value - 1))}
                className="flex size-9 items-center justify-center rounded-[8px] text-foreground hover:bg-accent"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-6 text-center text-sm font-extrabold text-foreground">{qty}</span>
              <button
                type="button"
                aria-label="Aumentar quantidade"
                onClick={() => setQty((value) => Math.min(maxQty, value + 1))}
                disabled={qty >= maxQty}
                className="flex size-9 items-center justify-center rounded-[8px] text-foreground hover:bg-accent disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={soldOut || !isTempAvailable}
              className={`flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-[8px] px-4 font-extrabold shadow-card transition ${
                soldOut || !isTempAvailable
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:brightness-95"
              }`}
            >
              <span className="truncate text-sm">
                {soldOut ? "Esgotado" : !isTempAvailable ? "Indisponível" : "Adicionar à sacola"}
              </span>
              <span className="shrink-0 text-sm">{brl(subtotal)}</span>
            </button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}