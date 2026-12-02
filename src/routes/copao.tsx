import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Martini, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { OfferProductModal } from "@/components/app/offer-product-modal";
import { useCart } from "@/components/app/cart-context";
import { usePublicOffers, type CatalogOffer } from "@/hooks/use-public-offers";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/copao")({
  head: () => ({ meta: [{ title: "Copão — Vizinho Distribuidora" }, { name: "description", content: "Copões de Whisky, Gin, Vodka e drinks prontos da casa." }] }),
  component: Copao,
});

const filters = ["Todos", "Whisky", "Gin", "Vodka", "Copão da Casa"] as const;
type Filter = (typeof filters)[number];
const houseRecipes: Record<string, { price: number; composition: string }> = {
  "skol beats": { price: 12, composition: "1 lata ou 1 long neck + gelo." },
  "xeque mate": { price: 18, composition: "1 lata ou 1 long neck + gelo." },
  "busca brisa": { price: 20, composition: "1 dose de Busca Brisa + gelo + 1 pitulinha de Sprite 200 ml." },
};

function Copao() {
  const { data: offers, isLoading } = usePublicOffers();
  const { add, setOpen } = useCart();
  const [filter, setFilter] = useState<Filter>("Todos");
  const [selected, setSelected] = useState<CatalogOffer | null>(null);
  const rows = useMemo(() => (offers ?? []).filter((item) =>
    item.tipo_item === "copao" && item.preco_venda !== null && Number.isFinite(Number(item.preco_venda)) &&
    (filter === "Todos" || ["Whisky", "Gin", "Vodka"].includes(filter) && item.categoria === filter),
  ), [offers, filter]);
  const houseRows = useMemo(() => (offers ?? []).filter((offer) => offer.tipo_item === "drink_pronto" && offer.categoria === "Copão da Casa" && houseRecipes[offer.nome.trim().toLocaleLowerCase("pt-BR")]), [offers]);

  const addCopao = (offer: CatalogOffer, energy: string) => {
    if (!offer.combo_id) return;
    const energyChoice = offer.subcategoria === "Bally (1 dose)" ? "Bally — 1 dose retirada da garrafa de 2L" : `${energy} — 1 lata`;
    if (add({ id: offer.combo_id, name: offer.nome, price: Number(offer.preco_venda), offer_choice: `${energyChoice} + gelo` })) {
      toast.success("Copão adicionado à sacola.");
      setOpen(true);
    }
  };

  const addHouse = (offer: CatalogOffer) => {
    if (!offer.combo_id) return;
    const recipe = houseRecipes[offer.nome.trim().toLocaleLowerCase("pt-BR")];
    if (add({ id: offer.combo_id, name: offer.nome, price: recipe.price, offer_choice: recipe.composition })) {
      toast.success("Copão da casa adicionado à sacola.");
      setOpen(true);
    }
  };

  const showHouse = filter === "Todos" || filter === "Copão da Casa";
  return <main className="mx-auto min-h-screen max-w-2xl pb-32">
    <PageHeader title="Copão" subtitle="Escolha sua bebida, energético e gelo em poucos toques." />
    <nav aria-label="Filtrar Copão" className="sticky top-0 z-20 border-y border-border bg-card/95 px-4 py-3 backdrop-blur-xl"><div className="no-scrollbar flex gap-2 overflow-x-auto">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className="shrink-0 rounded-full border border-border bg-background px-4 py-2.5 text-xs font-bold text-muted-foreground transition-colors aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{item}</button>)}</div></nav>
    {showHouse && <div className="mx-5 mt-4 flex gap-2 rounded-xl bg-primary/10 p-3 text-xs"><Sparkles className="size-4 shrink-0 text-primary" /><p>Copão da Casa: Skol Beats R$ 12, Xeque Mate R$ 18 e Busca Brisa R$ 20. Todos servidos com gelo; Busca Brisa acompanha Sprite 200 ml.</p></div>}
    <section className="grid gap-3 p-5 sm:grid-cols-2">
      {isLoading ? <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Carregando copões…</p> : <>
        {rows.map((offer) => <article key={offer.id} className="flex flex-col rounded-2xl bg-card p-4 shadow-card"><div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Martini className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-extrabold">{offer.nome.replace(" — Copão ", " · ")}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{offer.composicao_texto}</p></div></div><div className="mt-auto flex items-center justify-between gap-3 pt-4"><span className="text-xl font-black tabular-nums">{brl(Number(offer.preco_venda))}</span><button type="button" disabled={!offer.combo_id} onClick={() => setSelected(offer)} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50">Opções</button></div><div className="mt-3 grid grid-cols-2 gap-2">{(offer.subcategoria === "Bally (1 dose)" ? ["Bally"] : ["Red Bull", "Monster"]).map((energy) => <button key={energy} type="button" disabled={!offer.combo_id} onClick={() => addCopao(offer, energy)} className="inline-flex items-center justify-center gap-1 rounded-xl bg-muted px-3 py-2.5 text-xs font-bold transition-transform active:scale-[0.98] disabled:opacity-50"><Plus className="size-3.5" />{energy}{energy === "Bally" ? " · 1 dose" : ""}</button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Adição rápida inclui 1 dose da bebida, energético e gelo. Bally: somente 1 dose, não a garrafa de 2L.</p></article>)}
        {showHouse && houseRows.map((offer) => { const recipe = houseRecipes[offer.nome.trim().toLocaleLowerCase("pt-BR")]; return <article key={offer.id} className="flex flex-col rounded-2xl bg-card p-4 shadow-card"><div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Sparkles className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-extrabold">{offer.nome}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{recipe.composition}</p></div></div><div className="mt-auto flex items-center justify-between gap-3 pt-4"><span className="text-xl font-black tabular-nums">{brl(recipe.price)}</span><button type="button" disabled={!offer.combo_id} onClick={() => addHouse(offer)} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50"><Plus className="size-3.5" />Adicionar</button></div></article>; })}
        {rows.length === 0 && !showHouse && <p className="col-span-full rounded-xl bg-card p-8 text-center text-sm text-muted-foreground">Nenhum copão disponível nesta categoria.</p>}
      </>}
    </section>
    <OfferProductModal offer={selected} onClose={() => setSelected(null)} />
  </main>;
}
