import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { ProductCard } from "@/components/app/product-card";
import { ProductModal } from "@/components/app/product-modal";
import { ProductImage } from "@/components/app/product-image";
import { PageHeader } from "@/components/app/page-header";
import { useActiveProducts, type Product } from "@/hooks/use-public-products";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/novidades")({
  head: () => ({
    meta: [
      { title: "Novidades — Vizinho Distribuidora" },
      { name: "description", content: "Os lançamentos que acabaram de chegar na geladeira." },
      { property: "og:title", content: "Novidades — Vizinho Distribuidora" },
      { property: "og:description", content: "Os lançamentos que acabaram de chegar na geladeira." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Novidades,
});

function Novidades() {
  const [selected, setSelected] = useState<Product | null>(null);
  const { data: products, isLoading } = useActiveProducts();

  const first = (products ?? [])[0];
  const rest = (products ?? []).slice(1);

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <PageHeader title="Novidades" subtitle="Acabou de chegar na geladeira." />
      <div className="space-y-4 p-5">
        {isLoading ? (
          <>
            <Skeleton className="h-80 w-full rounded-[10px]" />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full rounded-[10px]" />
              ))}
            </div>
          </>
        ) : first ? (
          <>
            <button onClick={() => setSelected(first)} className="relative block h-64 w-full overflow-hidden rounded-[10px] border border-border text-left shadow-float">
              <ProductImage src={first.image_url} alt={first.name} className="absolute inset-0 size-full" imgClassName="absolute inset-0 size-full object-cover" rounded="rounded-none" />
              <div className="absolute inset-0 bg-linear-to-t from-primary-dark via-primary-dark/50 to-transparent" />
              <div className="absolute bottom-0 p-5">
                <span className="rounded-[6px] bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground">Lançamento</span>
                <p className="mt-2 text-xl font-extrabold text-white">{first.name}</p>
                {first.description && <p className="text-sm text-white/80">{first.description}</p>}
              </div>
            </button>
            <div className="grid gap-3 sm:grid-cols-2">
              {rest.map((p) => <ProductCard key={p.id} product={p} onOpen={() => setSelected(p)} />)}
            </div>
          </>
        ) : (
          <div className="rounded-[10px] border border-border bg-card px-5 py-10 text-center shadow-card">
            <Sparkles className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 font-bold text-foreground">Em breve novidades geladas na prateleira!</p>
            <p className="mt-1 text-sm text-muted-foreground">Novos lançamentos chegam assim que a geladeira é abastecida.</p>
          </div>
        )}
      </div>
      <ProductModal product={selected} onClose={() => setSelected(null)} onSelect={setSelected} />
    </main>
  );
}