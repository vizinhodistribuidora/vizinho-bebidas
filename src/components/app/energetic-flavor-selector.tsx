import { motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { useEnergeticoSabores, type EnergeticoBrand } from "@/hooks/use-energetico-sabores";

export function energeticBrandForName(name: string): EnergeticoBrand | null {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (normalized.includes("bally") || normalized.includes("baly")) return "baly";
  if (normalized.includes("monster")) return "monster";
  if (normalized.includes("red bull")) return "red_bull";
  return null;
}

export function EnergeticFlavorSelector({ brand, quantities, onChange, total = 1 }: {
  brand: EnergeticoBrand;
  quantities: Record<string, number>;
  onChange: (quantities: Record<string, number>) => void;
  total?: number;
}) {
  const { data: flavors = [] } = useEnergeticoSabores();
  const options = flavors.filter((flavor) => flavor.marca === brand);
  const activeNames = new Set(options.map((option) => option.sabor));
  const visibleQuantities = Object.fromEntries(Object.entries(quantities).filter(([name]) => activeNames.has(name)));
  const selectedCount = Object.values(visibleQuantities).reduce((sum, quantity) => sum + quantity, 0);

  const update = (name: string, next: number) => {
    const updated = { ...visibleQuantities };
    if (next > 0) updated[name] = next;
    else delete updated[name];
    onChange(updated);
  };

  return <motion.div layout transition={{ type: "spring", stiffness: 400, damping: 30 }} className="space-y-2 rounded-xl bg-background/70 p-3">
    <p className="text-xs font-semibold text-muted-foreground">Escolha {total === 1 ? "o sabor" : `${total} sabores`}{selectedCount ? ` · ${selectedCount}/${total}` : ""}</p>
    {options.map((option) => {
      const quantity = visibleQuantities[option.sabor] ?? 0;
      return <motion.div layout key={option.id} className="flex min-h-9 items-center gap-2">
        <span className="min-w-0 flex-1 text-xs">{option.sabor}</span>
        <button type="button" aria-label={`Diminuir ${option.sabor}`} disabled={quantity === 0} onClick={() => update(option.sabor, quantity - 1)} className="grid size-7 place-items-center rounded-full bg-muted disabled:opacity-30"><Minus className="size-3" /></button>
        <span className="w-4 text-center text-xs font-bold tabular-nums">{quantity}</span>
        <button type="button" aria-label={`Adicionar ${option.sabor}`} disabled={selectedCount >= total} onClick={() => update(option.sabor, quantity + 1)} className="grid size-7 place-items-center rounded-full bg-muted disabled:opacity-30"><Plus className="size-3" /></button>
      </motion.div>;
    })}
    {!options.length && <p className="text-xs text-muted-foreground">Nenhum sabor ativo no momento.</p>}
  </motion.div>;
}
