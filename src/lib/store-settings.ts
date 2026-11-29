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
  store_address: "Rua Benedito dos Reis Fortes, 85 - Juiz de Fora/MG",
  store_lat: -21.7731,
  store_lng: -43.3502,
  max_delivery_radius_km: 4.0,
  allowed_neighborhoods: [],
  allow_pickup: true,
  delivery_tiers: [
    { min_km: 0, max_km: 2.0000001, fee: 2.0 },
    { min_km: 2.0000001, max_km: 3.0000001, fee: 8.0 },
    { min_km: 3.0000001, max_km: 4, fee: 15.0 },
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
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const weekday = parts.find((part) => part.type === "weekday")?.value ?? "Sun";
  const currentDay = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  const timeInMinutes = Number(parts.find((part) => part.type === "hour")?.value) * 60 + Number(parts.find((part) => part.type === "minute")?.value);
  if (mode === "force_open") return { isOpen: true, openTimeDisplay: "Agora", closeTimeDisplay: "Forçado", modeDisplay: "Forçar Aberto" };
  if (mode === "force_closed") return { isOpen: false, openTimeDisplay: "—", closeTimeDisplay: "Forçado", modeDisplay: "Forçar Fechado" };
  const today = operatingHours.find((day) => day.day === currentDay);
  const previous = operatingHours.find((day) => day.day === (currentDay + 6) % 7);
  let isOpen = false;
  if (today?.is_open) {
    const start = parseTimeToMinutes(today.open_time);
    const end = parseTimeToMinutes(today.close_time);
    isOpen = end > start ? timeInMinutes >= start && timeInMinutes < end : timeInMinutes >= start;
  }
  if (previous?.is_open) {
    const start = parseTimeToMinutes(previous.open_time);
    const end = parseTimeToMinutes(previous.close_time);
    if (end <= start && timeInMinutes < end) isOpen = true;
  }
  return { isOpen, openTimeDisplay: today?.open_time ?? "—", closeTimeDisplay: today?.close_time ?? "—", modeDisplay: "Automático" };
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
      message: `Acima de ${maxRadiusKm} km, confirme a disponibilidade de entrega pelo WhatsApp.`,
    };
  }

  const tier = [...tiers]
    .sort((a, b) => b.min_km - a.min_km)
    .find((item) => distanceKm >= item.min_km && distanceKm <= item.max_km);
  if (!tier) {
    return {
      fee: 0,
      distanceKm,
      withinRadius: false,
      message: `Acima de ${maxRadiusKm} km, confirme a disponibilidade de entrega pelo WhatsApp.`,
    };
  }

  return { fee: tier.fee, distanceKm, withinRadius: true };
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