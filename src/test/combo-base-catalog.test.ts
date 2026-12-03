import { describe, expect, it } from "vitest";
import { getComboBases } from "@/lib/combo-base-catalog";
import type { Product } from "@/lib/database.types";

const categories = new Map([["whisky", "Whisky"], ["gin", "Gin"], ["vodca", "Vodca"], ["licores", "Licores"], ["other", "Cerveja"]]);
const makeProduct = (name: string, category: string, is_active = true): Product => ({
  id: `${category}-${name}`, category_id: category, name, description: null, price: 10, promo_price: null, card_surcharge: 0,
  image_url: null, volume_label: null, temperature_mode: "none", stock_cold: 0, stock_ambient: 0, low_stock_alert: 0,
  is_returnable: false, bottle_deposit_price: null, cost_price_jf: 0, cost_price_rj: 0, active_supplier: "JF", flavor_mode: "single",
  flavors: [], is_active, created_at: "", updated_at: "",
});

describe("catálogo base do Monte seu Combo", () => {
  it("inclui todas as garrafas ativas de whisky, gin, vodka e licor", () => {
    const products = [makeProduct("Whisky A", "whisky"), makeProduct("Gin B", "gin"), makeProduct("Vodka C", "vodca"), makeProduct("Licor D", "licores"), makeProduct("Inativo", "whisky", false), makeProduct("Cerveja", "other")];
    expect(getComboBases(products.filter((product) => product.is_active), categories).map((product) => product.name)).toEqual(["Gin B", "Licor D", "Vodka C", "Whisky A"]);
  });
});
