import { describe, expect, it } from "vitest";
import { productSchema } from "@/lib/product-schema";

const valid = {
  name: "Lager 600ml", category_id: "11111111-1111-4111-8111-111111111111", description: "",
  price: 10, promo_price: "", image_url: "", volume_label: "", temperature_mode: "dual" as const,
  flavor_mode: "single" as const, flavors: [], stock_ambient: 4, stock_cold: 3, low_stock_alert: 5,
  is_returnable: false, bottle_deposit_price: "", cost_price_jf: 0, cost_price_rj: 0,
  logistics_cost_rj: 0, active_supplier: "JF" as const, is_active: true,
};

describe("productSchema", () => {
  it("accepts valid inventory data", () => expect(productSchema.safeParse(valid).success).toBe(true));
  it("rejects promotional prices above regular price", () => expect(productSchema.safeParse({ ...valid, promo_price: 12 }).success).toBe(false));
  it("rejects negative stock", () => expect(productSchema.safeParse({ ...valid, stock_cold: -1 }).success).toBe(false));
  it("rejects negative supplier costs and unknown suppliers", () => {
    expect(productSchema.safeParse({ ...valid, cost_price_rj: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, active_supplier: "SP" }).success).toBe(false);
  });
  it("requires a deposit value for returnable products", () => expect(productSchema.safeParse({ ...valid, is_returnable: true }).success).toBe(false));
  it("requires available flavor entries for multi-flavor products", () => expect(productSchema.safeParse({ ...valid, flavor_mode: "multiple", flavors: [{ name: "Original", available: true }, { name: "Mango", available: true }] }).success).toBe(true));
  it("rejects multiple flavor mode without options", () => expect(productSchema.safeParse({ ...valid, flavor_mode: "multiple", flavors: [] }).success).toBe(false));
  it("rejects duplicate flavor names regardless of letter case", () => expect(productSchema.safeParse({ ...valid, flavor_mode: "multiple", flavors: [{ name: "Original", available: true }, { name: "original", available: false }] }).success).toBe(false));
});
