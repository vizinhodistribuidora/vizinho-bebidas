import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Minus, Plus, Recycle, Snowflake, Sun } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/app/product-image";
import { useCart } from "@/components/app/cart-context";
import { pointFromEvent, useFlyToBag } from "@/components/app/fly-to-bag";
import { COMBO_COPY, COMBO_CRATE_SLOTS, COMBO_REWARD_LABEL, COMBO_REWARD_MIN_ITEMS, COMBO_STEPS } from "@/data/combo-builder";
import { useActiveProducts, useCategories } from "@/hooks/use-public-products";
import type { Product } from "@/lib/database.types";
import { brl } from "@/lib/format";
import { SPRING, tap } from "@/lib/motion";
import { getPriceDisplay, isSoldOut } from "@/lib/product-utils";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/montar-combo")({
  head: () => ({
    meta: [
      { title: "Monte seu Combo — Vizinho Distribuidora" },
      { name: "description", content: "Escolha a base, o acompanhamento e o toque final e jogue o combo na sacola de uma vez." },
      { property: "og:title", content: "Vizinho Distribuidora — Monte seu Combo" },
      { property: "og:description", content: "Escolha a base, o acompanhamento e o toque final e jogue o combo na sacola de uma vez." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComboBuilder,
});

type Temperature = "cold" | "ambient" | "none";
type Selection = { qty: number; temp: Temperature; hasBottle: boolean };

const availableTemps = (p: Product): Temperature[] => {
  if (p.temperature_mode === "dual") return [p.stock_cold > 0 ? "cold" : null, p.stock_ambient > 0 ? "ambient" : null].filter((t): t is Temperature => t !== null);
  if (p.temperature_mode === "always_cold") return p.stock_cold > 0 ? ["cold"] : [];
  return p.stock_ambient > 0 ? ["none"] : [];
};
const stockFor = (p: Product, t: Temperature) => (t === "cold" ? p.stock_cold : p.stock_ambient);
const unitPrice = (p: Product, s: Selection) => getPriceDisplay(p).price + (p.is_returnable && !s.hasBottle ? p.bottle_deposit_price ?? 0 : 0);

function Crate({ lines, count }: { lines: { product: Product; qty: number }[]; count: number }) {
  const overflow = lines.length > COMBO_CRATE_SLOTS;
  const visible = overflow ? lines.slice(0, COMBO_CRATE_SLOTS - 1) : lines;
  return (
    <ul aria-label={`Engradado do rolê com ${count} ${count === 1 ? "item" : "itens"}`} className="grid grid-cols-6 gap-1.5 rounded-[10px] border-2 border-[#1f2126] bg-[#1f2126] p-1.5">
      {Array.from({ length: COMBO_CRATE_SLOTS }).map((_, i) => {
        const line = visible[i];
        const isOverflow = overflow && i === COMBO_CRATE_SLOTS - 1;
        return (
          <li key={i} className={`relative aspect-square overflow-hidden rounded-[8px] ${line || isOverflow ? "bg-white" : "border border-dashed border-white/30 bg-white/5"}`}>
            <AnimatePresence initial={false}>
              {line && (
                <motion.div key={line.product.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={SPRING} className="absolute inset-0">
                  <ProductImage src={line.product.image_url} alt={line.product.name} className="size-full" imgClassName="size-full" rounded="rounded-none" />
                  <span className="absolute bottom-0 right-0 min-w-4 rounded-tl-[6px] bg-[#1f2126] px-1 text-center text-[10px] font-extrabold tabular-nums text-white">{line.qty}</span>
                </motion.div>
              )}
            </AnimatePresence>
            {isOverflow && <span className="flex size-full items-center justify-center text-xs font-extrabold tabular-nums text-[#1f2126]">+{lines.length - (COMBO_CRATE_SLOTS - 1)}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function ProductRow({ product, selection, onToggle, onQty, onTemp, onBottle }: {
  product: Product;
  selection: Selection | undefined;
  onToggle: () => void;
  onQty: (qty: number) => void;
  onTemp: (temp: Temperature) => void;
  onBottle: (hasBottle: boolean) => void;
}) {
  const price = getPriceDisplay(product);
  const temps = availableTemps(product);
  const selected = !!selection;
  const max = selection ? stockFor(product, selection.temp) : 0;
  return (
    <motion.li layout="position" transition={SPRING} className={`rounded-[10px] border-2 bg-card p-3 shadow-card transition-colors ${selected ? "border-[#1f2126]" : "border-border"}`}>
      <div className="flex items-center gap-3">
        <ProductImage src={product.image_url} alt={product.name} className="size-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">{product.name}</h3>
          {product.volume_label && <p className="text-xs text-muted-foreground">{product.volume_label}</p>}
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="text-sm font-extrabold tabular-nums text-foreground">{brl(price.price)}</span>
            {price.oldPrice && <span className="text-xs font-extrabold tabular-nums text-muted-foreground line-through">{brl(price.oldPrice)}</span>}
          </p>
        </div>
        <motion.button
          type="button"
          {...tap}
          onClick={onToggle}
          aria-pressed={selected}
          aria-label={selected ? `Remover ${product.name} do combo` : `Adicionar ${product.name} ao combo`}
          className={`flex size-11 shrink-0 items-center justify-center rounded-[10px] border-2 border-[#1f2126] ${selected ? "bg-[#1f2126] text-[#f2b63d]" : "bg-[#f2b63d] text-[#1f2126] shadow-[2px_2px_0px_#1f2126]"}`}
        >
          {selected ? <Check className="size-5" /> : <Plus className="size-5" />}
        </motion.button>
      </div>

      {selection && (
        <div className="mt-3 space-y-2.5 border-t border-border pt-3">
          {temps.length > 1 && (
            <div role="group" aria-label="Temperatura" className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-muted p-1">
              {temps.map((t) => (
                <motion.button key={t} type="button" {...tap} onClick={() => onTemp(t)} aria-pressed={selection.temp === t} className={`flex items-center justify-center gap-1.5 rounded-[8px] px-2 py-2 text-xs font-bold ${selection.temp === t ? "border border-[#1f2126] bg-card text-foreground" : "text-muted-foreground"}`}>
                  {t === "cold" ? <Snowflake className="size-3.5" /> : <Sun className="size-3.5" />}{t === "cold" ? "Gelada" : "Natural"}
                </motion.button>
              ))}
            </div>
          )}
          {product.is_returnable && (
            <div role="group" aria-label="Casco retornável" className="grid grid-cols-2 gap-1.5">
              <motion.button type="button" {...tap} onClick={() => onBottle(true)} aria-pressed={selection.hasBottle} className={`flex items-center justify-center gap-1.5 rounded-[8px] border px-2 py-2 text-xs font-bold ${selection.hasBottle ? "border-[#1f2126] bg-[#f2b63d] text-[#1f2126]" : "border-border bg-background text-muted-foreground"}`}><Recycle className="size-3.5" />Tenho casco</motion.button>
              <motion.button type="button" {...tap} onClick={() => onBottle(false)} aria-pressed={!selection.hasBottle} className={`rounded-[8px] border px-2 py-2 text-xs font-bold ${!selection.hasBottle ? "border-[#1f2126] bg-[#f2b63d] text-[#1f2126]" : "border-border bg-background text-muted-foreground"}`}>Sem casco <span className="font-extrabold tabular-nums">(+{brl(product.bottle_deposit_price ?? 0)})</span></motion.button>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Quantidade</span>
            <div className="flex items-center gap-1 rounded-[10px] border border-border bg-background p-1">
              <motion.button type="button" {...tap} onClick={() => onQty(selection.qty - 1)} aria-label={`Diminuir ${product.name}`} className="flex size-8 items-center justify-center rounded-[8px] hover:bg-accent"><Minus className="size-4" /></motion.button>
              <span className="w-7 text-center text-sm font-extrabold tabular-nums" aria-live="polite">{selection.qty}</span>
              <motion.button type="button" {...tap} onClick={() => onQty(selection.qty + 1)} disabled={selection.qty >= max} aria-label={`Aumentar ${product.name}`} className="flex size-8 items-center justify-center rounded-[8px] hover:bg-accent disabled:opacity-35"><Plus className="size-4" /></motion.button>
            </div>
          </div>
        </div>
      )}
    </motion.li>
  );
}

function ComboBuilder() {
  const { data: products, isLoading } = useActiveProducts();
  const { data: categories } = useCategories();
  const { add, setOpen } = useCart();
  const fly = useFlyToBag();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [chip, setChip] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, Selection>>({});
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const step = COMBO_STEPS[stepIndex];
  const categoryIdsFor = (slugs: string[]) => new Set((categories ?? []).filter((c) => slugs.includes(c.slug)).map((c) => c.id));

  const stepProducts = useMemo(() => {
    const ids = categoryIdsFor(step.categorySlugs);
    return (products ?? []).filter((p) => ids.has(p.category_id) && !isSoldOut(p) && availableTemps(p).length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, categories, step]);
  const stepCategories = (categories ?? []).filter((c) => step.categorySlugs.includes(c.slug) && stepProducts.some((p) => p.category_id === c.id));
  const visible = chip ? stepProducts.filter((p) => p.category_id === chip) : stepProducts;

  const lines = (products ?? []).filter((p) => selected[p.id]).map((p) => ({ product: p, ...selected[p.id] }));
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + unitPrice(l.product, l) * l.qty, 0);
  const baseChosen = lines.some((l) => categoryIdsFor(COMBO_STEPS[0].categorySlugs).has(l.product.category_id));
  const missing = Math.max(0, COMBO_REWARD_MIN_ITEMS - count);
  const progress = Math.min(100, (count / COMBO_REWARD_MIN_ITEMS) * 100);
  const message = !baseChosen ? COMBO_COPY.emptyProgress : missing === 0 ? COMBO_REWARD_LABEL : !lines.some((l) => !categoryIdsFor(COMBO_STEPS[0].categorySlugs).has(l.product.category_id)) ? `${COMBO_COPY.needMix} — faltam ${missing} ${missing === 1 ? "item" : "itens"} para completar` : `Faltam ${missing} ${missing === 1 ? "item" : "itens"} para completar o combo`;

  const goToStep = (index: number) => { setStepIndex(index); setChip(null); };

  const toggle = (product: Product) => {
    setSelected((prev) => {
      if (prev[product.id]) {
        const { [product.id]: _removed, ...rest } = prev;
        return rest;
      }
      const next = { ...prev };
      if (step.single) {
        const ids = categoryIdsFor(step.categorySlugs);
        for (const p of products ?? []) if (ids.has(p.category_id)) delete next[p.id];
      }
      next[product.id] = { qty: 1, temp: availableTemps(product)[0], hasBottle: true };
      return next;
    });
  };
  const patch = (product: Product, fn: (s: Selection) => Selection) => setSelected((prev) => (prev[product.id] ? { ...prev, [product.id]: fn(prev[product.id]) } : prev));
  const setQty = (product: Product, qty: number) => {
    if (qty < 1) { toggle(product); return; }
    patch(product, (s) => ({ ...s, qty: Math.min(qty, stockFor(product, s.temp)) }));
  };
  const setTemp = (product: Product, temp: Temperature) => patch(product, (s) => ({ ...s, temp, qty: Math.max(1, Math.min(s.qty, stockFor(product, temp))) }));

  const submit = (event: MouseEvent<HTMLElement>) => {
    if (!baseChosen || submitting) return;
    setSubmitting(true);
    const origin = pointFromEvent(event);
    const failed: string[] = [];
    let added = 0;
    for (const line of lines) {
      const ok = add({ id: line.product.id, name: line.product.name, price: unitPrice(line.product, line), temperature: line.temp, is_returnable: line.product.is_returnable, has_bottle: line.product.is_returnable ? line.hasBottle : true }, line.qty);
      if (ok) added += 1; else failed.push(line.product.id);
    }
    if (failed.length) {
      setSelected((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => failed.includes(id))));
      setSubmitting(false);
      if (added === 0) return;
      toast.warning("Alguns itens não puderam ser adicionados. Revise a seleção.");
    }
    for (let i = 0; i < Math.min(added, 5); i += 1) timers.current.push(window.setTimeout(() => fly(origin), i * 90));
    timers.current.push(window.setTimeout(() => {
      if (!failed.length) void navigate({ to: "/" });
      setOpen(true);
    }, reduce ? 0 : 720));
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <header className="border-b border-border bg-card px-5 pb-4 pt-6">
        <Link to="/" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Voltar à loja</Link>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{COMBO_COPY.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{COMBO_COPY.subtitle}</p>
      </header>

      <section aria-label="Progresso do combo" className="sticky top-0 z-20 space-y-2 border-b border-border bg-background px-5 py-3">
        <Crate lines={lines} count={count} />
        <div role="progressbar" aria-label="Progresso do combo" aria-valuemin={0} aria-valuemax={COMBO_REWARD_MIN_ITEMS} aria-valuenow={Math.min(count, COMBO_REWARD_MIN_ITEMS)} className="h-2.5 overflow-hidden rounded-full border border-[#1f2126] bg-card">
          <motion.div initial={false} animate={{ width: `${progress}%` }} transition={SPRING} className="h-full bg-[#f2b63d]" />
        </div>
        <p className="text-xs font-bold text-foreground" aria-live="polite">{message}</p>
      </section>

      <nav aria-label="Passos" className="grid grid-cols-3 border-b border-border bg-card">
        {COMBO_STEPS.map((s, i) => {
          const done = i < stepIndex || (s.id === "base" && baseChosen);
          return (
            <button key={s.id} type="button" onClick={() => goToStep(i)} aria-current={i === stepIndex ? "step" : undefined} className={`relative flex items-center justify-center gap-2 px-2 py-3.5 text-xs font-bold ${i === stepIndex ? "text-foreground" : "text-muted-foreground"}`}>
              <span className={`flex size-6 items-center justify-center rounded-full border-2 border-[#1f2126] text-[11px] font-extrabold tabular-nums ${done ? "bg-[#1f2126] text-[#f2b63d]" : i === stepIndex ? "bg-[#f2b63d] text-[#1f2126]" : "bg-card"}`}>{done ? <Check className="size-3.5" /> : i + 1}</span>
              {s.tab}
              {i === stepIndex && <motion.span layoutId="combo-step-underline" transition={SPRING} className="absolute inset-x-0 bottom-0 h-[3px] bg-[#1f2126]" />}
            </button>
          );
        })}
      </nav>

      <section className="space-y-3 p-5">
        <div>
          <h2 className="text-lg font-extrabold text-foreground">Passo {stepIndex + 1} — {step.title}</h2>
          <p className="text-sm text-muted-foreground">{step.hint}</p>
        </div>

        {stepCategories.length > 1 && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filtrar por categoria">
            {[{ id: null, name: "Todos" }, ...stepCategories].map((c) => (
              <motion.button key={c.id ?? "all"} type="button" {...tap} onClick={() => setChip(c.id)} aria-pressed={chip === c.id} className={`shrink-0 rounded-full border-2 border-[#1f2126] px-3.5 py-1.5 text-xs font-bold ${chip === c.id ? "bg-[#1f2126] text-white" : "bg-card text-foreground"}`}>{c.name}</motion.button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-[10px]" />)}</div>
        ) : visible.length === 0 ? (
          <p className="rounded-[10px] border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground shadow-card">Nenhum item disponível neste passo agora.</p>
        ) : (
          <ul className="space-y-3">
            {visible.map((p) => (
              <ProductRow key={p.id} product={p} selection={selected[p.id]} onToggle={() => toggle(p)} onQty={(q) => setQty(p, q)} onTemp={(t) => setTemp(p, t)} onBottle={(b) => patch(p, (s) => ({ ...s, hasBottle: b }))} />
            ))}
          </ul>
        )}

        {stepIndex < COMBO_STEPS.length - 1 && (
          <motion.button type="button" {...tap} onClick={() => { goToStep(stepIndex + 1); window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); }} className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border-2 border-[#1f2126] bg-card text-sm font-bold text-foreground">
            Próximo: {COMBO_STEPS[stepIndex + 1].title}<ArrowRight className="size-4" />
          </motion.button>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <motion.button
          type="button"
          {...tap}
          onClick={submit}
          disabled={!baseChosen || submitting}
          className="mx-auto flex h-14 w-full max-w-md items-center justify-center rounded-[10px] border-2 border-[#1f2126] bg-[#f2b63d] text-base font-black text-[#1f2126] shadow-[3px_3px_0px_#1f2126] disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
        >
          {baseChosen ? <>{COMBO_COPY.cta}<span className="mx-2">•</span><span className="font-extrabold tabular-nums">{brl(total)}</span></> : "Escolha a base para começar"}
        </motion.button>
      </div>
    </main>
  );
}
