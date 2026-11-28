import { createFileRoute } from "@tanstack/react-router";
import { ComboCard } from "@/components/app/combo-card";
import { PageHeader } from "@/components/app/page-header";
import { usePublicCombos } from "@/hooks/use-public-combos";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/combos")({
  head: () => ({
    meta: [
      { title: "Combos Perfeitos — Vizinho Distribuidora" },
      { name: "description", content: "Kits prontos de bebidas e conveniência com preço especial." },
      { property: "og:title", content: "Vizinho Distribuidora — Combos Perfeitos" },
      { property: "og:description", content: "Kits prontos de bebidas e conveniência com preço especial." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Combos,
});

function Combos() {
  const { data: combos, isLoading } = usePublicCombos();
  const perfectCombos = (combos ?? []).filter((c) => c.show_in_perfect_combos);

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <PageHeader title="Combos Perfeitos" subtitle="Montamos o kit, você só curte." />
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-[10px]" />)
        ) : perfectCombos.length === 0 ? (
          <div className="col-span-full rounded-[10px] border border-border bg-card px-5 py-10 text-center shadow-card">
            <Sparkles className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 font-bold text-foreground">Nenhum combo disponível</p>
            <p className="mt-1 text-sm text-muted-foreground">Volte em breve para conferir nossas ofertas.</p>
          </div>
        ) : (
          perfectCombos.map((c) => <ComboCard key={c.id} combo={c} />)
        )}
      </div>
    </main>
  );
}