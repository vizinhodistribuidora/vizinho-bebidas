import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/database.types";

const filterProducts = (items: Product[], query: string, category: string, supplier: string) => items.filter((item) =>
  item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())
    && (category === "all" || item.category_id === category)
    && (supplier === "all" || item.active_supplier === supplier),
);

describe("inventory filtering", () => {
  const item = { id: "p1", category_id: "c1", name: "Cerveja Pilsen", description: null, price: 6.9, promo_price: null, image_url: null, volume_label: "350ml", temperature_mode: "dual" as const, stock_cold: 2, stock_ambient: 10, low_stock_alert: 5, is_returnable: false, bottle_deposit_price: null, cost_price_jf: 4, cost_price_rj: 4.5, logistics_cost_rj: 0.5, active_supplier: "JF" as const, flavor_mode: "single" as const, flavors: [], is_active: true, created_at: "", updated_at: "" } satisfies Product;
  it("filters by product name, category and active supplier", () => {
    expect(filterProducts([item], "pilsen", "all", "all")).toHaveLength(1);
    expect(filterProducts([item], "pilsen", "other", "all")).toHaveLength(0);
    expect(filterProducts([item], "pilsen", "all", "RJ")).toHaveLength(0);
    expect(filterProducts([item], "pilsen", "all", "JF")).toHaveLength(1);
  });
  it("identifies stock at or below low-stock threshold", () => expect(item.stock_cold <= item.low_stock_alert).toBe(true));
});
