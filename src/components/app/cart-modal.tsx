import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActiveProducts, useCategories } from "@/hooks/use-public-products";
import { usePublicCombos } from "@/hooks/use-public-combos";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { useEnergeticoSabores } from "@/hooks/use-energetico-sabores";
import { energeticBrandForName, EnergeticFlavorSelector } from "./energetic-flavor-selector";
import { brl } from "@/lib/format";
import { cartKey, itemDetails, itemLimit } from "@/lib/cart";
import { getAvailableStock, getPriceDisplay } from "@/lib/product-utils";
import { useCart } from "./cart-context";
import { ProductImage } from "./product-image";

const complementaryCategories: Record<string, string[]> = {
  "cerveja-latao": ["gelo-e-carvao", "refrigerante", "energetico"],
  "cerveja-garrafa": ["gelo-e-carvao", "refrigerante", "energetico"],
  whisky: ["refrigerante", "gelo-e-carvao", "energetico"],
  gin: ["energetico", "refrigerante", "gelo-e-carvao"],
  vodka: ["energetico", "refrigerante", "gelo-e-carvao"],
  cachaca: ["refrigerante", "gelo-e-carvao", "energetico"],
  licor: ["gelo-e-carvao", "refrigerante", "cerveja-latao"],
  vinho: ["gelo-e-carvao", "refrigerante", "cerveja-latao"],
  refrigerante: ["gelo-e-carvao", "cerveja-latao", "energetico"],
  energetico: ["cerveja-latao", "gelo-e-carvao", "refrigerante"],
  "gelo-e-carvao": ["cerveja-latao", "refrigerante", "energetico"],
};

