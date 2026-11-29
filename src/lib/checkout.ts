import type { StoreSettings } from "./database.types";
import type { SavedAddress } from "@/components/app/customer-context";
import { calculateDistanceKm, calculateDeliveryFee } from "./store-settings";

const STORE_REFERENCE = {
  address: "Rua Benedito dos Reis Fortes, 85, Juiz de Fora, MG",
  lat: -21.7731,
  lng: -43.3502,
};

const DEFAULT_TIERS = [
  { min_km: 0, max_km: 2.0000001, fee: 2 },
  { min_km: 2.0000001, max_km: 3.0000001, fee: 8 },
  { min_km: 3.0000001, max_km: 4, fee: 15 },
];

export function deliveryQuote(settings: StoreSettings, address: SavedAddress | null, subtotal: number) {
  if (!address) return { fee: 0, available: false, message: "Selecione um endereço." };
  if (settings.allowed_neighborhoods.length && !settings.allowed_neighborhoods.some((n) => n.trim().toLowerCase() === address.neighborhood.trim().toLowerCase())) return { fee: 0, available: false, message: "Bairro fora da área de entrega." };
  const originLat = settings.store_lat ?? STORE_REFERENCE.lat;
  const originLng = settings.store_lng ?? STORE_REFERENCE.lng;
  const maxRadius = Math.min(settings.max_delivery_radius_km || 4, 4);
  const configuredTiers = settings.delivery_tiers.length ? settings.delivery_tiers : DEFAULT_TIERS;
  const hasRequestedFees = configuredTiers.some((tier) => tier.fee === 2) && configuredTiers.some((tier) => tier.fee === 8) && configuredTiers.some((tier) => tier.fee === 15);
  const tiers = hasRequestedFees ? DEFAULT_TIERS : configuredTiers;
  if (address.lat == null || address.lng == null) {
    const fee = Math.max(...tiers.map((tier) => tier.fee));
    return { fee, available: true, message: `Distância indisponível. A taxa de ${fee.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} será confirmada pela loja pelo WhatsApp.` };
  }
  const distance = calculateDistanceKm(originLat, originLng, address.lat, address.lng);
  const calculated = calculateDeliveryFee(distance, tiers, maxRadius);
  if (!calculated.withinRadius) return { fee: 0, available: false, message: calculated.message ?? "Acima de 4 km, confirme a disponibilidade de entrega pelo WhatsApp." };
  const tier = [...tiers].sort((a, b) => b.min_km - a.min_km).find((item) => distance >= item.min_km && (distance < item.max_km || distance === maxRadius && distance === item.max_km));
  if (!tier) return { fee: 0, available: false, message: "Não há faixa de frete configurada para este endereço." };
  let fee = tier.fee;
  if (settings.free_shipping_min_order != null && settings.free_shipping_min_order > 0 && subtotal >= settings.free_shipping_min_order) fee = 0;
  return { fee, available: true, message: `Distância estimada em linha reta desde ${STORE_REFERENCE.address}: ${distance.toFixed(1)} km.` };
}
