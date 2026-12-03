import { describe, expect, it } from "vitest";
import { slugifyCategoryName, uniqueCategorySlug } from "@/lib/category-utils";

describe("category slugs", () => {
  it("normalizes accents, spaces and punctuation", () => {
    expect(slugifyCategoryName("  Bebidas & Sucos! ")).toBe("bebidas-sucos");
  });

  it("keeps slugs unique without changing existing categories", () => {
    expect(uniqueCategorySlug("Petiscos", ["petiscos"])).toBe("petiscos-2");
    expect(uniqueCategorySlug("Petiscos", ["petiscos", "petiscos-2"])).toBe("petiscos-3");
  });
});
