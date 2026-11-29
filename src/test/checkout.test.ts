import { describe, expect, it } from "vitest";
import { deliveryQuote } from "@/lib/checkout";
import { itemLimit } from "@/lib/cart";
import { isStoreOpen, DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";
import type { SavedAddress } from "@/components/app/customer-context";
import type { StoreSettings, Product } from "@/lib/database.types";
import type { CartItem } from "@/components/app/cart-context";

const settings: StoreSettings = { ...DEFAULT_STORE_SETTINGS, id: "default", store_name: "Vizinho", whatsapp_number: "5532991539918", store_lat: null, store_lng: null, updated_at: "" };
const address: SavedAddress = { id: "a", label: "Casa", street: "Rua A", number: "1", neighborhood: "Centro", city: "Juiz de Fora", state: "MG", cep: "", complement: "", lat: null, lng: null };
describe("Checkout sem login", () => {
  it("usa a maior taxa configurada sem fabricar coordenadas", () => {
    expect(deliveryQuote(settings, address, 10).fee).toBe(12);
  });
  it("aplica frete grátis e respeita bairros permitidos", () => {
    expect(deliveryQuote(settings, address, 60).fee).toBe(0);
    expect(deliveryQuote({ ...settings, allowed_neighborhoods: ["Outro"] }, address, 60).available).toBe(false);
  });
  it("compartilha estoque entre variantes de casco", () => {
    const product = { id: "p", stock_cold: 5, stock_ambient: 10 } as Product;
    const item: CartItem = { id: "p", name: "Bebida", price: 5, quantity: 2, temperature: "cold", has_bottle: true, is_returnable: true };
    expect(itemLimit(item, [item, { ...item, has_bottle: false, quantity: 3 }], [product], [])).toBe(2);
  });
  it("considera o turno do dia anterior na madrugada", () => {
    const hours = [{ day: 5, label: "Sexta", is_open: true, open_time: "18:00", close_time: "02:00" }, { day: 6, label: "Sábado", is_open: false, open_time: "18:00", close_time: "23:00" }];
    expect(isStoreOpen("auto", hours, new Date("2026-11-28T04:00:00Z")).isOpen).toBe(true);
    expect(isStoreOpen("auto", hours, new Date("2026-11-28T06:00:00Z")).isOpen).toBe(false);
  });
});
