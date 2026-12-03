import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, Martini, Sparkles, Wine } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { useCart } from "@/components/app/cart-context";
import { useActiveProducts, useCategories } from "@/hooks/use-public-products";
import { usePublicCatalogSales, usePublicOffers, type CatalogOffer } from "@/hooks/use-public-offers";
import { brl } from "@/lib/format";
import { SPRING } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { EnergeticFlavorSelector } from "@/components/app/energetic-flavor-selector";
import { useEnergeticoSabores } from "@/hooks/use-energetico-sabores";

export const Route = createFileRoute("/copao")({
  head: () => ({ meta: [{ title: "Copão — Vizinho Distribuidora" }, { name: "description", content: "Copões de Whisky, Gin, Vodka e drinks prontos da casa." }] }),
  component: Copao,
});

const filters = ["Todos", "Whisky", "Gin", "Vodka", "Copão da Casa"] as const;
type Filter = (typeof filters)[number];
type CopaoEnergy = "Red Bull" | "Monster" | "Bally";
type CopaoIce = { mode: "filtered" } | { mode: "flavored"; flavor: string };
const HOUSE_COPY: Record<string, string> = {
  "skol beats": "1 lata ou 1 long neck de Skol Beats + gelo",
  "xeque mate": "1 lata ou 1 long neck de Xeque mate + gelo",
  "busca brisa": "1 dose de Busca Brisa + gelo + Sprite 200ml",
};
const energyLabel = (energy: CopaoEnergy) => energy === "Red Bull" ? "Lata de Red Bull (250 ml)" : energy === "Monster" ? "Lata de Monster (473 ml)" : "Dose de Baly (~200 ml)";
const normalized = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const motionTransition = { ...SPRING, stiffness: 360, damping: 28 };

