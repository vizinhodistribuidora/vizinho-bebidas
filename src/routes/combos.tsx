import { createFileRoute } from "@tanstack/react-router";
import { CombosCatalog } from "@/components/app/combos-catalog";
import { PageHeader } from "@/components/app/page-header";

export const Route = createFileRoute("/combos")({
  head: () => ({
    meta: [
      { title: "Combos Perfeitos — Vizinho Distribuidora" },
      { name: "description", content: "Combos de whisky, gin e vodka com energético e gelo à escolha." },
      { property: "og:title", content: "Vizinho Distribuidora — Combos Perfeitos" },
      { property: "og:description", content: "Combos de whisky, gin e vodka com energético e gelo à escolha." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Combos,
});

function Combos() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <PageHeader title="Combos Perfeitos" subtitle="Monte o kit, escolha o gelo e confira o preço fechado." />
      <CombosCatalog />
    </main>
  );
}