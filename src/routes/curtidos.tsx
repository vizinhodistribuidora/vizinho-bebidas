import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Heart } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { ProductCard } from "@/components/app/product-card";
import { ProductModal } from "@/components/app/product-modal";
import { useFavorites } from "@/components/app/favorites-context";
import { useActiveProducts, type Product } from "@/hooks/use-public-products";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/curtidos")({
  head: () => ({ meta: [{ title: "Produtos curtidos — Vizinho Distribuidora" }, { name: "description", content: "Veja os produtos que você curtiu." }] }),
  component: Curtidos,
});

function Curtidos() {
  const [selected, setSelected] = useState<Product | null>(null);
  const { productIds, ready } = useFavorites();
  const { data: products, isLoading } = useActiveProducts();
  const favorites = (products ?? []).filter((product) => productIds.includes(product.id));

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <PageHeader title="Produtos curtidos" subtitle="Seus favoritos, todos em um só lugar." />
      <div className="space-y-4 p-5">
        {isLoading || !ready ? <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-48 w-full rounded-[10px]" />)}</div> : favorites.length ? <div className="grid gap-3 sm:grid-cols-2">{favorites.map((product) => <ProductCard key={product.id} product={product} onOpen={() => setSelected(product)} />)}</div> : <div className="rounded-[10px] border border-border bg-card px-5 py-10 text-center shadow-card"><Heart className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 font-bold text-foreground">Você ainda não curtiu nenhum produto</p><p className="mt-1 text-sm text-muted-foreground">Toque no coração de um produto para salvá-lo aqui.</p></div>}
      </div>
      <ProductModal product={selected} onClose={() => setSelected(null)} onSelect={setSelected} />
    </main>
  );
}
