import { useEffect, useState } from "react";
import { Minus, Plus, Snowflake, ThermometerSun, X, ChevronLeft, Heart } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { brl, products, type Product } from "@/data/mock";
import { useCart } from "./cart-context";
import { Tag } from "./product-card";

const addOns = [
  { id: "ice", label: "Adicionar gelo", detail: "Gelo filtrado · 2kg", price: 8.9 },
  { id: "snack", label: "Adicionar petisco", detail: "Batata chips · 120g", price: 9.9 },
];

export function ProductModal({ product, onClose, onSelect }: { product: Product | null; onClose: () => void; onSelect: (p: Product) => void }) {
  const [qty, setQty] = useState(1);
  const [temp, setTemp] = useState<"Gelada" | "Natural">("Gelada");
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [favorite, setFavorite] = useState(false);
  const { add } = useCart();
  const pairs = product ? products.filter((p) => p.id !== product.id && p.category !== product.category).slice(0, 4) : [];
  const addOnTotal = addOns.reduce((total, item) => total + (selectedAddOns.includes(item.id) ? item.price : 0), 0);
  const subtotal = product ? (product.price + addOnTotal) * qty : 0;
  const reset = () => { setQty(1); setTemp("Gelada"); setSelectedAddOns([]); setFavorite(false); };

  useEffect(() => { if (!product) reset(); }, [product]);

  return (
    <Dialog open={!!product} onOpenChange={(open) => { if (!open) { onClose(); reset(); } }}>
      <DialogContent className="max-h-[94dvh] w-[calc(100%-1rem)] max-w-lg gap-0 overflow-hidden rounded-[10px] border-border bg-card p-0 shadow-float [&>button]:hidden">
        {product && <>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-28">
            <div className="relative h-64 bg-background sm:h-72">
              <img src={product.image} alt={product.name} className="size-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-card to-transparent" />
              <DialogClose aria-label="Voltar" className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-[8px] border border-border bg-card/95 text-foreground shadow-float"><ChevronLeft className="size-5" /></DialogClose>
              <button type="button" aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} aria-pressed={favorite} onClick={() => setFavorite((value) => !value)} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-[8px] border border-border bg-card/95 text-foreground shadow-float"><Heart className={`size-5 ${favorite ? "fill-accent-red text-accent-red" : ""}`} /></button>
              <span className="absolute bottom-4 left-5 rounded-[6px] bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground">{product.oldPrice ? "Oferta especial" : "Pronto para pedir"}</span>
            </div>
            <div className="space-y-5 p-5">
              <div>
                <div className="mb-2 flex flex-wrap gap-1">{product.tags.map((tag) => <Tag key={tag} tag={tag} />)}</div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><DialogTitle className="text-xl font-extrabold leading-tight text-foreground">{product.name}</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">{product.description}</DialogDescription></div>
                  <div className="shrink-0 text-right"><p className="text-xl font-extrabold text-foreground">{brl(product.price)}</p>{product.oldPrice && <p className="text-xs text-muted-foreground line-through">{brl(product.oldPrice)}</p>}</div>
                </div>
              </div>
              <section>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Como prefere?</p>
                <div className="grid grid-cols-2 gap-2">{(["Gelada", "Natural"] as const).map((temperature) => { const Icon = temperature === "Gelada" ? Snowflake : ThermometerSun; return <button key={temperature} type="button" onClick={() => setTemp(temperature)} aria-pressed={temp === temperature} className="flex items-center justify-center gap-2 rounded-[8px] border border-border bg-background py-3 text-sm font-bold text-muted-foreground transition aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Icon className="size-4" />{temperature}</button>; })}</div>
              </section>
              <section>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Deixe seu pedido ainda melhor</p>
                <div className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-background">{addOns.map((item) => { const checked = selectedAddOns.includes(item.id); return <label key={item.id} className="flex cursor-pointer items-center gap-3 p-3.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-primary/20 text-primary-foreground"><Plus className="size-4 text-foreground" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-foreground">{item.label}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span><span className="mr-1 text-xs font-bold text-foreground">+{brl(item.price)}</span><Switch checked={checked} onCheckedChange={(next) => setSelectedAddOns((current) => next ? [...current, item.id] : current.filter((id) => id !== item.id))} aria-label={item.label} /></label>; })}</div>
              </section>
              {!!pairs.length && <section><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Combina com isso</p><div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">{pairs.map((item) => <button key={item.id} type="button" onClick={() => onSelect(item)} className="w-28 shrink-0 rounded-[10px] border border-border bg-background p-2 text-left shadow-card"><img src={item.image} alt={item.name} loading="lazy" className="aspect-square w-full rounded-[8px] object-cover" /><p className="mt-1.5 truncate text-xs font-semibold text-foreground">{item.name}</p><p className="text-xs font-bold text-foreground">{brl(item.price)}</p></button>)}</div></section>}
            </div>
          </div>
          <footer className="absolute inset-x-0 bottom-0 border-t border-border bg-card/95 p-3 shadow-float backdrop-blur-xl">
            <div className="mx-auto flex max-w-lg items-center gap-3">
              <div className="flex h-12 shrink-0 items-center gap-1 rounded-[8px] border border-border bg-background p-1"><button type="button" aria-label="Diminuir quantidade" onClick={() => setQty((value) => Math.max(1, value - 1))} className="flex size-9 items-center justify-center rounded-[8px] text-foreground hover:bg-accent"><Minus className="size-4" /></button><span className="w-6 text-center text-sm font-extrabold text-foreground">{qty}</span><button type="button" aria-label="Aumentar quantidade" onClick={() => setQty((value) => value + 1)} className="flex size-9 items-center justify-center rounded-[8px] text-foreground hover:bg-accent"><Plus className="size-4" /></button></div>
              <button type="button" onClick={() => { add(product.price + addOnTotal, qty); onClose(); reset(); }} className="flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-[8px] bg-primary px-4 font-extrabold text-primary-foreground shadow-card transition hover:brightness-95"><span className="truncate text-sm">Adicionar à sacola</span><span className="shrink-0 text-sm">{brl(subtotal)}</span></button>
            </div>
          </footer>
        </>}
      </DialogContent>
    </Dialog>
  );
}
