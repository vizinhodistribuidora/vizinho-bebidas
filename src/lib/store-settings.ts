import type {
  StoreSettings,
  HoursMode,
  OperatingDay,
  DeliveryTier,
  PaymentMethodsConfig,
} from "@/lib/database.types";

/**
 * Configurações padrão da loja (usadas quando dados não estão preenchidos)
 */
export const DEFAULT_STORE_SETTINGS: {
  hours_mode: HoursMode;
  closed_message: string;
  operating_hours: OperatingDay[];
  store_cep: string;
  store_address: string;
  store_lat: number;
  store_lng: number;
  max_delivery_radius_km: number;
  allowed_neighborhoods: string[];
  allow_pickup: boolean;
  delivery_tiers: DeliveryTier[];
  free_shipping_min_order: number | null;
  payment_methods: PaymentMethodsConfig;
} = {
  hours_mode: "auto",
  closed_message: "Estamos fechados no momento. Confira nosso horário de atendimento!",
  operating_hours: [
    { day: 0, label: "Domingo", is_open: true, open_time: "12:00", close_time: "23:00" },
    { day: 1, label: "Segunda", is_open: true, open_time: "17:00", close_time: "23:30" },
    { day: 2, label: "Terça", is_open: true, open_time: "17:00", close_time: "23:30" },
    { day: 3, label: "Quarta", is_open: true, open_time: "17:00", close_time: "23:30" },
    { day: 4, label: "Quinta", is_open: true, open_time: "17:00", close_time: "00:00" },
    { day: 5, label: "Sexta", is_open: true, open_time: "17:00", close_time: "02:00" },
    { day: 6, label: "Sábado", is_open: true, open_time: "14:00", close_time: "02:00" },
  ],
  store_cep: "",
  store_address: "Rua das Flores, 120 - Centro",
  store_lat: -23.55052,
  store_lng: -46.633308,
  max_delivery_radius_km: 8.0,
  allowed_neighborhoods: [],
  allow_pickup: true,
  delivery_tiers: [
    { min_km: 0, max_km: 2, fee: 5.0 },
    { min_km: 2, max_km: 5, fee: 8.0 },
    { min_km: 5, max_km: 8, fee: 12.0 },
  ],
  free_shipping_min_order: 50.0,
  payment_methods: {
    pix: {
      enabled: true,
      label: "Pix",
      pix_key: "",
      pix_holder: "Vizinho Distribuidora",
      note: "Envie o comprovante no WhatsApp",
    },
    card: {
      enabled: true,
      label: "Cartão na entrega",
      note: "Levamos maquininha (crédito/débito)",
    },
    cash: {
      enabled: true,
      label: "Dinheiro",
      allow_change: true,
      note: "Informe se precisar de troco",
    },
  },
};

/**
 * Converte "HH:MM" para minutos desde meia-noite
 */
function parseTimeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export type StoreStatus = {
  isOpen: boolean;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  modeDisplay: string;
};

/**
 * Calcula se a loja está aberta ou fechada com base no modo e nas horas.
 * Considera virada de madrugada (ex: 18:00 até 02:00).
 */
export function isStoreOpen(
  mode: HoursMode,
  operatingHours: OperatingDay[],
  currentTime?: Date
): StoreStatus {
  const now = currentTime ?? new Date();
  const timeInMinutes = now.getHours() * 60 + now.getMinutes();

  if (mode === "force_open") {
    return { isOpen: true, openTimeDisplay: "Agora", closeTimeDisplay: "Forçado", modeDisplay: "Forçar Aberto" };
  }
  if (mode === "force_closed") {
    return { isOpen: false, openTimeDisplay: "—", closeTimeDisplay: "Forçado", modeDisplay: "Forçar Fechado" };
  }

  const currentDay = now.getDay();
  const dayConfig = operatingHours.find((d) => d.day === currentDay);

  if (!dayConfig || !dayConfig.is_open) {
    return { isOpen: false, openTimeDisplay: "—", closeTimeDisplay: "—", modeDisplay: "Automático" };
  }

  const openTime = parseTimeToMinutes(dayConfig.open_time);
  const closeTime = parseTimeToMinutes(dayConfig.close_time);

  // Virada de madrugada: close < open significa que fecha no dia seguinte.
  const isOpen =
    closeTime > openTime
      ? timeInMinutes >= openTime && timeInMinutes < closeTime
      : timeInMinutes >= openTime || timeInMinutes < closeTime;

  return {
    isOpen,
    openTimeDisplay: dayConfig.open_time,
    closeTimeDisplay: dayConfig.close_time,
    modeDisplay: "Automático",
  };
}

