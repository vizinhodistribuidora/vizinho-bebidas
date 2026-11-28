import { ArrowRight, Sparkles } from "lucide-react";
import { brl } from "@/lib/format";
import type { Combo } from "@/data/combos";

export function ComboCard({ combo, className = "" }: { combo: Combo; className?: string }) {
  return (
    <article className={`relative grid min-h-[172px] grid-cols-[minmax(0,1fr)_42%] overflow-hidden rounded-[10px] border border-border bg-card shadow-card ${className}`}>
      <div className="flex min-w-0 flex-col p-4">
        {combo.tag && <span className="mb-2 flex w-fit items-center gap-1 rounded-[6px] bg-accent-red px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-accent-red-foreground"><Sparkles className="size-3" /> {combo.tag}</span>}
        <h3 className="text-base font-extrabold leading-tight text-foreground">{combo.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{combo.items}</p>
        <div className="mt-auto pt-3">
          <span className="text-[10px] font-semibold text-muted-foreground">Economize {brl(combo.oldPrice - combo.price)}</span>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="text-lg font-extrabold text-foreground">{brl(combo.price)}</span>
            <button type="button" className="flex items-center gap-1 rounded-[8px] bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition hover:brightness-95">Quero <ArrowRight className="size-3.5" /></button>
          </div>
        </div>
      </div>
      <div className="relative min-h-full overflow-hidden bg-background">
        <img src={combo.image} alt={combo.name} loading="lazy" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-card to-transparent" />
        <span className="absolute bottom-3 right-3 rounded-[6px] bg-primary px-2 py-1 text-[10px] font-extrabold text-primary-foreground">COMBO</span>
      </div>
    </article>
  );
}
