import type { CartItem } from "@/components/app/cart-context";
import type { Product } from "./database.types";
import type { PublicCombo } from "@/hooks/use-public-combos";
import { brl } from "./format";

export const cartKey = (item: Pick<CartItem, "id" | "temperature" | "has_bottle"> & Partial<Pick<CartItem, "flavor" | "combo_group" | "combo_role" | "offer_choice">>) => `${item.id}:${item.temperature}:${item.has_bottle}:${item.flavor ?? ""}:${item.combo_group ?? ""}:${item.combo_role ?? ""}:${item.offer_choice ?? ""}`;

export function requirements(item: CartItem, products: Product[], combos: PublicCombo[]) {
  const product = products.find((p) => p.id === item.id);
  if (product) return [{ product, temperature: item.temperature, quantity: 1 }];
  return combos.find((c) => c.id === item.id)?.combo_items.map((part) => ({ product: products.find((p) => p.id === part.product_id), temperature: part.temperature, quantity: part.quantity })) ?? [];
}

export function itemLimit(item: CartItem, items: CartItem[], products: Product[], combos: PublicCombo[]) {
  const parts = requirements(item, products, combos);
  if (!parts.length) return combos.some((combo) => combo.id === item.id) ? 100 : 0;
  if (parts.some((part) => !part.product)) return 0;
  const grouped = new Map<string, { stock: number; quantity: number }>();
  for (const part of parts) {
    const key = `${part.product!.id}:${part.temperature}`;
    const entry = grouped.get(key);
    grouped.set(key, { stock: part.temperature === "cold" ? part.product!.stock_cold : part.product!.stock_ambient, quantity: (entry?.quantity ?? 0) + part.quantity });
  }
  let limit = 100;
  for (const [key, part] of grouped) {
    let used = 0;
    for (const other of items.filter((row) => cartKey(row) !== cartKey(item))) {
      for (const needed of requirements(other, products, combos)) {
        if (`${needed.product?.id}:${needed.temperature}` === key) used += needed.quantity * other.quantity;
      }
    }
    limit = Math.min(limit, Math.floor((part.stock - used) / part.quantity));
  }
  return Math.max(0, limit);
}

export function checkoutItemPrice(item: CartItem, products: Product[], payment: "pix" | "card" | "cash", catalogSurcharges?: Map<string, number>) {
  if (payment !== "card" || item.combo_group) return item.price;
  const surcharge = catalogSurcharges?.get(item.id) ?? products.find((product) => product.id === item.id)?.card_surcharge ?? 0;
  return item.price + surcharge;
}

export function checkoutItemsSubtotal(items: CartItem[], products: Product[], payment: "pix" | "card" | "cash", catalogSurcharges?: Map<string, number>) {
  return items.reduce((sum, item) => sum + checkoutItemPrice(item, products, payment, catalogSurcharges) * item.quantity, 0);
}

export function itemDetails(item: CartItem) {
  return [item.offer_choice, item.flavor ? `Sabor: ${item.flavor}` : "", item.temperature === "cold" ? "Gelada" : item.temperature === "ambient" ? "Natural" : "", item.is_returnable ? item.has_bottle ? "Tenho casco para troca" : "Casco incluído no preço" : ""].filter(Boolean).join(" · ");
}

export function cartSummary(items: CartItem[]) {
  return items.map((item) => `${item.quantity}x ${item.name}${itemDetails(item) ? ` (${itemDetails(item)})` : ""} — ${brl(item.price)} / un · ${brl(item.price * item.quantity)}`).join("\n");
}