export function CartModal() {
  const { items, total, open, setOpen, updateQuantity, remove, removeCombo, clear, add } = useCart();
  const products = useActiveProducts();
  const categories = useCategories();
  const combos = usePublicCombos();
  const settings = useStoreSettings();
  const { data: energyFlavors = [] } = useEnergeticoSabores();
  const [upsellFlavors, setUpsellFlavors] = useState<Record<string, string>>({});
  const threshold = settings.data?.free_shipping_min_order;
  const categoryById = new Map((categories.data ?? []).map((category) => [category.id, category]));
  const cartCategories = new Set<string>();
  for (const item of items) {
    const product = products.data?.find((row) => row.id === item.id);
    if (product) cartCategories.add(categoryById.get(product.category_id)?.slug ?? "");
    const combo = combos.data?.find((row) => row.id === item.id);
    for (const part of combo?.combo_items ?? []) {
      const partProduct = products.data?.find((row) => row.id === part.product_id);
      if (partProduct) cartCategories.add(categoryById.get(partProduct.category_id)?.slug ?? "");
    }
  }
  const preferredSlugs = [...new Set([...cartCategories].flatMap((slug) => complementaryCategories[slug] ?? []))];
  const otherSlugs = (categories.data ?? []).map((category) => category.slug).filter((slug) => !cartCategories.has(slug) && !preferredSlugs.includes(slug));
  const rankedSlugs = [...preferredSlugs, ...otherSlugs].filter((slug) => !cartCategories.has(slug));
  const suggestions = rankedSlugs.flatMap((slug) => {
    const category = categories.data?.find((row) => row.slug === slug);
    if (!category) return [];
    const inCategory = products.data?.filter((product) => {
      if (product.category_id !== category.id || getAvailableStock(product) <= 0 || items.some((item) => item.id === product.id)) return false;
      if (product.flavor_mode !== "multiple") return true;
      const brand = energeticBrandForName(product.name);
      return brand
        ? energyFlavors.some((flavor) => flavor.marca === brand)
        : product.flavors.some((flavor) => flavor.available);
    }).slice(0, 2) ?? [];
    return inCategory.length ? [{ category, products: inCategory }] : [];
  }).slice(0, 2);

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col gap-0 overflow-hidden">
      <header className="border-b p-5 pr-12"><DialogTitle className="flex items-center gap-2"><ShoppingBag className="size-5" />Sua sacola</DialogTitle><DialogDescription className="mt-1">Confira os itens antes de continuar.</DialogDescription></header>
      <div className="min-h-0 space-y-4 overflow-y-auto overflow-x-hidden p-4">
        {!items.length ? <p className="py-8 text-center text-sm text-muted-foreground">Sua sacola está vazia. Que tal escolher uma bebida?</p> : <>
          {threshold != null && threshold > 0 && <div className="rounded-[8px] border bg-background p-3"><p className="mb-2 text-xs font-semibold">{total >= threshold ? "Você atingiu o valor para frete grátis!" : `Faltam ${brl(threshold - total)} para frete grátis`}</p><div role="progressbar" aria-label="Progresso para frete grátis" aria-valuenow={Math.min(100, Math.round(total / threshold * 100))} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-secondary"><div style={{ width: `${Math.min(100, total / threshold * 100)}%` }} className="h-full bg-primary transition-all" /></div><p className="mt-1 text-[11px] text-muted-foreground">Válido dentro da área de entrega.</p></div>}
          {items.map((item) => {
            const product = products.data?.find((p) => p.id === item.id);
            const combo = combos.data?.find((c) => c.id === item.id);
            const limit = itemLimit(item, items, products.data ?? [], combos.data ?? []);
            return <article key={cartKey(item)} className="flex gap-3 rounded-[10px] border bg-card p-3 shadow-card">
              <ProductImage src={product?.image_url ?? combo?.image_url} alt={item.name} className="size-16 shrink-0" />
              <div className="min-w-0 flex-1"><h3 className="text-sm font-bold">{item.name}</h3>{product?.volume_label && <p className="text-xs text-muted-foreground">{product.volume_label}</p>}
                {item.offer_choice && <p className="my-1 text-[11px] font-semibold text-muted-foreground">Opções: {item.offer_choice}</p>}
                {itemDetails(item) && <p className="my-1 text-[11px] text-muted-foreground">{itemDetails(item)}</p>}
                {item.combo_group && <p className="my-1 text-[11px] font-semibold text-muted-foreground">Parte do combo montado.</p>}
                {combo && <p className="text-[11px] text-muted-foreground">{combo.combo_items.map((part) => `${part.quantity}x ${part.product?.name ?? "Item"} (${part.temperature === "cold" ? "Gelado" : part.temperature === "ambient" ? "Natural" : "Sem temperatura"})`).join(" · ")}</p>}
                {item.quantity > limit && products.data && combos.data && <p className="text-xs text-accent-red">Estoque alterado. Reduza a quantidade ou remova o item.</p>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-extrabold tabular-nums">{brl(item.price * item.quantity)}</span><div className="flex items-center gap-2">{!item.combo_group && <><button aria-label={`Diminuir ${item.name}`} onClick={() => updateQuantity(item, item.quantity - 1)} className="flex size-8 items-center justify-center rounded-[8px] border"><Minus className="size-3.5" /></button><span className="text-sm tabular-nums">{item.quantity}</span><button aria-label={`Aumentar ${item.name}`} disabled={!products.data || !combos.data || item.quantity >= limit} onClick={() => updateQuantity(item, item.quantity + 1)} className="flex size-8 items-center justify-center rounded-[8px] border disabled:opacity-30"><Plus className="size-3.5" /></button></>}<button aria-label={item.combo_group ? "Remover combo montado" : `Remover ${item.name}`} onClick={() => item.combo_group ? removeCombo(item.combo_group) : remove(item)} className="flex size-8 items-center justify-center text-accent-red"><Trash2 className="size-4" /></button></div></div>
              </div>
            </article>;
          })}
          {suggestions.length > 0 && <section className="space-y-3"><h3 className="text-sm font-bold">Combine com seu pedido</h3>{suggestions.map(({ category, products: options }) => <div key={category.id}><p className="mb-1.5 text-xs font-semibold text-muted-foreground">{category.name}</p><div className="space-y-2">{options.map((product) => {
            const price = getPriceDisplay(product).price;
            const temperature = product.temperature_mode === "always_cold" || product.temperature_mode === "dual" && product.stock_cold > 0 ? "cold" : product.temperature_mode === "dual" ? "ambient" : "none";
            const deposit = product.is_returnable ? product.bottle_deposit_price ?? 0 : 0;
            const brand = energeticBrandForName(product.name);
            const selectedFlavor = upsellFlavors[product.id] ?? "";
            const options = product.flavor_mode === "multiple"
              ? brand ? energyFlavors.filter((flavor) => flavor.marca === brand).map((flavor) => flavor.sabor) : product.flavors.filter((flavor) => flavor.available).map((flavor) => flavor.name)
              : [];
            return <div key={product.id} className="rounded-[8px] border bg-card p-2">
              <div className="flex items-center gap-3"><ProductImage src={product.image_url} alt={product.name} className="size-10 shrink-0" /><div className="min-w-0 flex-1 text-xs"><p className="font-semibold">{product.name}</p>{brl(price + deposit)}{deposit > 0 && <span className="block text-[10px] text-muted-foreground">Com casco</span>}</div><Button size="sm" variant="outline" disabled={product.flavor_mode === "multiple" && !options.includes(selectedFlavor)} onClick={() => add({ id: product.id, name: product.name, price: price + deposit, temperature, is_returnable: product.is_returnable, has_bottle: !product.is_returnable, ...(selectedFlavor ? { flavor: selectedFlavor } : {}) })}>Adicionar</Button></div>
              {product.flavor_mode === "multiple" && (brand ? <EnergeticFlavorSelector brand={brand} quantities={selectedFlavor ? { [selectedFlavor]: 1 } : {}} onChange={(next) => setUpsellFlavors((current) => ({ ...current, [product.id]: Object.keys(next)[0] ?? "" }))} /> : <div className="mt-2 grid grid-cols-2 gap-2">{options.map((flavor) => <button key={flavor} type="button" aria-pressed={selectedFlavor === flavor} onClick={() => setUpsellFlavors((current) => ({ ...current, [product.id]: flavor }))} className={`rounded-lg border px-2 py-1.5 text-left text-xs ${selectedFlavor === flavor ? "border-primary bg-primary/10" : "border-border"}`}>{flavor}</button>)}</div>)}
            </div>;
          })}</div></div>)}</section>}
          <div className="flex justify-end"><Button variant="ghost" size="sm" onClick={clear}><Trash2 className="mr-2 size-4" />Limpar sacola</Button></div>
        </>}
      </div>
      <footer className="shrink-0 space-y-3 border-t bg-card p-4"><div className="flex justify-between font-bold"><span>Subtotal</span><span className="font-extrabold tabular-nums">{brl(total)}</span></div>{items.length ? <Button asChild className="w-full"><Link to="/checkout" onClick={() => setOpen(false)}>Continuar para entrega</Link></Button> : <Button onClick={() => setOpen(false)} className="w-full">Escolher produtos</Button>}</footer>
    </DialogContent>
  </Dialog>;
}
