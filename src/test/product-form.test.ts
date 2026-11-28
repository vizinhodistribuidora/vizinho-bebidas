import { describe, expect, it } from "vitest";
import { productSchema } from "@/lib/product-schema";

const valid = {
  name: "Lager 600ml", category_id: "11111111-1111-4111-8111-111111111111", description: "",
  price: 10, promo_price: "", image_url: "", temperature_mode: "dual" as const,
  stock_general: 4, stock_cold: 3, low_stock_alert: 5, is_returnable: false,
  deposit_price: "", is_active: true,
};

describe("productSchema", () => {
  it("accepts valid inventory data", () => expect(productSchema.safeParse(valid).success).toBe(true));
  it("rejects promotional prices above regular price", () => expect(productSchema.safeParse({ ...valid, promo_price: 12 }).success).toBe(false));
  it("rejects negative stock", () => expect(productSchema.safeParse({ ...valid, stock_cold: -1 }).success).toBe(false));
  it("requires a deposit value for returnable products", () => expect(productSchema.safeParse({ ...valid, is_returnable: true }).success).toBe(false));
});
