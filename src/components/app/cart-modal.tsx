import { Link } from "@tanstack/react-router";
import { Copy, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActiveProducts } from "@/hooks/use-public-products";
import { usePublicCombos } from "@/hooks/use-public-combos";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { brl } from "@/lib/format";
import { cartKey, cartSummary, itemDetails, itemLimit } from "@/lib/cart";
import { getAvailableStock, getPriceDisplay } from "@/lib/product-utils";
import { useCart } from "./cart-context";
import { ProductImage } from "./product-image";

export function CartModal() {
  const { items, total, open, setOpen, updateQuantity, remove, clear, add } = useCart();
  const products = useActiveProducts();
  const combos = usePublicCombos();
  const settings = useStoreSettings();
  const threshold = settings.data?.free_shipping_min_order;
  const extras = products.data?.filter((p) => /gelo|carv[aã]o/i.test(p.name) && getAvailableStock(p) > 0 && !items.some((item) => item.id === p.id)).slice(0, 2) ?? [];
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col gap-0 overflow-hidden p-0">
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
                {itemDetails(item) && <p className="my-1 text-[11px] text-muted-foreground">{itemDetails(item)}</p>}
                {combo && <p className="text-[11px] text-muted-foreground">{combo.combo_items.map((part) => `${part.quantity}x ${part.product?.name ?? "Item"} (${part.temperature === "cold" ? "Gelado" : part.temperature === "ambient" ? "Natural" : "Sem temperatura"})`).join(" · ")}</p>}
                {item.quantity > limit && products.data && combos.data && <p className="text-xs text-accent-red">Estoque alterado. Reduza a quantidade ou remova o item.</p>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-bold">{brl(item.price * item.quantity)}</span><div className="flex items-center gap-2"><button aria-label={`Diminuir ${item.name}`} onClick={() => updateQuantity(item, item.quantity - 1)} className="flex size-8 items-center justify-center rounded-[8px] border"><Minus className="size-3.5" /></button><span className="text-sm tabular-nums">{item.quantity}</span><button aria-label={`Aumentar ${item.name}`} disabled={!products.data || !combos.data || item.quantity >= limit} onClick={() => updateQuantity(item, item.quantity + 1)} className="flex size-8 items-center justify-center rounded-[8px] border disabled:opacity-30"><Plus className="size-3.5" /></button><button aria-label={`Remover ${item.name}`} onClick={() => remove(item)} className="flex size-8 items-center justify-center text-accent-red"><Trash2 className="size-4" /></button></div></div>
              </div>
            </article>;
          })}
          {extras.length > 0 && <section><h3 className="mb-2 text-sm font-bold">Não esqueça dos complementos</h3><div className="space-y-2">{extras.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-[8px] border p-2"><ProductImage src={p.image_url} alt={p.name} className="size-10 shrink-0" /><div className="min-w-0 flex-1 text-xs"><p className="font-semibold">{p.name}</p>{brl(getPriceDisplay(p).price)}</div><Button size="sm" variant="outline" onClick={() => add({ id: p.id, name: p.name, price: getPriceDisplay(p).price, temperature: p.temperature_mode === "always_cold" || p.temperature_mode === "dual" && p.stock_cold > 0 ? "cold" : p.temperature_mode === "dual" ? "ambient" : "none", is_returnable: p.is_returnable })}>Adicionar</Button></div>)}</div></section>}
          <div className="flex flex-wrap justify-between gap-2"><Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(`*Nossa sacola — Vizinho*\n${cartSummary(items)}\n\nSubtotal: ${brl(total)}\nFrete calculado no checkout.`); toast.success("Resumo copiado para compartilhar!"); } catch { toast.error("Não foi possível copiar. Verifique a permissão do navegador."); } }}><Copy className="mr-2 size-4" />Copiar resumo</Button><Button variant="ghost" size="sm" onClick={clear}><Trash2 className="mr-2 size-4" />Limpar sacola</Button></div>
        </>}
      </div>
      <footer className="shrink-0 space-y-3 border-t bg-card p-4"><div className="flex justify-between font-bold"><span>Subtotal</span><span>{brl(total)}</span></div>{items.length ? <Button asChild className="w-full"><Link to="/checkout" onClick={() => setOpen(false)}>Continuar para entrega</Link></Button> : <Button onClick={() => setOpen(false)} className="w-full">Escolher produtos</Button>}</footer>
    </DialogContent>
  </Dialog>;
}
