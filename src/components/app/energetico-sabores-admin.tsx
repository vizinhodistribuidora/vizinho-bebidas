import { motion } from "framer-motion";
import { useMemo } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useAdminEnergeticoSabores, useToggleEnergeticoSabor, type EnergeticoBrand } from "@/hooks/use-energetico-sabores";

const BRANDS: { id: EnergeticoBrand; label: string; detail: string }[] = [
  { id: "baly", label: "Baly", detail: "Garrafa 2L / dose" },
  { id: "monster", label: "Monster", detail: "Lata 473 ml" },
  { id: "red_bull", label: "Red Bull", detail: "Lata 250 ml" },
];

export function EnergeticoSaboresAdmin() {
  const { data: flavors, isLoading, isError, refetch } = useAdminEnergeticoSabores();
  const toggleFlavor = useToggleEnergeticoSabor();
  const grouped = useMemo(() => new Map(BRANDS.map((brand) => [brand.id, (flavors ?? []).filter((flavor) => flavor.marca === brand.id)])), [flavors]);

  if (isLoading) return <p className="rounded-2xl bg-card p-5 text-sm text-muted-foreground">Carregando sabores…</p>;
  if (isError) return <div className="rounded-2xl bg-card p-5 text-sm"><p className="font-semibold">Não foi possível carregar o cadastro de sabores.</p><button type="button" onClick={() => void refetch()} className="mt-2 text-primary">Tentar novamente</button></div>;

  return <section className="space-y-4">
    <header><h2 className="text-lg font-extrabold">Sabores de Energéticos</h2><p className="mt-1 text-xs text-muted-foreground">Oculte sabores sem estoque. Os clientes verão somente as opções ativas.</p></header>
    {BRANDS.map((brand) => <section key={brand.id} className="rounded-2xl bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3"><h3 className="font-bold">{brand.label}</h3><span className="text-[11px] text-muted-foreground">{brand.detail}</span></div>
      <div className="divide-y divide-border/50">
        {(grouped.get(brand.id) ?? []).map((flavor) => <motion.label layout key={flavor.id} transition={{ type: "spring", stiffness: 420, damping: 32 }} className="flex min-h-11 items-center justify-between gap-3 py-2">
          <span className={`text-sm transition-opacity ${flavor.ativo ? "text-foreground" : "text-muted-foreground"}`}>{flavor.sabor}</span>
          <span className="flex shrink-0 items-center gap-2"><span className={`text-[10px] font-semibold ${flavor.ativo ? "text-primary" : "text-muted-foreground"}`}>{flavor.ativo ? "Ativo" : "Oculto"}</span><Switch checked={flavor.ativo} aria-label={`${flavor.ativo ? "Ocultar" : "Ativar"} ${flavor.sabor} de ${brand.label}`} disabled={toggleFlavor.isPending} onCheckedChange={(ativo) => toggleFlavor.mutate({ id: flavor.id, ativo }, { onError: () => toast.error("Não foi possível atualizar a disponibilidade do sabor.") })} /></span>
        </motion.label>)}
      </div>
    </section>)}
  </section>;
}
