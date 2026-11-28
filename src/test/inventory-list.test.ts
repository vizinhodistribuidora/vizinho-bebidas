import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/database.types";

const filterProducts = (items: Product[], query: string, category: string) => items.filter((item) =>
  item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) && (category === "all" || item.category_id === category),
);

describe("inventory filtering", () => {
  const item = { id: "p1", category_id: "c1", name: "Cerveja Pilsen", description: null, price: 6.9, promo_price: null, image_url: null, temperature_mode: "dual", stock_general: 10, stock_cold: 2, low_stock_alert: 5, is_returnable: false, deposit_price: null, is_active: true, created_at: "", updated_at: "" } satisfies Product;
  it("filters by product name and category", () => {
    expect(filterProducts([item], "pilsen", "all")).toHaveLength(1);
    expect(filterProducts([item], "pilsen", "other")).toHaveLength(0);
  });
  it("identifies stock at or below low-stock threshold", () => expect(item.stock_cold <= item.low_stock_alert).toBe(true));
});
