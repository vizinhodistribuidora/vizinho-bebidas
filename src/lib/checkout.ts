import type { StoreSettings } from "./database.types";
import type { SavedAddress } from "@/components/app/customer-context";
import { calculateDistanceKm, calculateDeliveryFee } from "./store-settings";

export function deliveryQuote(settings: StoreSettings, address: SavedAddress | null, subtotal: number) {
  if (!address) return { fee: 0, available: false, message: "Selecione um endereço." };
  if (settings.allowed_neighborhoods.length && !settings.allowed_neighborhoods.some((n) => n.trim().toLowerCase() === address.neighborhood.trim().toLowerCase())) return { fee: 0, available: false, message: "Bairro fora da área de entrega." };
  let fee: number;
  let message: string;
  if (address.lat != null && address.lng != null && settings.store_lat != null && settings.store_lng != null) {
    const distance = calculateDistanceKm(settings.store_lat, settings.store_lng, address.lat, address.lng);
    const calculated = calculateDeliveryFee(distance, settings.delivery_tiers, settings.max_delivery_radius_km);
    if (!calculated.withinRadius) return { fee: 0, available: false, message: calculated.message ?? "Endereço fora da área de entrega." };
    const tier = [...settings.delivery_tiers].sort((a, b) => b.min_km - a.min_km).find((t) => distance >= t.min_km && distance <= t.max_km);
    if (!tier) return { fee: 0, available: false, message: "Não há faixa de frete configurada para este endereço." };
    fee = tier.fee;
    message = `Distância estimada em linha reta: ${distance.toFixed(1)} km.`;
  } else {
    if (!settings.delivery_tiers.length) return { fee: 0, available: false, message: "Taxa de entrega não configurada." };
    fee = Math.max(...settings.delivery_tiers.map((t) => t.fee));
    message = "Sem distância disponível: aplicada a maior taxa configurada. A loja confirmará a cobertura pelo WhatsApp.";
  }
  if (settings.free_shipping_min_order != null && settings.free_shipping_min_order > 0 && subtotal >= settings.free_shipping_min_order) fee = 0;
  return { fee, available: true, message };
}
