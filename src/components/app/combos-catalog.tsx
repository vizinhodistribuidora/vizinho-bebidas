import { useMemo, useState } from "react";
import { Martini, Wine } from "lucide-react";
import { usePublicOffers, type CatalogOffer } from "@/hooks/use-public-offers";
import { useActiveProducts, useCategories } from "@/hooks/use-public-products";
import { OfferProductModal } from "@/components/app/offer-product-modal";
import { brl } from "@/lib/format";

const OFFER_CATEGORIES = ["Whisky", "Gin", "Vodka"] as const;

export function CombosCatalog() {
  const { data: offers, isLoading } = usePublicOffers();
  const { data: products } = useActiveProducts();
  const { data: categories } = useCategories();
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.name]));
  const activeSpirits = (products ?? []).filter((product) => ["whisky", "gin", "vodka", "licor", "licores", "vodca"].includes(categoryNames.get(product.category_id)?.toLocaleLowerCase("pt-BR") ?? ""));
  const [selected, setSelected] = useState<CatalogOffer | null>(null);
  const offersByCategory = useMemo(() => {
    const grouped = new Map<(typeof OFFER_CATEGORIES)[number], CatalogOffer[]>();
    for (const category of OFFER_CATEGORIES) {
      const unique = new Map<string, CatalogOffer>();
      for (const offer of offers ?? []) {
        if (offer.categoria === category && offer.tipo_item === "combo") {
          unique.set(`${offer.nome}:${offer.subcategoria ?? ""}`, offer);
        }
      }
      grouped.set(category, [...unique.values()]);
    }
    return grouped;
  }, [offers]);
  const hasOffers = OFFER_CATEGORIES.some((category) => (offersByCategory.get(category)?.length ?? 0) > 0);

  return <div className="space-y-7 p-5">
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold">Garrafas disponíveis</h2>
      <p className="text-sm text-muted-foreground">Todas as garrafas ativas de Whisky, Gin, Vodka e Licor estão disponíveis para montar seu combo.</p>
      <div className="grid gap-2 sm:grid-cols-2">{activeSpirits.map((product) => <article key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"><span className="min-w-0"><span className="block text-sm font-bold">{product.name}</span>{product.volume_label && <span className="text-xs text-muted-foreground">{product.volume_label}</span>}</span><span className="shrink-0 text-sm font-extrabold tabular-nums">{brl(product.price)}</span></article>)}</div>
    </section>
    {isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando combos…</p> : OFFER_CATEGORIES.map((category) => {
      const rows = offersByCategory.get(category) ?? [];
      if (!rows.length) return null;
      const Icon = category === "Gin" ? Martini : Wine;
      return <section key={category}>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Icon className="size-5 text-primary" />{category}</h2>
        <div className="grid gap-3 sm:grid-cols-2">{rows.map((offer) => <article key={offer.id} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card">
          <h3 className="font-extrabold">{offer.nome}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{offer.composicao_texto}</p>
          <div className="mt-auto flex items-end justify-between gap-3 pt-4">
            <span className="text-xl font-black tabular-nums">{brl(Number(offer.preco_venda))}</span>
            <button type="button" disabled={!offer.combo_id} onClick={() => setSelected(offer)} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50">Escolher opções</button>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{offer.subcategoria === "Red Bull / Monster" ? "5 latas de energético" : "1 energético Bally 2L"} + gelo à escolha · preço fechado</p>
        </article>)}</div>
      </section>;
    })}
    {!isLoading && !hasOffers && <p className="rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">Nenhum combo disponível no momento.</p>}
    <OfferProductModal offer={selected} onClose={() => setSelected(null)} />
  </div>;
}