/**
 * Calcula a distância em km entre dois pontos (lat/lng) usando fórmula de Haversine.
 */
export function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export type ViaCepResult = {
  address: string;
  lat: number;
  lng: number;
  error?: string;
};

/**
 * Busca endereço via ViaCEP. Não retorna coordenadas reais (ViaCEP não fornece),
 * então usa coordenadas aproximadas como fallback para não travar o checkout.
 */
export async function fetchAddressViaCEP(cep: string): Promise<ViaCepResult> {
  const cleanCep = cep.replace(/\D/g, "");
  if (cleanCep.length !== 8) {
    return { address: "", lat: 0, lng: 0, error: "CEP inválido" };
  }
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
    if (!response.ok) {
      return { address: "", lat: 0, lng: 0, error: "Erro ao consultar ViaCEP" };
    }
    const data = (await response.json()) as {
      erro?: boolean;
      logradouro?: string;
      bairro?: string;
      localidade?: string;
      uf?: string;
    };
    if (data.erro) {
      return { address: "", lat: 0, lng: 0, error: "CEP não encontrado" };
    }
    const address = data.logradouro
      ? `${data.logradouro}, ${data.bairro ?? ""} - ${data.localidade ?? ""}/${data.uf ?? ""}`
      : `${data.localidade ?? ""}/${data.uf ?? ""}`;
    // Fallback de coordenadas (centro aproximado) — geocoding real pode ser integrado depois.
    return { address, lat: DEFAULT_STORE_SETTINGS.store_lat, lng: DEFAULT_STORE_SETTINGS.store_lng };
  } catch {
    return { address: "", lat: 0, lng: 0, error: "Não foi possível conectar ao ViaCEP" };
  }
}

export type DeliveryFeeResult = {
  fee: number;
  distanceKm: number;
  withinRadius: boolean;
  message?: string;
};

/**
 * Calcula a taxa de entrega com base na distância e nas faixas configuradas.
 */
export function calculateDeliveryFee(
  distanceKm: number,
  tiers: DeliveryTier[],
  maxRadiusKm: number
): DeliveryFeeResult {
  const withinRadius = distanceKm <= maxRadiusKm;

  if (!withinRadius) {
    return {
      fee: 0,
      distanceKm,
      withinRadius: false,
      message: `Entrega não disponível: ${distanceKm.toFixed(1)} km excede o raio máximo de ${maxRadiusKm} km.`,
    };
  }

  let fee = tiers[0]?.fee ?? 0;
  for (const tier of tiers) {
    if (distanceKm >= tier.min_km && distanceKm < tier.max_km) {
      fee = tier.fee;
      break;
    }
  }

  return { fee, distanceKm, withinRadius: true };
}

export type WhatsAppItem = { name: string; quantity: number; price: number };

/**
 * Gera a mensagem do WhatsApp com base nos dados do pedido e configurações.
 */
export function generateWhatsAppMessage(
  items: WhatsAppItem[],
  total: number,
  deliveryFee: number,
  paymentMethod: "pix" | "card" | "cash" | null,
  paymentMethods: PaymentMethodsConfig,
  customerNote?: string
): string {
  const itemsLines = items
    .map((item) => `${item.quantity}x ${item.name} - R$ ${item.price.toFixed(2).replace(".", ",")}`)
    .join("\n");

  let paymentLine = "";
  if (paymentMethod === "pix") {
    const pix = paymentMethods.pix;
    paymentLine = `*Pagamento: Pix*${pix.pix_key ? ` (${pix.pix_key} - ${pix.pix_holder || "Vizinho Distribuidora"})` : ""}\n`;
  } else if (paymentMethod === "card") {
    paymentLine = `*Pagamento: Cartão na entrega* (crédito/débito)\n`;
  } else if (paymentMethod === "cash") {
    paymentLine = `*Pagamento: Dinheiro*\n`;
  }

  const notes: string[] = [];
  if (paymentMethod && paymentMethods[paymentMethod]?.note) {
    notes.push(paymentMethods[paymentMethod].note as string);
  }
  if (customerNote) notes.push(customerNote);
  const notesLine = notes.length > 0 ? `\n${notes.join(" ")}` : "";

  return `*Pedido Vizinho Distribuidora*

*Itens:*
${itemsLines}

*Taxa de entrega: R$ ${deliveryFee.toFixed(2).replace(".", ",")}*
${paymentLine}${notesLine}

*Total: R$ ${total.toFixed(2).replace(".", ",")}*

Obrigado por comprar conosco!`;
}