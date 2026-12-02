import type { Product } from "@/lib/database.types";

export const COMBO_BASES = [
  "Ballantine's Finest", "Ballantine's Sunshine", "Ballantine's Sweet", "Red Label", "Red Label 750", "Doble Black", "Black Label", "Black 750ml", "Gold Label", "Blonde", "Buchanan's", "Buchanan's abc", "Buchanan's 750", "Jack Daniel's N7", "Jack Daniel's N7 750", "Jack Daniel's Black Berry", "Jack Daniel's Gentleman", "Jack Daniel's bonded", "Jack Daniel's Fire", "Jack Daniel's Honey", "Jack Daniel's Maçã", "Old Parr", "Chivas", "Chivas 750", "Chanceler", "Cavalo Branco",
  "Beefeater London Dry", "Beefeater Blackberry", "Gordon's", "Gordon's pink", "Tanqueray Dry", "Tanqueray Royale", "Tanqueray Sevilla", "Tanqueray Bossa N", "Invictus",
  "Grey Goose", "Absolut", "Ciroc Red Berry", "Smirnoff",
  "Bacardi 70", "Bacardi 11", "Licor 43", "Amarula", "Balena",
] as const;

const aliases: Record<string, string> = {
  "johnnie walker red label": "red label",
  "jack daniel s old no 7": "jack daniel s n7",
  "jack daniel s tennessee honey": "jack daniel s honey",
  "tanqueray london dry": "tanqueray dry",
  "white horse cavalo branco": "cavalo branco",
  "licor 43 original": "licor 43",
  "amarula cream": "amarula",
  "ballena licor de morango com tequila": "balena",
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function getComboBases(products: Product[], categoryNames: Map<string, string>) {
  const usedIds = new Set<string>();
  return COMBO_BASES.flatMap((name) => {
    const key = normalize(name);
    const category = key.includes("licor") || key.includes("amarula") || key.startsWith("bacardi") || key === "balena" ? "licor" : key.includes("gin") || key.includes("gordon") || key.includes("beefeater") || key.includes("tanqueray") || key === "invictus" ? "gin" : key.includes("grey goose") || key.includes("absolut") || key.includes("ciroc") || key.includes("smirnoff") ? "vodka" : "whisky";
    const candidates = products.filter((product) => {
      const rawCategory = normalize(categoryNames.get(product.category_id) ?? "");
      const productCategory = rawCategory === "licores" ? "licor" : rawCategory === "vodca" ? "vodka" : rawCategory;
      return productCategory === category;
    });
    const exact = candidates.find((product) => normalize(product.name) === key && !usedIds.has(product.id));
    const match = exact ?? candidates.find((product) => aliases[normalize(product.name)] === key && !usedIds.has(product.id));
    if (!match) return [];
    usedIds.add(match.id);
    return [match];
  });
}
