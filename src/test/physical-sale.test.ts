import { describe, expect, it } from "vitest";

const mergeCartItem = <T extends { id: string; temperature: string; flavor?: string }>(items: T[], next: T) => {
  const index = items.findIndex((item) => item.id === next.id && item.temperature === next.temperature && item.flavor === next.flavor);
  return index < 0 ? [...items, next] : items.map((item, itemIndex) => itemIndex === index ? { ...item, ...next } : item);
};

describe("physical sale flavor options", () => {
  it("keeps different flavors as separate sale lines", () => {
    const original = { id: "monster", temperature: "cold", flavor: "Original", quantity: 1 };
    const mango = { id: "monster", temperature: "cold", flavor: "Mango Loco", quantity: 1 };
    expect(mergeCartItem([original], mango)).toHaveLength(2);
  });
  it("merges repeated units of the same flavor", () => {
    const original = { id: "monster", temperature: "cold", flavor: "Original", quantity: 1 };
    expect(mergeCartItem([original], { ...original, quantity: 2 })).toHaveLength(1);
  });
});