function Copao() {
  const navigate = useNavigate();
  const router = useRouter();
  const { data: offers, isLoading } = usePublicOffers();
  const { data: catalogSales } = usePublicCatalogSales();
  const { data: products } = useActiveProducts();
  const { data: categories } = useCategories();
  const { data: activeEnergyFlavors } = useEnergeticoSabores();
  const { add, setOpen } = useCart();
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("Todos");
  const [energies, setEnergies] = useState<Record<string, CopaoEnergy>>({});
  const [energyFlavorSelections, setEnergyFlavorSelections] = useState<Record<string, string>>({});
  const [ices, setIces] = useState<Record<string, CopaoIce>>({});
  const [flavorPicker, setFlavorPicker] = useState<string | null>(null);
  const categorySlugById = useMemo(() => new Map((categories ?? []).map((category) => [category.id, category.slug])), [categories]);
  const iceProduct = (products ?? []).find((product) => categorySlugById.get(product.category_id) === "gelo-e-carvao" && normalized(product.name).includes("gelo saborizado") && product.flavor_mode === "multiple");
  const flavors = iceProduct?.flavors.filter((flavor) => flavor.available) ?? [];
  const categoryOffers = useMemo(() => {
    const unique = new Map<string, CatalogOffer>();
    for (const item of offers ?? []) {
      if (item.tipo_item !== "copao" || !item.ativo || (filter !== "Todos" && item.categoria !== filter)) continue;
      const base = (products ?? []).find((product) => (catalogSales ?? []).some((sale) => sale.catalog_key === item.produto_key && sale.product_id === product.id));
      const saleName = (catalogSales ?? []).find((sale) => sale.catalog_key === item.produto_key)?.nome ?? "";
      if (base?.volume_label?.toLowerCase().includes("750") || item.produto_key?.toLowerCase().includes("750") || item.nome.toLowerCase().includes("750") || saleName.toLowerCase().includes("750")) continue;
      unique.set(`${item.produto_key}:${item.subcategoria}`, item);
    }
    return [...unique.values()];
  }, [offers, filter, products, catalogSales]);
  const rows = useMemo(() => categoryOffers.filter((item) => item.subcategoria === "Red Bull / Monster"), [categoryOffers]);
  const houseRows = useMemo(() => (offers ?? []).filter((offer) => offer.tipo_item === "drink_pronto" && offer.categoria === "Copão da Casa" && HOUSE_COPY[offer.nome.trim().toLocaleLowerCase("pt-BR")]), [offers]);

  const setEnergy = (offer: CatalogOffer, energy: CopaoEnergy) => {
    setEnergies((current) => ({ ...current, [offer.id]: energy }));
    setEnergyFlavorSelections((current) => { const updated = { ...current }; delete updated[offer.id]; return updated; });
  };
  const selectEnergyFlavor = (offer: CatalogOffer, energy: CopaoEnergy, flavor: string) => setEnergyFlavorSelections((current) => ({ ...current, [offer.id]: `${energy}:${flavor}` }));
  const selectIce = (offer: CatalogOffer, ice: CopaoIce) => {
    setIces((current) => ({ ...current, [offer.id]: ice }));
    setFlavorPicker(null);
  };
  const addCopao = (source: CatalogOffer, offer: CatalogOffer, energy: CopaoEnergy, ice: CopaoIce) => {
    if (!offer.combo_id) return;
    const drink = source.nome.split(" — Copão")[0] ?? source.nome;
    const iceText = ice.mode === "filtered" ? "Porção de gelo filtrado" : `Gelo saborizado, 1 unidade (${ice.flavor})`;
    const energyFlavor = energyFlavorSelections[source.id]?.split(":")[1];
    const energyText = `${energyLabel(energy)} (${energyFlavor})`;
    const description = `1 dose de ${drink} + ${energyText} + ${iceText}`;
    if (add({ id: offer.combo_id, name: drink, price: Number(offer.preco_venda), offer_choice: description })) {
      toast.success("Copão adicionado à sacola.");
      setOpen(true);
    }
  };
  const addHouse = (offer: CatalogOffer) => {
    if (!offer.combo_id) return;
    if (add({ id: offer.combo_id, name: offer.nome, price: Number(offer.preco_venda), offer_choice: HOUSE_COPY[offer.nome.trim().toLocaleLowerCase("pt-BR")] })) {
      toast.success("Copão da casa adicionado à sacola.");
      setOpen(true);
    }
  };

  const house = filter === "Copão da Casa";
  return <main className="mx-auto min-h-screen max-w-2xl pb-32">
    <PageHeader title="Copão" subtitle="Escolha sua bebida, energético e gelo em poucos toques.">
      <motion.button type="button" onClick={() => { if (window.history.length > 1) router.history.back(); else void navigate({ to: "/" }); }} whileTap={reduceMotion ? undefined : { scale: 0.96 }} transition={reduceMotion ? { duration: 0 } : motionTransition} aria-label="Voltar à categoria anterior" className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <ArrowLeft className="size-4" aria-hidden="true" /> &lt; Voltar
      </motion.button>
    </PageHeader>
    <nav aria-label="Categorias de Copão" className="sticky top-0 z-20 border-y border-border bg-card/95 px-4 py-3 backdrop-blur-xl"><div className="no-scrollbar flex gap-2 overflow-x-auto">{filters.map((item) => <motion.button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} whileTap={reduceMotion ? undefined : { scale: 0.96 }} transition={reduceMotion ? { duration: 0 } : motionTransition} className="shrink-0 rounded-full border border-border bg-background px-4 py-2.5 text-xs font-bold text-muted-foreground transition-colors aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{item}</motion.button>)}</div></nav>
    {(house || filter === "Todos") && <section className="grid gap-3 p-5 sm:grid-cols-2">{isLoading ? <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Carregando copões…</p> : houseRows.map((offer) => { const description = HOUSE_COPY[offer.nome.trim().toLocaleLowerCase("pt-BR")]; return <article key={offer.id} className="flex flex-col rounded-2xl bg-card p-4 shadow-card"><div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Sparkles className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-extrabold">{offer.nome}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p></div></div><div className="mt-auto flex items-center justify-between gap-3 pt-4"><span className="text-xl font-black tabular-nums">{brl(Number(offer.preco_venda))}</span><Button type="button" disabled={!offer.combo_id} onClick={() => addHouse(offer)} className="rounded-xl"><span className="mr-1">+</span>Adicionar</Button></div></article>; })}</section>}
    {!house && <>
      <div className="mx-5 mt-4 flex gap-2 rounded-xl bg-primary/10 p-3 text-xs"><Sparkles className="size-4 shrink-0 text-primary" /><p><strong>Red Bull 250 ml e Monster 473 ml têm o mesmo preço.</strong> A dose de Baly (~200 ml) é mais em conta e nunca inclui a garrafa de 2L.</p></div>
      <section className="grid gap-3 p-5 sm:grid-cols-2">
        {isLoading ? <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Carregando copões…</p> : rows.map((offer) => {
          const priceRows = categoryOffers.filter((row) => row.produto_key === offer.produto_key);
          const ballyOffer = priceRows.find((row) => row.subcategoria === "Bally (1 dose)");
          const energy = energies[offer.id];
          const ice = ices[offer.id];
          const priceFor = (subcategory: string) => Number(priceRows.find((row) => row.subcategoria === subcategory)?.preco_venda ?? 0);
          const redPrice = priceFor("Red Bull / Monster");
          const ballyPrice = priceFor("Bally (1 dose)");
          const drink = offer.nome.split(" — Copão")[0] ?? offer.nome;
          const selectedIceText = ice?.mode === "filtered" ? "Porção de gelo filtrado" : ice?.mode === "flavored" ? `Gelo saborizado (${ice.flavor})` : "";
          const selectedEnergyFlavor = energyFlavorSelections[offer.id]?.startsWith(`${energy}:`) ? energyFlavorSelections[offer.id].split(":")[1] : "";
          const selectedEnergyText = energy ? `${energyLabel(energy)}${selectedEnergyFlavor ? ` (${selectedEnergyFlavor})` : ""}` : "";
          const selectedOffer = energy === "Bally" ? ballyOffer : offer;
          const selectedBrand = energy === "Red Bull" ? "red_bull" : energy === "Monster" ? "monster" : energy === "Bally" ? "baly" : null;
          const hasActiveFlavor = selectedBrand ? (activeEnergyFlavors ?? []).some((flavor) => flavor.marca === selectedBrand && flavor.sabor === selectedEnergyFlavor) : false;
          const canAdd = !!selectedOffer?.combo_id && !!energy && !!ice && !!selectedEnergyFlavor && hasActiveFlavor && (ice.mode !== "flavored" || flavors.some((flavor) => flavor.name === ice.flavor));
          return <motion.article key={offer.produto_key} layout transition={reduceMotion ? { duration: 0 } : motionTransition} className="flex flex-col rounded-2xl bg-card p-4 shadow-card">
            <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">{filter === "Gin" ? <Martini className="size-5" /> : <Wine className="size-5" />}</span><div className="min-w-0 flex-1"><h2 className="font-extrabold">{drink}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">1 dose de {drink}</p></div></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={energy === "Red Bull"} onClick={() => setEnergy(offer, "Red Bull")} className={`relative rounded-xl bg-muted p-3 text-left text-xs transition-colors aria-pressed:bg-primary/15 ${energy === "Red Bull" ? "ring-1 ring-primary" : ""}`}><span className="block font-bold">Red Bull · 250 ml</span><span className="mt-1 block font-black">{brl(redPrice)}</span>{energy === "Red Bull" && <Check className="absolute right-2 top-2 size-4 text-primary" />}</button>
              <button type="button" aria-pressed={energy === "Monster"} onClick={() => setEnergy(offer, "Monster")} className={`relative rounded-xl bg-muted p-3 text-left text-xs transition-colors aria-pressed:bg-primary/15 ${energy === "Monster" ? "ring-1 ring-primary" : ""}`}><span className="block font-bold">Monster · 473 ml</span><span className="mt-1 block font-black">{brl(redPrice)}</span>{energy === "Monster" && <Check className="absolute right-2 top-2 size-4 text-primary" />}</button>
            </div>
            {energy === "Red Bull" && <EnergeticFlavorSelector brand="red_bull" quantities={selectedEnergyFlavor ? { [selectedEnergyFlavor]: 1 } : {}} onChange={(next) => { const name = Object.keys(next)[0]; if (name) selectEnergyFlavor(offer, "Red Bull", name); else setEnergyFlavorSelections((current) => { const updated = { ...current }; delete updated[offer.id]; return updated; }); }} />}
            {energy === "Monster" && <EnergeticFlavorSelector brand="monster" quantities={selectedEnergyFlavor ? { [selectedEnergyFlavor]: 1 } : {}} onChange={(next) => { const name = Object.keys(next)[0]; if (name) selectEnergyFlavor(offer, "Monster", name); else setEnergyFlavorSelections((current) => { const updated = { ...current }; delete updated[offer.id]; return updated; }); }} />}
            {energy === "Bally" && <EnergeticFlavorSelector brand="baly" quantities={selectedEnergyFlavor ? { [selectedEnergyFlavor]: 1 } : {}} onChange={(next) => { const name = Object.keys(next)[0]; if (name) selectEnergyFlavor(offer, "Bally", name); else setEnergyFlavorSelections((current) => { const updated = { ...current }; delete updated[offer.id]; return updated; }); }} />}

            <div className="mt-2"><button type="button" disabled={!ballyOffer?.combo_id || !(activeEnergyFlavors ?? []).some((flavor) => flavor.marca === "baly")} aria-pressed={energy === "Bally"} onClick={() => setEnergy(offer, "Bally")} className={`relative flex w-full items-center justify-between rounded-xl bg-primary/10 p-3 text-left transition-colors aria-pressed:ring-1 aria-pressed:ring-primary ${energy === "Bally" ? "ring-1 ring-primary" : ""}`}><span><span className="block text-xs font-bold">Dose de Baly · ~200 ml <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] text-primary-foreground">Mais em conta</span></span><span className="mt-1 block text-xs font-black">{brl(ballyPrice)}</span></span>{energy === "Bally" && <Check className="size-4 text-primary" />}</button></div>
            <fieldset className="mt-4 space-y-2"><legend className="mb-2 text-xs font-bold">Escolha 1 gelo · obrigatório</legend><button type="button" aria-pressed={ice?.mode === "filtered"} onClick={() => selectIce(offer, { mode: "filtered" })} className={`flex w-full items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-left text-xs font-semibold aria-pressed:bg-primary/10 ${ice?.mode === "filtered" ? "ring-1 ring-primary" : ""}`}>Porção de gelo filtrado <span className="text-muted-foreground">Grátis</span></button><button type="button" aria-expanded={flavorPicker === offer.id} onClick={() => setFlavorPicker(flavorPicker === offer.id ? null : offer.id)} className={`flex w-full items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-left text-xs font-semibold ${ice?.mode === "flavored" ? "ring-1 ring-primary" : ""}`}>Gelo saborizado · 1 unidade <span>{ice?.mode === "flavored" ? ice.flavor : "Escolher sabor"}</span></button>
              {flavorPicker === offer.id && <div className="grid grid-cols-2 gap-2 rounded-xl bg-background p-2">{flavors.map((flavor) => <button key={flavor.name} type="button" aria-pressed={ice?.mode === "flavored" && ice.flavor === flavor.name} onClick={() => selectIce(offer, { mode: "flavored", flavor: flavor.name })} className="rounded-lg bg-muted px-2.5 py-2 text-left text-xs font-semibold aria-pressed:bg-primary/15">{flavor.name}</button>)}</div>}
            </fieldset>
            <div className="mt-3 min-h-10 rounded-xl bg-background px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">{energy && ice ? `Inclui 1 dose de ${drink} + ${selectedEnergyText} + ${selectedIceText}.` : "Selecione um energético e um gelo para adicionar."}</div>
            <div className="mt-auto flex items-center justify-between gap-3 pt-4"><span className="text-xl font-black tabular-nums">{brl(energy === "Bally" ? ballyPrice : redPrice)}</span><Button type="button" disabled={!canAdd} onClick={() => selectedOffer && energy && ice && addCopao(offer, selectedOffer, energy, ice)}><span className="mr-1">+</span>Adicionar</Button></div>
          </motion.article>;
        })}
        {!rows.length && !isLoading && <p className="col-span-full rounded-xl bg-card p-8 text-center text-sm text-muted-foreground">Nenhum copão disponível nesta categoria.</p>}
      </section>
    </>}
  </main>;
}
