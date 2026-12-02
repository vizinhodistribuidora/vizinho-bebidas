import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Martini, Plus, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { OfferProductModal } from "@/components/app/offer-product-modal";
import { usePublicOffers, type CatalogOffer } from "@/hooks/use-public-offers";
import { useCart } from "@/components/app/cart-context";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/copao")({
  head: () => ({ meta: [{ title: "Copão — Vizinho Distribuidora" }, { name: "description", content: "Copões de Whisky, Gin, Vodka e drinks prontos da casa." }] }),
  component: Copao,
});

const filters = ["Whisky", "Gin", "Vodka", "Copão da Casa"] as const;
type Filter = (typeof filters)[number];

function Copao() {
  const { data: offers, isLoading } = usePublicOffers();
  const { add } = useCart();
  const [filter, setFilter] = useState<Filter>("Whisky");
  const [selected, setSelected] = useState<CatalogOffer | null>(null);
  const rows = useMemo(() => (offers ?? []).filter((item) => item.categoria === filter && (filter === "Copão da Casa" ? item.tipo_item === "drink_pronto" : item.tipo_item === "copao")), [offers, filter]);

  return <main className="mx-auto min-h-screen max-w-2xl pb-32">
    <PageHeader title="Copão" subtitle="Escolha sua bebida, energético e gelo em poucos toques." />
    <nav aria-label="Filtrar Copão" className="sticky top-0 z-20 border-y border-border bg-card/95 px-4 py-3 backdrop-blur-xl"><div className="no-scrollbar flex gap-2 overflow-x-auto">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className="shrink-0 rounded-full border border-border bg-background px-4 py-2.5 text-xs font-bold text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{item}</button>)}</div></nav>
    {filter === "Copão da Casa" && <div className="mx-5 mt-4 flex gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs"><Sparkles className="size-4 shrink-0" /><p>Drinks prontos servidos com gelo. Busca Brisa acompanha Sprite 200 ml.</p></div>}
    <section className="grid gap-3 p-5 sm:grid-cols-2">{isLoading ? <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Carregando copões…</p> : rows.map((offer) => <article key={offer.id} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card"><div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Martini className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-extrabold">{offer.nome.replace(" — Copão ", " · ")}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{offer.composicao_texto}</p></div></div><div className="mt-auto flex items-center justify-between gap-3 pt-4"><span className="text-xl font-black tabular-nums">{brl(Number(offer.preco_venda))}</span><button type="button" onClick={() => setSelected(offer)} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground"><Plus className="size-4" />Escolher</button></div></article>)}{!isLoading && rows.length === 0 && <p className="col-span-full rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">Nenhum copão disponível nesta categoria.</p>}</section>
    <OfferProductModal offer={selected} onClose={() => setSelected(null)} />
  </main>;
}
