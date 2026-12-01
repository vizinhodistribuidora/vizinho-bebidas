import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/database.types";

const BASE_SLUGS = ["whisky", "vodka", "gin", "licor"];
const normalized = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const rolePrice = (product: Product, slug: string, role: string) => {
  if (role === "base" && BASE_SLUGS.includes(slug)) return product.price;
  if (role === "energy-can" && slug === "energetico" && /red bull|monster/i.test(product.name) && product.flavor_mode === "multiple") return 9;
  if (role === "energy-2l" && slug === "energetico" && product.volume_label?.trim().toLowerCase() === "2l") return 13;
  if (role === "flavored-ice" && slug === "gelo-e-carvao" && normalized(product.name).includes("gelo saborizado") && product.flavor_mode === "multiple") return 3;
  if (role === "ice-sack" && slug === "gelo-e-carvao" && product.volume_label?.toLowerCase().includes("5kg")) return product.price;
  return null;
};

const makeProduct = (overrides: Partial<Product> = {}) => ({
  id: "p", category_id: "c", name: "Produto", description: null, price: 20, promo_price: 10,
  image_url: null, volume_label: null, temperature_mode: "none" as const, stock_cold: 0, stock_ambient: 10,
  low_stock_alert: 0, is_returnable: false, bottle_deposit_price: null, cost_price_jf: 0, cost_price_rj: 0,
  logistics_cost_rj: 0, active_supplier: "JF" as const, flavor_mode: "single" as const,
  flavors: [], is_active: true, created_at: "", updated_at: "", ...overrides,
}) satisfies Product;

describe("preços permitidos no montador de combo", () => {
  it("usa o preço padrão do destilado, mesmo que haja promoção avulsa", () => {
    expect(rolePrice(makeProduct({ name: "Gin", price: 100, promo_price: 80 }), "gin", "base")).toBe(100);
    expect(rolePrice(makeProduct(), "cerveja-latao", "base")).toBeNull();
  });
  it("aplica o valor fechado para latas somente a Red Bull e Monster", () => {
    expect(rolePrice(makeProduct({ name: "Red Bull", flavor_mode: "multiple" }), "energetico", "energy-can")).toBe(9);
    expect(rolePrice(makeProduct({ name: "Monster", flavor_mode: "multiple" }), "energetico", "energy-can")).toBe(9);
    expect(rolePrice(makeProduct({ name: "Outro energético", flavor_mode: "multiple" }), "energetico", "energy-can")).toBeNull();
  });
  it("mantém preço padrão em opção de 2L e saco 5kg, com promoções avulsas fora", () => {
    expect(rolePrice(makeProduct({ name: "Bally", volume_label: "2L", price: 13, promo_price: 8 }), "energetico", "energy-2l")).toBe(13);
    expect(rolePrice(makeProduct({ name: "Gelo 5kg", volume_label: "5kg", price: 14, promo_price: 10 }), "gelo-e-carvao", "ice-sack")).toBe(14);
  });
  it("aplica o promocional somente ao gelo saborizado no combo", () => {
    expect(rolePrice(makeProduct({ name: "Gelo Saborizado Coco Leve", flavor_mode: "multiple" }), "gelo-e-carvao", "flavored-ice")).toBe(3);
    expect(rolePrice(makeProduct({ name: "Carvão", flavor_mode: "multiple" }), "gelo-e-carvao", "flavored-ice")).toBeNull();
  });
});
