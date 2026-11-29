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
}: {
  product: Product | null;
  onClose: () => void;
  onSelect: (p: Product) => void;
}) {
  const [qty, setQty] = useState(1);
  const [temp, setTemp] = useState<Temperature>("cold");
  const [hasBottle, setHasBottle] = useState(true);
  const [added, setAdded] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const qtyRef = useRef(1);
  const wheelRef = useRef({ y: 0, remainder: 0, scroll: 0 });
  const wasDraggedRef = useRef(false);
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
      qtyRef.current = 1;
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
    qtyRef.current = 1;
    setQty(1);
    setHasBottle(true);
    setAdded(false);
  }, [product]);

  useEffect(() => {
    if (maxQty > 0 && qty > maxQty) {
      qtyRef.current = maxQty;
      setQty(maxQty);
    }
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
    if (bounded === qtyRef.current) return;
    qtyRef.current = bounded;
    setQty(bounded);
    setAdded(false);
    playTick();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
  };

  const handleAddToCart = () => {
    if (!product || soldOut || !isTempAvailable || added) return;
    const deposit = product.is_returnable && !hasBottle ? (product.bottle_deposit_price ?? 0) : 0;
    const success = add({
      id: product.id,
      name: product.name,
      price: (priceDisplay?.price ?? 0) + deposit,
      temperature: temp,
      is_returnable: product.is_returnable,
      has_bottle: hasBottle,
    }, qty);
    if (!success) return;
    setAdded(true);
    playTick();
    if (addedTimeout.current) clearTimeout(addedTimeout.current);
    addedTimeout.current = setTimeout(() => {
      setAdded(false);
      onClose();
    }, 180);
  };

  if (!product) return null;

  const showTempSelector = product.temperature_mode === "dual";
  const showColdBadge = product.temperature_mode === "always_cold";
  const visibleQuantities = Array.from({ length: 5 }, (_, index) => qty + index - 2)
    .filter((value) => value >= 1 && value <= Math.max(maxQty, 1));

  return (
    <Dialog open={!!product} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="!grid-cols-1 !flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-[416px] flex-col gap-0 overflow-x-hidden overflow-y-hidden rounded-[10px] border-border bg-card p-0 shadow-float max-sm:!top-1/2 max-sm:!bottom-auto max-sm:!-translate-y-1/2 max-sm:rounded-[10px] [&>button]:hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-5">
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-lg font-extrabold leading-tight text-foreground">{product.name}</DialogTitle>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                <span className="font-bold text-foreground">{brl(priceDisplay?.price ?? 0)}</span>
                <span className="mx-1.5 text-border">•</span>por unidade
                {product.volume_label && <span className="ml-1.5">· {product.volume_label}</span>}
              </p>
              {product.description && <DialogDescription className="mt-1 line-clamp-2 text-xs">{product.description}</DialogDescription>}
            </div>
            <button type="button" onClick={onClose} aria-label="Fechar" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition hover:bg-accent hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>

          <div className="grid min-w-0 shrink-0 grid-cols-12 items-center gap-3 px-5 pb-4">
            <div className={`relative col-span-7 min-w-0 h-[212px] overflow-hidden rounded-[10px] border bg-background transition-all duration-300 ${temp === "cold" ? "border-primary shadow-card" : "border-border"}`}>
              <ProductImage src={product.image_url} alt={product.name} className="size-full" imgClassName="size-full object-cover transition-transform duration-500 hover:scale-[1.04]" rounded="rounded-none" />
              {temp === "cold" && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.42),transparent_58%),radial-gradient(circle_at_78%_18%,rgba(255,255,255,0.76)_0_2px,transparent_3px),radial-gradient(circle_at_26%_38%,rgba(224,242,254,0.82)_0_1.5px,transparent_3px),radial-gradient(circle_at_67%_72%,rgba(255,255,255,0.72)_0_2px,transparent_3px),radial-gradient(circle_at_20%_82%,rgba(186,230,253,0.55),transparent_48%),linear-gradient(180deg,rgba(224,242,254,0.08),rgba(125,211,252,0.22))]" />}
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
              onWheel={(event) => {
                event.preventDefault();
                wheelRef.current.scroll += event.deltaY;
                if (Math.abs(wheelRef.current.scroll) >= 24) {
                  changeQty(qtyRef.current + (wheelRef.current.scroll > 0 ? 1 : -1));
                  wheelRef.current.scroll = 0;
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp" || event.key === "ArrowRight") { event.preventDefault(); changeQty(qtyRef.current + 1); }
                if (event.key === "ArrowDown" || event.key === "ArrowLeft") { event.preventDefault(); changeQty(qtyRef.current - 1); }
              }}
              onPointerDown={(event) => {
                wheelRef.current = { y: event.clientY, remainder: 0, scroll: 0 };
                wasDraggedRef.current = false;
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const delta = wheelRef.current.y - event.clientY;
                wheelRef.current.y = event.clientY;
                wheelRef.current.remainder += delta;
                if (Math.abs(wheelRef.current.remainder) > 5) wasDraggedRef.current = true;
                const steps = Math.trunc(wheelRef.current.remainder / 22);
                if (steps) {
                  wheelRef.current.remainder -= steps * 22;
                  changeQty(qtyRef.current + steps);
                }
                setDragOffset(wheelRef.current.remainder);
              }}
              onPointerUp={(event) => {
                setDragOffset(0);
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerCancel={() => setDragOffset(0)}
              className="relative col-span-5 h-[212px] min-w-0 touch-none select-none overflow-hidden rounded-[10px] border border-border bg-muted/80 outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 z-0 h-[52px] -translate-y-1/2 rounded-[10px] border border-border bg-card shadow-card" />
              <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-muted/95 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-muted/95 to-transparent" />
              {visibleQuantities.map((value) => {
                const offset = value - qty;
                return (
                  <button
                    key={value}
                    type="button"
                    tabIndex={-1}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (wasDraggedRef.current) { wasDraggedRef.current = false; return; }
                      changeQty(value);
                    }}
                    aria-label={`Selecionar ${value} ${value === 1 ? "unidade" : "unidades"}`}
                    className={`absolute left-0 z-10 flex h-[38px] w-full items-center justify-center font-extrabold tabular-nums transition-[transform,color,opacity] duration-75 ${value === qty ? "text-2xl text-foreground" : "text-base text-muted-foreground"}`}
                    style={{ top: "50%", transform: `translateY(calc(-50% + ${offset * 38 - dragOffset}px))`, opacity: Math.max(0.2, 1 - Math.abs(offset) * 0.3) }}
                  >{value}</button>
                );
              })}
              <span className="pointer-events-none absolute right-3.5 top-1/2 z-30 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">un</span>
            </div>
          </div>

          <div className="min-w-0 space-y-4 px-5 pb-5">
            {showTempSelector && (
              <section aria-label="Temperatura da bebida">
                <div className="relative grid grid-cols-2 rounded-[10px] border border-border bg-muted p-1">
                  <span aria-hidden="true" className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-[10px] border bg-card shadow-card transition-all duration-300 ${temp === "cold" ? "left-1 border-primary" : "left-1/2 border-primary"}`} />
                  {(["cold", "ambient"] as const).map((temperature) => {
                    const available = temperature === "cold" ? product.stock_cold > 0 : product.stock_ambient > 0;
                    const selected = temp === temperature;
                    const Icon = temperature === "cold" ? Snowflake : Sun;
                    return (
                      <button key={temperature} type="button" onClick={() => { if (available) { setTemp(temperature); setAdded(false); playTick(); } }} disabled={!available} aria-pressed={selected} className={`relative z-10 flex min-w-0 items-center justify-center gap-2 rounded-[10px] px-2 py-2.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${selected ? temperature === "cold" ? "font-bold text-foreground" : "font-bold text-foreground" : "font-semibold text-muted-foreground"}`}>
                        <Icon className="size-4 shrink-0" /><span className="truncate">{temperature === "cold" ? "Gelado" : "Não gelado"}</span>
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
          </div>
        </div>

        <footer className="shrink-0 border-t border-border bg-card/95 p-3 shadow-float backdrop-blur-xl">
          <div className="mx-auto flex min-w-0 max-w-lg items-center gap-3">
            <div className="flex h-12 shrink-0 items-center gap-0.5 rounded-[10px] border border-border bg-background p-1">
              <button type="button" aria-label="Diminuir quantidade" onClick={() => changeQty(qtyRef.current - 1)} disabled={qty <= 1} className="flex size-9 items-center justify-center rounded-[10px] text-foreground transition hover:bg-accent disabled:opacity-35"><Minus className="size-4" /></button>
              <span className="w-6 text-center text-sm font-extrabold tabular-nums text-foreground">{qty}</span>
              <button type="button" aria-label="Aumentar quantidade" onClick={() => changeQty(qtyRef.current + 1)} disabled={qty >= maxQty} className="flex size-9 items-center justify-center rounded-[10px] text-foreground transition hover:bg-accent disabled:opacity-35"><Plus className="size-4" /></button>
            </div>
            <button type="button" onClick={handleAddToCart} disabled={soldOut || !isTempAvailable} className={`flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-[10px] px-3 sm:px-4 font-extrabold shadow-card transition active:scale-[0.985] ${soldOut || !isTempAvailable ? "cursor-not-allowed bg-muted text-muted-foreground" : added ? "bg-primary text-primary-foreground" : "bg-primary text-primary-foreground hover:brightness-95"}`}>
              <span className="flex min-w-0 items-center gap-2 truncate text-sm">{added ? <><Check className="size-4 shrink-0" />Adicionado</> : soldOut ? "Esgotado" : !isTempAvailable ? "Indisponível" : "Adicionar ao carrinho"}</span>
              <span className="shrink-0 text-sm tabular-nums">{brl(subtotal)}</span>
            </button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
