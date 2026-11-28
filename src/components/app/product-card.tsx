import { useState } from "react";
import { Heart, Plus, Snowflake, Recycle } from "lucide-react";
import { brl, type Product } from "@/data/mock";

export function Tag({ tag }: { tag: string }) {
  const Icon = tag === "Gelada" ? Snowflake : Recycle;
  return <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"><Icon className="size-3" /> {tag}</span>;
}

export function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const [favorite, setFavorite] = useState(false);
  return (
    <article className="group relative grid w-full grid-cols-[minmax(0,1fr)_104px] gap-3 rounded-[10px] border border-border bg-card p-3 text-left shadow-card transition hover:border-primary/60 hover:shadow-float">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <div className="mb-1.5 flex flex-wrap gap-1">
          {product.tags.map((tag) => <Tag key={tag} tag={tag} />)}
          {product.oldPrice && <span className="inline-flex items-center rounded-[6px] bg-accent-red px-2 py-0.5 text-[10px] font-bold text-accent-red-foreground">Destaque</span>}
        </div>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-3">
          <span className="text-base font-extrabold text-foreground">{brl(product.price)}</span>
          {product.oldPrice && <span className="text-xs text-muted-foreground line-through">{brl(product.oldPrice)}</span>}
        </div>
      </button>
      <div className="relative min-h-[124px] overflow-hidden rounded-[8px] bg-background">
        <button type="button" onClick={onOpen} aria-label={`Ver ${product.name}`} className="size-full min-h-[124px]">
          <img src={product.image} alt={product.name} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
        </button>
        <button type="button" aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} aria-pressed={favorite} onClick={() => setFavorite((value) => !value)} className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-[8px] border border-border/80 bg-card/95 text-foreground shadow-card backdrop-blur-sm">
          <Heart className={`size-4 ${favorite ? "fill-accent-red text-accent-red" : ""}`} />
        </button>
        <button type="button" aria-label={`Adicionar ${product.name}`} onClick={onOpen} className="absolute bottom-1.5 right-1.5 flex size-9 items-center justify-center rounded-[8px] bg-primary text-primary-foreground shadow-card transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark"><Plus className="size-5" /></button>
      </div>
    </article>
  );
}
