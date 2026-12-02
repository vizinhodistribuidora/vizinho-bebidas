import { useState } from "react";
import { Martini, Plus, Wine } from "lucide-react";
import { usePublicOffers, type CatalogOffer } from "@/hooks/use-public-offers";
import { useCart } from "@/components/app/cart-context";
import { OfferProductModal } from "@/components/app/offer-product-modal";
import { brl } from "@/lib/format";

export function CombosCatalog() {
  const { data: offers, isLoading } = usePublicOffers();
  const [selected, setSelected] = useState<CatalogOffer | null>(null);
  const categories = ["Whisky", "Gin", "Vodka"] as const;
  return <div className="space-y-6 p-5">{isLoading ? <p className="text-sm text-muted-foreground">Carregando combos…</p> : categories.map((category) => {
    const rows = (offers ?? []).filter((offer) => offer.categoria === category && offer.tipo_item === "combo");
    if (!rows.length) return null;
    const Icon = category === "Gin" ? Martini : Wine;
    return <section key={category}><h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Icon className="size-5" />{category}</h2><div className="grid gap-3 sm:grid-cols-2">{rows.map((offer) => <ComboOfferCard key={offer.id} offer={offer} onChoose={() => setSelected(offer)} />)}</div></section>;
  })}<OfferProductModal offer={selected} onClose={() => setSelected(null)} /></div>;
}

function ComboOfferCard({ offer, onChoose }: { offer: CatalogOffer; onChoose: () => void }) {
  const { add } = useCart();
  const isCanCombo = offer.subcategoria === "Red Bull / Monster";
  return <article className="rounded-2xl border border-border bg-card p-4 shadow-card"><h3 className="font-extrabold">{offer.nome}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{offer.composicao_texto}</p><p className="mt-3 text-xl font-black">{brl(Number(offer.preco_venda))}</p><div className="mt-3 flex gap-2"><button type="button" onClick={onChoose} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-bold">Escolher energético e gelo</button><button type="button" disabled={!offer.combo_id} aria-label="Adicionar combo direto" onClick={() => offer.combo_id && add({ id: offer.combo_id, name: offer.nome, price: Number(offer.preco_venda) })} className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50"><Plus className="size-4" /></button></div><p className="mt-2 text-[11px] text-muted-foreground">{isCanCombo ? "5 latas Red Bull ou Monster" : "1 Bally 2L"} + gelo à escolha · preço fechado do combo</p></article>;
}
