import { describe, expect, it } from "vitest";
import { COMBO_BASES, getComboBases } from "@/lib/combo-base-catalog";
import type { Product } from "@/lib/database.types";

const names = ["Whisky", "Gin", "Vodca", "Licores"];
const categories = new Map(names.map((name) => [name.toLowerCase(), name]));
const makeProduct = (name: string, category: string): Product => ({
  id: `${category}-${name}`, category_id: category, name, description: null, price: 10, promo_price: null, card_surcharge: 0,
  image_url: null, volume_label: null, temperature_mode: "none", stock_cold: 0, stock_ambient: 0, low_stock_alert: 0,
  is_returnable: false, bottle_deposit_price: null, cost_price_jf: 0, cost_price_rj: 0, active_supplier: "JF", flavor_mode: "single",
  flavors: [], is_active: true, created_at: "", updated_at: "",
});

const allProducts = [
  ...COMBO_BASES.slice(0, 26).map((name) => makeProduct(name, "whisky")),
  ...COMBO_BASES.slice(26, 35).map((name) => makeProduct(name, "gin")),
  ...COMBO_BASES.slice(35, 39).map((name) => makeProduct(name, "vodca")),
  ...COMBO_BASES.slice(39).map((name) => makeProduct(name, "licores")),
];

describe("catálogo base do Monte seu Combo", () => {
  it("seleciona os 44 itens pedidos e normaliza variações de categoria", () => {
    expect(getComboBases(allProducts, categories)).toHaveLength(44);
  });

  it("resolve nomes equivalentes sem descartar produtos legítimos de mesmo nome", () => {
    const products = [makeProduct("Johnnie Walker Red Label", "whisky"), makeProduct("Red Label", "whisky"), makeProduct("Amarula Cream", "licores"), makeProduct("Amarula", "licores"), makeProduct("Tanqueray London Dry", "gin"), makeProduct("Jack Daniel's Old No. 7", "whisky")];
    expect(getComboBases(products, categories).map((product) => product.name)).toEqual(["Red Label", "Tanqueray London Dry", "Amarula"]);
  });
});
