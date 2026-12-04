import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/app/product-image";
import { useCart } from "@/components/app/cart-context";
import { pointFromEvent, useFlyToBag } from "@/components/app/fly-to-bag";
import { COMBO_COPY, COMBO_STEPS } from "@/data/combo-builder";
import { getComboBases } from "@/lib/combo-base-catalog";
import { useActiveProducts, useCategories } from "@/hooks/use-public-products";
import type { Product } from "@/lib/database.types";
import { brl } from "@/lib/format";
import { SPRING, tap } from "@/lib/motion";
import { getAvailableStock } from "@/lib/product-utils";
import { Skeleton } from "@/components/ui/skeleton";
import { energeticBrandForName, EnergeticFlavorSelector } from "@/components/app/energetic-flavor-selector";
import { useEnergeticoSabores } from "@/hooks/use-energetico-sabores";

export const Route = createFileRoute("/montar-combo")({
  head: () => ({
    meta: [
      { title: "Monte seu Combo — Vizinho Distribuidora" },
      { name: "description", content: "Escolha destilado, energético e gelo para montar seu combo." },
      { property: "og:title", content: "Vizinho Distribuidora — Monte seu Combo" },
      { property: "og:description", content: "Escolha destilado, energético e gelo para montar seu combo." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComboBuilder,
});

type Temp = "cold" | "ambient" | "none";
type ComboRole = "base" | "energy-can" | "energy-2l" | "flavored-ice" | "ice-sack";
const normalized = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stock = getAvailableStock;
const temperature = (product: Product): Temp => product.temperature_mode === "always_cold" ? "cold" : product.temperature_mode === "dual" ? product.stock_cold > 0 ? "cold" : "ambient" : "none";
const stockAtTemperature = (product: Product, temp: Temp) => temp === "cold" ? product.stock_cold : temp === "ambient" ? product.stock_ambient : stock(product);
const defaultPrice = (product: Product) => product.price;

function ProductCard({ product, selected, price, onSelect, children, disabled = false }: {
  product: Product;
  selected: boolean;
  price: number;
  onSelect?: () => void;
  children?: ReactNode;
  disabled?: boolean;
}) {
  return <article className={`rounded-[10px] border bg-card p-3 transition-colors ${selected ? "border-primary bg-primary/5" : "border-border"}`}>
    <button type="button" onClick={onSelect} disabled={disabled} aria-pressed={selected} className="flex w-full items-center gap-3 text-left disabled:cursor-not-allowed disabled:opacity-50">
      <ProductImage src={product.image_url} alt={product.name} className="size-16 shrink-0" />
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-foreground">{product.name}</span>{product.volume_label && <span className="block text-xs text-muted-foreground">{product.volume_label}</span>}{disabled && <span className="block text-xs font-semibold text-accent-red">Sem estoque</span>}<span className="mt-1 block text-sm font-extrabold tabular-nums text-foreground">{brl(price)}</span></span>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-primary ${selected ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"}`}>{selected ? <Check className="size-5" /> : <Plus className="size-5" />}</span>
    </button>
    {children}
  </article>;
}

function FlavorQty({ name, qty, onChange, disabled, price }: { name: string; qty: number; onChange: (qty: number) => void; disabled: boolean; price: number }) {
  return <div className="flex items-center gap-2 rounded-[8px] border border-border bg-background p-2">
    <span className="min-w-0 flex-1 text-xs font-semibold">{name}<span className="ml-1 text-muted-foreground">· {brl(price)}/un</span></span>
    <button type="button" aria-label={`Diminuir ${name}`} disabled={qty === 0} onClick={() => onChange(qty - 1)} className="flex size-8 items-center justify-center rounded-[8px] hover:bg-accent disabled:opacity-30"><Minus className="size-4" /></button>
    <span className="w-5 text-center text-sm font-extrabold tabular-nums" aria-live="polite">{qty}</span>
    <button type="button" aria-label={`Aumentar ${name}`} disabled={disabled} onClick={() => onChange(qty + 1)} className="flex size-8 items-center justify-center rounded-[8px] hover:bg-accent disabled:opacity-30"><Plus className="size-4" /></button>
  </div>;
}

function ComboBuilder() {
  const { data: products, isLoading: productsLoading } = useActiveProducts();
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: energyCatalog } = useEnergeticoSabores();
  const { add, items: cartItems, removeCombo, setOpen } = useCart();
  const fly = useFlyToBag();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const isLoading = productsLoading || categoriesLoading;
  const [stepIndex, setStepIndex] = useState(0);
  const stepNavRef = useRef<HTMLElement>(null);
  const goToStep = (index: number) => {
    setStepIndex(index);
    window.requestAnimationFrame(() => stepNavRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  const [baseId, setBaseId] = useState<string | null>(null);
  const [energyMode, setEnergyMode] = useState<"cans" | "2l" | null>(null);
  const [energyProductId, setEnergyProductId] = useState<string | null>(null);
  const [energyFlavors, setEnergyFlavors] = useState<Record<string, number>>({});
  const [energy2lFlavor, setEnergy2lFlavor] = useState("");
  const [iceMode, setIceMode] = useState<"flavored" | "sack" | null>(null);
  const [iceProductId, setIceProductId] = useState<string | null>(null);
  const [iceFlavors, setIceFlavors] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const step = COMBO_STEPS[stepIndex] ?? COMBO_STEPS[0];
  const categoryById = useMemo(() => new Map((categories ?? []).map((category) => [category.id, category.slug])), [categories]);
  const categoryNames = useMemo(() => new Map((categories ?? []).map((category) => [category.id, category.name])), [categories]);
  const activeProducts = products ?? [];
  const bases = useMemo(() => getComboBases(activeProducts, categoryNames), [activeProducts, categoryNames]);
  const base = bases.find((product) => product.id === baseId) ?? null;
  const energyCans = activeProducts.filter((product) => categoryById.get(product.category_id) === "energetico" && product.flavor_mode === "multiple" && (normalized(product.name).includes("red bull") || normalized(product.name).includes("monster")) && !product.volume_label?.trim().toLowerCase().includes("2l") && !normalized(product.name).includes("2 l"));
  const energy2l = activeProducts.filter((product) => categoryById.get(product.category_id) === "energetico" && product.volume_label?.trim().toLowerCase() === "2l");
  const flavoredIce = activeProducts.filter((product) => categoryById.get(product.category_id) === "gelo-e-carvao" && normalized(product.name).includes("gelo saborizado") && product.flavor_mode === "multiple");
  const iceSacks = activeProducts.filter((product) => categoryById.get(product.category_id) === "gelo-e-carvao" && normalized(product.name).includes("gelo") && (product.volume_label?.toLowerCase().includes("5kg") || normalized(product.name).includes("5 kg")));
  const energyProduct = (energyMode === "cans" ? energyCans : energyMode === "2l" ? energy2l : []).find((product) => product.id === energyProductId) ?? null;
  const iceProduct = (iceMode === "flavored" ? flavoredIce : iceMode === "sack" ? iceSacks : []).find((product) => product.id === iceProductId) ?? null;
  const selectedEnergyBrand = energyProduct ? energeticBrandForName(energyProduct.name) : null;
  const activeEnergyNamesForProduct = new Set((energyCatalog ?? []).filter((flavor) => flavor.marca === selectedEnergyBrand).map((flavor) => flavor.sabor));
  const energy2lFlavorActive = !!energy2lFlavor && activeEnergyNamesForProduct.has(energy2lFlavor);
  const energySelectionsActive = Object.keys(energyFlavors).every((flavor) => activeEnergyNamesForProduct.has(flavor));
  const energyCount = Object.values(energyFlavors).reduce((sum, qty) => sum + qty, 0);
  const iceCount = Object.values(iceFlavors).reduce((sum, qty) => sum + qty, 0);
  const occupiedStock = (product: Product, temp: Temp) => cartItems.filter((item) => item.id === product.id && item.temperature === temp).reduce((sum, item) => sum + item.quantity, 0);
  const availableStock = (product: Product) => stockAtTemperature(product, temperature(product)) - occupiedStock(product, temperature(product));
  const total = (base ? defaultPrice(base) : 0) + (energyMode === "cans" ? 45 : energyMode === "2l" ? 13 : 0) + (iceMode === "flavored" ? 15 : iceMode === "sack" && iceProduct ? defaultPrice(iceProduct) : 0);
  const complete = !!base && !!energyProduct && !!iceProduct && (energyMode === "cans" ? energyCount === 5 && energySelectionsActive : energyMode === "2l" && energy2lFlavorActive) && (iceMode === "flavored" ? iceCount === 5 : iceMode === "sack") && availableStock(base) >= 1 && availableStock(energyProduct) >= (energyMode === "cans" ? 5 : 1) && availableStock(iceProduct) >= (iceMode === "flavored" ? 5 : 1);

  const chooseEnergy = (mode: "cans" | "2l", product: Product) => { setEnergyMode(mode); setEnergyProductId(product.id); setEnergyFlavors({}); setEnergy2lFlavor(""); };
  const chooseIce = (mode: "flavored" | "sack", product: Product) => { setIceMode(mode); setIceProductId(product.id); setIceFlavors({}); };
  const updateFlavor = (kind: "energy" | "ice", flavor: string, next: number) => {
    const current = kind === "energy" ? energyFlavors : iceFlavors;
    const product = kind === "energy" ? energyProduct : iceProduct;
    if (!product || kind === "energy" && next > 0 && !activeEnergyNamesForProduct.has(flavor)) return;
    const totalCount = Object.values(current).reduce((sum, qty) => sum + qty, 0);
    const availableForCombo = availableStock(product);
    if (next > (current[flavor] ?? 0) && (totalCount >= 5 || totalCount >= availableForCombo)) return;
    const update = (prev: Record<string, number>) => { const result = { ...prev }; if (next <= 0) delete result[flavor]; else result[flavor] = next; return result; };
    if (kind === "energy") setEnergyFlavors(update); else setIceFlavors(update);
  };

  const submit = (event: MouseEvent<HTMLElement>) => {
    if (!complete || !base || !energyProduct || !iceProduct || submitting) return;
    setSubmitting(true);
    const group = crypto.randomUUID();
    const origin = pointFromEvent(event);
    const selectedItems: { product: Product; price: number; quantity: number; role: ComboRole; flavor?: string }[] = [
      { product: base, price: defaultPrice(base), quantity: 1, role: "base" },
      ...(energyMode === "cans"
        ? Object.entries(energyFlavors).map(([flavor, quantity]) => ({ product: energyProduct, price: 9, quantity, role: "energy-can" as const, flavor }))
        : [{ product: energyProduct, price: 13, quantity: 1, role: "energy-2l" as const, ...(energy2lFlavor ? { flavor: energy2lFlavor } : {}) }]),
      ...(iceMode === "flavored"
        ? Object.entries(iceFlavors).map(([flavor, quantity]) => ({ product: iceProduct, price: 3, quantity, role: "flavored-ice" as const, flavor }))
        : [{ product: iceProduct, price: defaultPrice(iceProduct), quantity: 1, role: "ice-sack" as const }]),
    ];
    let added = 0;
    let failed = false;
    for (const item of selectedItems) {
      const ok = add({ id: item.product.id, name: item.product.name, price: item.price, temperature: temperature(item.product), is_returnable: item.product.is_returnable, has_bottle: true, ...(item.flavor ? { flavor: item.flavor } : {}), combo_group: group, combo_role: item.role }, item.quantity);
      if (ok) added += 1; else failed = true;
    }
    if (failed) { removeCombo(group); setSubmitting(false); if (added) toast.warning("Não foi possível adicionar o combo completo. Tente novamente."); return; }
    for (let index = 0; index < Math.min(added, 5); index += 1) timers.current.push(window.setTimeout(() => fly(origin), index * 90));
    timers.current.push(window.setTimeout(() => { void navigate({ to: "/" }); setOpen(true); }, reduce ? 0 : 720));
  };

  const renderFlavorOptions = (product: Product, kind: "energy" | "ice") => {
    const quantities = kind === "energy" ? energyFlavors : iceFlavors;
    const count = kind === "energy" ? energyCount : iceCount;
    const unitPrice = kind === "energy" ? 9 : 3;
    const availableForCombo = availableStock(product);
    const brand = kind === "energy" ? energeticBrandForName(product.name) : null;
    return <div className="mt-3 space-y-2 border-t border-border pt-3"><p className="text-xs font-bold text-muted-foreground">Escolha até 5 unidades, com sabores iguais ou sortidos.</p>{brand ? <EnergeticFlavorSelector brand={brand} quantities={quantities} onChange={(next) => { if (Object.keys(next).every((name) => activeEnergyNamesForProduct.has(name))) { const total = Object.values(next).reduce((sum, quantity) => sum + quantity, 0); if (total <= 5 && total <= availableForCombo) setEnergyFlavors(next); } }} total={5} /> : product.flavors.filter((flavor) => flavor.available).map((flavor) => <FlavorQty key={flavor.name} name={flavor.name} qty={quantities[flavor.name] ?? 0} price={unitPrice} disabled={count >= 5 || count >= availableForCombo} onChange={(qty) => updateFlavor(kind, flavor.name, qty)} />)}<p className="text-right text-xs font-extrabold">{count}/5 unidades · {brl(count * unitPrice)}</p></div>;
  };

  return <main className="mx-auto min-h-screen max-w-2xl pb-28">
    <header className="border-b border-border bg-card px-5 pb-4 pt-6"><Link to="/" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Voltar à loja</Link><h1 className="text-2xl font-extrabold tracking-tight text-foreground">{COMBO_COPY.title}</h1><p className="mt-1 text-sm text-muted-foreground">{COMBO_COPY.subtitle}</p></header>
    <nav ref={stepNavRef} aria-label="Etapas obrigatórias" className="sticky top-0 z-20 grid scroll-mt-0 grid-cols-3 border-b border-border bg-card">{COMBO_STEPS.map((item, index) => { const done = index === 0 ? !!base : index === 1 ? !!energyProduct && (energyMode === "cans" ? energyCount === 5 && energySelectionsActive : energyMode === "2l" && energy2lFlavorActive) : !!iceProduct && (iceMode === "flavored" ? iceCount === 5 : !!iceMode); return <button key={item.id} type="button" onClick={() => goToStep(index)} aria-current={index === stepIndex ? "step" : undefined} className={`relative flex items-center justify-center gap-2 px-1 py-3 text-[11px] font-bold sm:text-xs ${index === stepIndex ? "text-foreground" : "text-muted-foreground"}`}><span className={`flex size-6 items-center justify-center rounded-full border-2 border-[#1f2126] text-[11px] ${done ? "bg-[#1f2126] text-[#f2b63d]" : "bg-card"}`}>{done ? <Check className="size-3.5" /> : index + 1}</span>{item.tab}{index === stepIndex && <motion.span layoutId="combo-step-underline" transition={SPRING} className="absolute inset-x-0 bottom-0 h-[3px] bg-[#1f2126]" />}</button>; })}</nav>
    <section className="space-y-3 p-5"><div><h2 className="text-lg font-extrabold text-foreground">Etapa {stepIndex + 1} — {step.title}</h2><p className="text-sm text-muted-foreground">{step.hint}</p></div>
      <AnimatePresence mode="wait" initial={false}><motion.div key={stepIndex} initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -8 }} transition={reduce ? { duration: 0 } : SPRING}>
      {isLoading ? <div className="space-y-3">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 w-full rounded-[10px]" />)}</div> : stepIndex === 0 ? bases.length === 0 ? <Empty /> : <div className="space-y-3">{bases.map((product) => <ProductCard key={product.id} product={product} selected={baseId === product.id} disabled={availableStock(product) < 1} price={defaultPrice(product)} onSelect={() => { setBaseId(baseId === product.id ? null : product.id); setEnergyMode(null); setIceMode(null); setEnergyProductId(null); setIceProductId(null); setEnergyFlavors({}); setIceFlavors({}); setEnergy2lFlavor(""); }} />)}</div> : stepIndex === 1 ? <div className="space-y-4"><section className="space-y-3"><h3 className="text-sm font-extrabold">5 latas — Red Bull ou Monster · R$ 9,00/unidade</h3>{energyCans.length ? energyCans.map((product) => <ProductCard key={product.id} product={product} selected={energyMode === "cans" && energyProductId === product.id} disabled={availableStock(product) < 5} price={45} onSelect={() => chooseEnergy("cans", product)}>{energyMode === "cans" && energyProductId === product.id && renderFlavorOptions(product, "energy")}</ProductCard>) : <Empty />}</section><section className="space-y-3"><h3 className="text-sm font-extrabold">1 Bally 2L · R$ 13,00</h3>{energy2l.length ? energy2l.map((product) => <ProductCard key={product.id} product={product} selected={energyMode === "2l" && energyProductId === product.id} disabled={availableStock(product) < 1} price={13} onSelect={() => chooseEnergy("2l", product)}>{energyMode === "2l" && energyProductId === product.id && <div className="mt-3 border-t border-border pt-3"><p className="mb-2 text-xs font-bold text-muted-foreground">Escolha o sabor da garrafa de 2L.</p><EnergeticFlavorSelector brand={energeticBrandForName(product.name) ?? "baly"} quantities={energy2lFlavor ? { [energy2lFlavor]: 1 } : {}} total={1} onChange={(next) => setEnergy2lFlavor(Object.keys(next)[0] ?? "")} /></div>}</ProductCard>) : <Empty />}</section></div> : <div className="space-y-4"><section className="space-y-3"><h3 className="text-sm font-extrabold">5 unidades de gelo saborizado · R$ 3,00/unidade</h3>{flavoredIce.length ? flavoredIce.map((product) => <ProductCard key={product.id} product={product} selected={iceMode === "flavored" && iceProductId === product.id} disabled={availableStock(product) < 5} price={15} onSelect={() => chooseIce("flavored", product)}>{iceMode === "flavored" && iceProductId === product.id && renderFlavorOptions(product, "ice")}</ProductCard>) : <Empty />}</section><section className="space-y-3"><h3 className="text-sm font-extrabold">1 saco de gelo 5 kg · preço cadastrado</h3>{iceSacks.length ? iceSacks.map((product) => <ProductCard key={product.id} product={product} selected={iceMode === "sack" && iceProductId === product.id} disabled={availableStock(product) < 1} price={defaultPrice(product)} onSelect={() => chooseIce("sack", product)} />) : <Empty />}</section></div>}
      </motion.div></AnimatePresence>
    </section>
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl"><div className="mx-auto flex w-full max-w-md gap-2">{stepIndex > 0 && <motion.button type="button" {...tap} onClick={() => goToStep(stepIndex - 1)} className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-bold text-muted-foreground"><ArrowLeft className="size-4" />Voltar</motion.button>}{stepIndex < 2 ? <motion.button type="button" {...tap} onClick={() => goToStep(stepIndex + 1)} disabled={stepIndex === 0 ? !base : !energyProduct || (energyMode === "cans" ? energyCount !== 5 || !energySelectionsActive : energyMode !== "2l" || !energy2lFlavorActive)} className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#f2b63d] px-3 text-sm font-black text-[#1f2126] shadow-[3px_3px_0px_#1f2126] disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none">{stepIndex === 0 ? "Continuar para Energético" : "Continuar para Gelo"}<ArrowRight className="size-4 shrink-0" /></motion.button> : <motion.button type="button" {...tap} onClick={submit} disabled={!complete || submitting} className="flex h-14 min-w-0 flex-1 items-center justify-center rounded-[10px] bg-[#f2b63d] px-3 text-sm font-black text-[#1f2126] shadow-[3px_3px_0px_#1f2126] disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none">{complete ? <>{COMBO_COPY.cta}<span className="mx-2">•</span><span className="font-extrabold tabular-nums">{brl(total)}</span></> : "Complete as 3 etapas obrigatórias"}</motion.button>}</div></div>
  </main>;
}

function Empty() { return <p className="rounded-[10px] border border-border bg-card px-5 py-8 text-center text-sm text-muted-foreground">Nenhum produto disponível para esta opção.</p>; }
