import { describe, expect, it } from "vitest";
import { deliveryQuote } from "@/lib/checkout";
import { checkoutItemsSubtotal, itemLimit } from "@/lib/cart";
import { isStoreOpen, DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";
import type { SavedAddress } from "@/components/app/customer-context";
import type { StoreSettings, Product } from "@/lib/database.types";
import type { CartItem } from "@/components/app/cart-context";

const settings: StoreSettings = { ...DEFAULT_STORE_SETTINGS, id: "default", store_name: "Vizinho", whatsapp_number: "5532991539918", store_lat: null, store_lng: null, updated_at: "" };
const address: SavedAddress = { id: "a", label: "Casa", street: "Rua A", number: "1", neighborhood: "Centro", city: "Juiz de Fora", state: "MG", cep: "", complement: "", lat: null, lng: null };
describe("Checkout sem login", () => {
  it("usa a taxa máxima configurada quando não há distância disponível", () => {
    expect(deliveryQuote(settings, address, 10).fee).toBe(15);
  });
  it("calcula a taxa pelas faixas a partir do endereço da loja", () => {
    const origin = { lat: -21.7731, lng: -43.3502 };
    const atDistance = (km: number): SavedAddress => ({ ...address, lat: origin.lat + km / 111.195, lng: origin.lng });
    expect(deliveryQuote(settings, atDistance(1.5), 10).fee).toBe(2);
    expect(deliveryQuote(settings, atDistance(2.5), 10).fee).toBe(8);
    expect(deliveryQuote(settings, atDistance(3.5), 10).fee).toBe(15);
    expect(deliveryQuote(settings, atDistance(4.1), 10).available).toBe(false);
    expect(deliveryQuote(settings, atDistance(2), 10).fee).toBe(2);
    expect(deliveryQuote(settings, atDistance(3), 10).fee).toBe(8);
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
  it("bloqueia combos sem componentes de estoque conhecidos", () => {
    const comboItem: CartItem = { id: "combo", name: "Combo", price: 80, quantity: 1, temperature: "none", has_bottle: true, is_returnable: false };
    const combo = { id: "combo", is_active: true, combo_items: [] } as unknown as import("@/hooks/use-public-combos").PublicCombo;
    expect(itemLimit(comboItem, [], [], [combo])).toBe(0);
  });
  it("limita o combo ao estoque de seus componentes", () => {
    const product = { id: "p", stock_cold: 4, stock_ambient: 0 } as Product;
    const comboItem: CartItem = { id: "combo", name: "Combo", price: 80, quantity: 1, temperature: "none", has_bottle: true, is_returnable: false };
    const combo = { id: "combo", is_active: true, combo_items: [{ product_id: "p", quantity: 2, temperature: "cold" }] } as unknown as import("@/hooks/use-public-combos").PublicCombo;
    expect(itemLimit(comboItem, [], [product], [combo])).toBe(2);
  });
  it("valida mínimo de produtos sem taxa e soma adicionais de cartão", () => {
    const items: CartItem[] = [{ id: "cig", name: "Cigarro", price: 17, quantity: 1, temperature: "none", has_bottle: true, is_returnable: false }];
    const products = [{ id: "cig", card_surcharge: 1 }] as Product[];
    const surcharges = new Map([["cig", 1]]);
    expect(checkoutItemsSubtotal(items, products, "pix", surcharges)).toBe(17);
    expect(checkoutItemsSubtotal(items, products, "card", surcharges)).toBe(18);
    expect(checkoutItemsSubtotal([{ ...items[0], quantity: 2 }], products, "card", surcharges)).toBe(36);
  });
  it("não aplica sobretaxa avulsa a itens de combo", () => {
    const items: CartItem[] = [{ id: "cig", name: "Cigarro", price: 17, quantity: 1, temperature: "none", has_bottle: true, is_returnable: false, combo_group: "00000000-0000-4000-8000-000000000001", combo_role: "base" }];
    expect(checkoutItemsSubtotal(items, [{ id: "cig", card_surcharge: 1 } as Product], "card", new Map([["cig", 1]]))).toBe(17);
  });
  it("considera o turno do dia anterior na madrugada", () => {
    const hours = [{ day: 5, label: "Sexta", is_open: true, open_time: "18:00", close_time: "02:00" }, { day: 6, label: "Sábado", is_open: false, open_time: "18:00", close_time: "23:00" }];
    expect(isStoreOpen("auto", hours, new Date("2026-11-28T04:00:00Z")).isOpen).toBe(true);
    expect(isStoreOpen("auto", hours, new Date("2026-11-28T06:00:00Z")).isOpen).toBe(false);
  });
});
