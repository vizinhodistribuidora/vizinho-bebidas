import type { Product } from "@/lib/database.types";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function getComboBases(products: Product[], categoryNames: Map<string, string>) {
  return products
    .filter((product) => {
      const category = normalize(categoryNames.get(product.category_id) ?? "");
      return ["whisky", "gin", "vodka", "licor", "licores", "vodca"].includes(category);
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
}
