import type { SavedAddress } from "@/components/app/customer-context";

async function getJson(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Serviço de endereço indisponível. Preencha manualmente.");
  return response.json();
}

export async function lookupCep(cep: string): Promise<Partial<SavedAddress>> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) throw new Error("Informe um CEP com 8 dígitos.");
  const data = await getJson(`https://viacep.com.br/ws/${digits}/json/`) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  if (data.erro) throw new Error("CEP não encontrado. Você pode preencher o endereço manualmente.");
  return { cep: digits, street: data.logradouro ?? "", neighborhood: data.bairro ?? "", city: data.localidade ?? "", state: data.uf ?? "", lat: null, lng: null };
}

export async function locateAddress(): Promise<Partial<SavedAddress>> {
  if (!navigator.geolocation) throw new Error("GPS não disponível. Use o CEP ou preencha manualmente.");
  const position = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error("Localização não autorizada ou indisponível. Use o CEP ou preencha manualmente.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }));
  const { latitude: lat, longitude: lng } = position.coords;
  const data = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=pt-BR`) as { address?: { road?: string; pedestrian?: string; house_number?: string; neighbourhood?: string; quarter?: string; residential?: string; suburb?: string; city_district?: string; borough?: string; hamlet?: string; city?: string; town?: string; village?: string; postcode?: string; "ISO3166-2-lvl4"?: string } };
  const address = data.address;
  if (!address) throw new Error("Não foi possível identificar o endereço. Preencha manualmente.");
  const cep = address.postcode?.replace(/\D/g, "") ?? "";
  let postalAddress: Partial<SavedAddress> = {};
  if (cep.length === 8) {
    try { postalAddress = await lookupCep(cep); } catch { /* Reverse geocoding still provides the GPS-based suggestion. */ }
  }
  return {
    ...postalAddress,
    street: address.road ?? address.pedestrian ?? postalAddress.street ?? "",
    number: address.house_number ?? "",
    neighborhood: postalAddress.neighborhood || address.neighbourhood || address.quarter || address.residential || address.suburb || address.city_district || address.borough || address.hamlet || "",
    city: address.city ?? address.town ?? address.village ?? postalAddress.city ?? "",
    cep,
    state: address["ISO3166-2-lvl4"]?.split("-")[1] ?? postalAddress.state ?? "",
    lat,
    lng,
  };
}

export async function geocodeAddress(address: SavedAddress): Promise<{ lat: number; lng: number } | null> {
  if (address.lat != null && address.lng != null) return { lat: address.lat, lng: address.lng };
  const query = `${address.street}, ${address.number}, ${address.neighborhood}, ${address.city}, ${address.state}, Brasil`;
  const data = await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&q=${encodeURIComponent(query)}`) as { lat: string; lon: string }[];
  const first = data[0];
  return first ? { lat: Number(first.lat), lng: Number(first.lon) } : null;
}
