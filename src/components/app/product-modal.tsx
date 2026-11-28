import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Minus, Plus, Recycle, Snowflake, Sun, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { brl } from "@/lib/format";
import { getPriceDisplay, isSoldOut } from "@/lib/product-utils";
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
  const [added, setAdded] = useState(false);
  const dragRef = useRef({ y: 0, remainder: 0 });
  const addedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const { add } = useCart();

  const priceDisplay = product ? getPriceDisplay(product) : null;
  const soldOut = product ? isSoldOut(product) : false;

  const maxQty = useMemo(() => {
    if (!product) return 1;
    if (product.temperature_mode === "dual") {
      return temp === "cold" ? product.stock_cold : product.stock_ambient;
    }
    return product.temperature_mode === "always_cold" ? product.stock_cold : product.stock_ambient;
  }, [product, temp]);

  const isTempAvailable = maxQty > 0;
  const subtotal = useMemo(() => {
    if (!product || !priceDisplay) return 0;
    const deposit = product.is_returnable && !hasBottle ? (product.bottle_deposit_price ?? 0) : 0;
    return (priceDisplay.price + deposit) * qty;
  }, [product, priceDisplay, hasBottle, qty]);

  useEffect(() => {
    if (!product) {
      setQty(1);
      setTemp("cold");
      setHasBottle(true);
      setAdded(false);
      return;
    }

    if (product.temperature_mode === "dual") {
      setTemp(product.stock_cold > 0 ? "cold" : "ambient");
    } else if (product.temperature_mode === "always_cold") {
      setTemp("cold");
    } else {
      setTemp("none");
    }
    setQty(1);
    setHasBottle(true);
    setAdded(false);
  }, [product]);

  useEffect(() => {
    if (maxQty > 0 && qty > maxQty) setQty(maxQty);
  }, [maxQty, qty]);

  useEffect(() => () => {
    if (addedTimeout.current) clearTimeout(addedTimeout.current);
    audioRef.current?.close();
  }, []);

  const playTick = () => {
    if (typeof window === "undefined") return;
    try {
      const audio = audioRef.current ?? new AudioContext();
      audioRef.current = audio;
      if (audio.state === "suspended") void audio.resume();
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(560, audio.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(190, audio.currentTime + 0.025);
      volume.gain.setValueAtTime(0.025, audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.03);
      oscillator.connect(volume);
      volume.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.035);
    } catch {
      // Audio feedback is optional and may be unavailable in some browsers.
    }
  };

  const changeQty = (next: number) => {
    const bounded = Math.max(1, Math.min(maxQty || 1, next));
    if (bounded === qty) return;
    setQty(bounded);
    setAdded(false);
    playTick();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
  };

  const handleAddToCart = () => {
    if (!product || soldOut || !isTempAvailable) return;
    const deposit = product.is_returnable && !hasBottle ? (product.bottle_deposit_price ?? 0) : 0;
    add(
      {
        id: product.id,
        name: product.name,
        price: (priceDisplay?.price ?? 0) + deposit,
        temperature: temp,
        is_returnable: product.is_returnable,
        has_bottle: hasBottle,
      },
      qty
    );
    setAdded(true);
    playTick();
    if (addedTimeout.current) clearTimeout(addedTimeout.current);
    addedTimeout.current = setTimeout(() => {
      setAdded(false);
      onClose();
    }, 650);
  };

  if (!product) return null;

  const showTempSelector = product.temperature_mode === "dual";
  const showColdBadge = product.temperature_mode === "always_cold";
  const visibleQuantities = Array.from({ length: 5 }, (_, index) => qty + index - 2).filter((value) => value >= 1 && value <= Math.max(maxQty, 1));

  return (
    <Dialog open={!!product} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-[416px] flex-col gap-0 overflow-hidden rounded-[28px] border-border bg-card p-0 shadow-float [&>button]:hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
            <div className="min-w-0">
              <DialogTitle className="truncate text-lg font-extrabold leading-tight text-foreground">{product.name}</DialogTitle>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                <span className="font-bold text-foreground">{brl(priceDisplay?.price ?? 0)}</span>
                <span className="mx-1.5 text-border">•</span>por unidade
                {product.volume_label ? <span className="ml-1.5">· {product.volume_label}</span> : null}
              </p>
              {product.description && <DialogDescription className="mt-1 line-clamp-2 text-xs">{product.description}</DialogDescription>}
            </div>
            <button type="button" onClick={onClose} aria-label="Fechar" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition hover:bg-accent hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-12 items-center gap-3.5 px-5 pb-4">
            <div className={`relative col-span-7 h-[212px] overflow-hidden rounded-[20px] border bg-background transition-all duration-300 ${temp === "cold" ? "border-sky-300/70 shadow-[inset_0_0_24px_rgba(186,230,253,0.45),0_10px_24px_-8px_rgba(2,132,199,0.18)]" : "border-border"}`}>
              <ProductImage src={product.image_url} alt={product.name} className="size-full" imgClassName="size-full object-cover transition-transform duration-500 hover:scale-[1.04]" rounded="rounded-none" />
              {temp === "cold" && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,rgba(255,255,255,0.62),transparent_42%),radial-gradient(circle_at_22%_82%,rgba(186,230,253,0.42),transparent_50%),linear-gradient(180deg,rgba(224,242,254,0.08),rgba(125,211,252,0.20))]">
                  <Snowflake className="absolute right-[15%] top-[18%] size-5 animate-pulse text-white/80 drop-shadow" />
                  <Snowflake className="absolute bottom-[20%] left-[17%] size-4 animate-pulse text-sky-100/90 drop-shadow [animation-delay:500ms]" />
                  <span className="absolute left-[55%] top-[55%] size-2 rounded-full bg-white/70 shadow-[0_0_10px_3px_rgba(255,255,255,0.55)]" />
                </div>
              )}
              {priceDisplay?.showPromo && <span className="absolute bottom-3 left-3 rounded-full bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground">Oferta especial</span>}
              {soldOut && <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground"><AlertCircle className="size-3" />Esgotado</span>}
            </div>

            <div
              role="spinbutton"
              aria-label="Quantidade"
              aria-valuemin={1}
              aria-valuemax={Math.max(maxQty, 1)}
              aria-valuenow={qty}
              tabIndex={0}
              onWheel={(event) => { event.preventDefault(); changeQty(qty + (event.deltaY > 0 ? 1 : -1)); }}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp" || event.key === "ArrowRight") { event.preventDefault(); changeQty(qty + 1); }
                if (event.key === "ArrowDown" || event.key === "ArrowLeft") { event.preventDefault(); changeQty(qty - 1); }
              }}
              onPointerDown={(event) => { dragRef.current = { y: event.clientY, remainder: 0 }; event.currentTarget.setPointerCapture(event.pointerId); }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const delta = dragRef.current.y - event.clientY;
                dragRef.current.y = event.clientY;
                dragRef.current.remainder += delta;
                const steps = Math.trunc(dragRef.current.remainder / 38);
                if (steps !== 0) { dragRef.current.remainder -= steps * 38; changeQty(qty + steps); }
              }}
              onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
              className="relative col-span-5 flex h-[212px] touch-none select-none flex-col items-center justify-center overflow-hidden rounded-[20px] border border-border bg-muted/80 py-2 outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 h-[52px] -translate-y-1/2 rounded-[15px] border border-border bg-card shadow-card" />
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-muted/95 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-muted/95 to-transparent" />
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center" aria-hidden="true">
                {visibleQuantities.map((value) => (
                  <button
                    key={value}
                    tabIndex={-1}
                    type="button"
                    onClick={(event) => { event.stopPropagation(); changeQty(value); }}
                    className={`h-[38px] w-full shrink-0 text-center font-extrabold tabular-nums transition-all ${value === qty ? "scale-110 text-2xl text-foreground" : "text-base text-muted-foreground/70"}`}
                  >{value}</button>
                ))}
              </div>
              <span className="pointer-events-none absolute right-4 top-1/2 z-20 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">un</span>
            </div>
          </div>

          <div className="space-y-4 px-5 pb-5">
            {showTempSelector && (
              <section aria-label="Temperatura da bebida">
                <div className="relative grid grid-cols-2 rounded-[17px] border border-border bg-muted p-1">
                  <span aria-hidden="true" className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-[13px] border bg-card shadow-card transition-all duration-300 ${temp === "cold" ? "left-1 border-sky-300/70" : "left-[calc(50%)] border-amber-300/70"}`} />
                  {(["cold", "ambient"] as const).map((temperature) => {
                    const available = temperature === "cold" ? product.stock_cold > 0 : product.stock_ambient > 0;
                    const selected = temp === temperature;
                    const Icon = temperature === "cold" ? Snowflake : Sun;
                    return (
                      <button
                        key={temperature}
                        type="button"
                        onClick={() => { if (available) { setTemp(temperature); setAdded(false); playTick(); } }}
                        disabled={!available}
                        aria-pressed={selected}
                        className={`relative z-10 flex items-center justify-center gap-2 rounded-[13px] px-2 py-2.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${selected ? temperature === "cold" ? "font-bold text-sky-600" : "font-bold text-amber-600" : "font-semibold text-muted-foreground"}`}
                      >
                        <Icon className="size-4 shrink-0" />{temperature === "cold" ? "Gelado" : "Não gelado"}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {showColdBadge && <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700"><Snowflake className="size-4" />Este produto é vendido gelado</div>}

            {product.is_returnable && (
              <section>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground"><Recycle className="size-3.5" />Casco retornável</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setHasBottle(true)} aria-pressed={hasBottle} className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${hasBottle ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>Tenho o casco</button>
                  <button type="button" onClick={() => setHasBottle(false)} aria-pressed={!hasBottle} className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${!hasBottle ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>Preciso de casco <span className="font-medium">(+{brl(product.bottle_deposit_price ?? 0)})</span></button>
                </div>
              </section>
            )}

            {!soldOut && isTempAvailable && <p className="text-xs text-muted-foreground">{maxQty} {maxQty === 1 ? "unidade disponível" : "unidades disponíveis"}</p>}
          </div>
        </div>

        <footer className="border-t border-border bg-card/95 p-3 shadow-float backdrop-blur-xl">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="flex h-12 shrink-0 items-center gap-0.5 rounded-[14px] border border-border bg-background p-1">
              <button type="button" aria-label="Diminuir quantidade" onClick={() => changeQty(qty - 1)} disabled={qty <= 1} className="flex size-9 items-center justify-center rounded-[10px] text-foreground transition hover:bg-accent disabled:opacity-35"><Minus className="size-4" /></button>
              <span className="w-6 text-center text-sm font-extrabold tabular-nums text-foreground">{qty}</span>
              <button type="button" aria-label="Aumentar quantidade" onClick={() => changeQty(qty + 1)} disabled={qty >= maxQty} className="flex size-9 items-center justify-center rounded-[10px] text-foreground transition hover:bg-accent disabled:opacity-35"><Plus className="size-4" /></button>
            </div>
            <button type="button" onClick={handleAddToCart} disabled={soldOut || !isTempAvailable} className={`flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-[15px] px-4 font-extrabold shadow-card transition active:scale-[0.985] ${soldOut || !isTempAvailable ? "cursor-not-allowed bg-muted text-muted-foreground" : added ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground hover:brightness-95"}`}>
              <span className="flex min-w-0 items-center gap-2 truncate text-sm">{added ? <><Check className="size-4 shrink-0" />Adicionado</> : soldOut ? "Esgotado" : !isTempAvailable ? "Indisponível" : "Adicionar ao carrinho"}</span>
              <span className="shrink-0 text-sm tabular-nums">{brl(subtotal)}</span>
            </button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
