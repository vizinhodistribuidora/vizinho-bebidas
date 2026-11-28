import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCart } from "@/components/app/cart-context";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/use-store-settings";
import {
  isStoreOpen,
  calculateDistanceKm,
  fetchAddressViaCEP,
  calculateDeliveryFee,
  generateWhatsAppMessage,
} from "@/lib/store-settings";
import { brl } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { StoreStatusBadge } from "@/components/app/store-status-badge";

type DeliveryMethod = "delivery" | "pickup";
type PaymentMethod = "pix" | "card" | "cash";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Vizinho Distribuidora — Finalizar Pedido" },
      { name: "description", content: "Resumo do pedido, cálculo de entrega e formas de pagamento" },
      { property: "og:title", content: "Vizinho Distribuidora — Finalizar Pedido" },
      { property: "og:description", content: "Resumo do pedido, cálculo de entrega e formas de pagamento" },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const { items, count, total, clear } = useCart();
  const queryClient = useQueryClient();
  const { data: storeSettings, isLoading: settingsLoading } = useStoreSettings();
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [cep, setCep] = useState("");
  const [streetNumber, setStreetNumber] = useState("");
  const [addressComplement, setAddressComplement] = useState("");
  const [note, setNote] = useState("");
  const [cashChangeFor, setCashChangeFor] = useState("");
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState<DeliveryMethod>("delivery");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>("pix");
  const [viaCepError, setViaCepError] = useState<string | null>(null);
  const [addressData, setAddressData] = useState<{ address: string; lat: number; lng: number } | null>(null);

  const cleanCep = cep.replace(/\D/g, "");
  const cleanWhatsapp = customerWhatsapp.replace(/\D/g, "");

  useEffect(() => {
    if (cleanCep.length !== 8) {
      setViaCepError(null);
      setAddressData(null);
      return;
    }
    let active = true;
    void fetchAddressViaCEP(cleanCep).then((data) => {
      if (!active) return;
      if (data.error) {
        setViaCepError(data.error);
        setAddressData(null);
      } else {
        setViaCepError(null);
        setAddressData({ address: data.address, lat: data.lat, lng: data.lng });
      }
    });
    return () => { active = false; };
  }, [cleanCep]);

  const distanceKm = useMemo(() => {
    if (!addressData || !storeSettings?.store_lat || !storeSettings?.store_lng) return 0;
    return calculateDistanceKm(storeSettings.store_lat, storeSettings.store_lng, addressData.lat, addressData.lng);
  }, [addressData, storeSettings?.store_lat, storeSettings?.store_lng]);

  const deliveryCalc = useMemo(() => {
    if (!addressData || distanceKm <= 0 || !storeSettings) return { fee: 0, withinRadius: false, message: "" };
    return calculateDeliveryFee(distanceKm, storeSettings.delivery_tiers, storeSettings.max_delivery_radius_km);
  }, [distanceKm, storeSettings]);

  const { isOpen } = useMemo(() => {
    if (!storeSettings) return { isOpen: true };
    return isStoreOpen(storeSettings.hours_mode, storeSettings.operating_hours);
  }, [storeSettings]);

  const paymentMethods = storeSettings?.payment_methods;
  const availablePaymentMethods = (["pix", "card", "cash"] as const).filter((method) => paymentMethods?.[method]?.enabled);
  const selectedPayment = paymentMethods?.[selectedPaymentMethod];
  const deliveryFee = selectedDeliveryMethod === "delivery" ? deliveryCalc.fee : 0;
  const orderTotal = total + deliveryFee;

  const customerAddress = [
    addressData?.address,
    streetNumber.trim() ? `nº ${streetNumber.trim()}` : "",
    addressComplement.trim(),
    cleanCep ? `CEP ${cleanCep}` : "",
  ].filter(Boolean).join(", ");

  const whatsappMessage = useMemo(() => {
    if (!storeSettings || !items.length) return "";
    const itemDetails = items.map((item) => {
      const details = [
        item.temperature === "cold" ? "Gelada" : item.temperature === "ambient" ? "Natural" : "Sem temperatura",
        item.is_returnable ? (item.has_bottle ? "com casco" : "sem casco") : "",
      ].filter(Boolean).join(", ");
      return `${item.quantity}x ${item.name} (${details})`;
    }).join("\n");
    const changeLine = selectedPaymentMethod === "cash" && cashChangeFor ? `\n*Troco para: ${brl(Number(cashChangeFor))}*` : "";
    return `*Pedido ${customerName.trim()}*\n*WhatsApp:* ${customerWhatsapp.trim()}\n*Recebimento:* ${selectedDeliveryMethod === "pickup" ? "Retirada na Loja" : customerAddress}\n\n*Itens:*\n${itemDetails}\n\n*Taxa de entrega: ${brl(deliveryFee)}*\n*Pagamento: ${selectedPayment?.label ?? selectedPaymentMethod}*${changeLine}${note.trim() ? `\n*Observação:* ${note.trim()}` : ""}\n\n*Total: ${brl(orderTotal)}*\n\nObrigado por comprar conosco!`;
  }, [storeSettings, items, orderTotal, deliveryFee, selectedPaymentMethod, selectedPayment, note, cashChangeFor, customerName, customerWhatsapp, selectedDeliveryMethod, customerAddress]);

  const { mutateAsync: saveOrder, isPending: isSavingOrder } = useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.rpc("submit_checkout_order", {
        p_customer_name: customerName.trim(),
        p_customer_whatsapp: cleanWhatsapp,
        p_customer_address: customerAddress,
        p_delivery_method: selectedDeliveryMethod,
        p_payment_method: selectedPaymentMethod,
        p_delivery_fee: deliveryFee,
        p_cash_change_for: selectedPaymentMethod === "cash" && cashChangeFor ? Number(cashChangeFor) : null,
        p_note: note.trim() || null,
        p_items: items.map((item) => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          temperature: item.temperature,
          is_returnable: item.is_returnable,
          has_bottle: item.has_bottle,
        })),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (orderCode) => {
      toast.success(`Pedido ${orderCode} salvo com sucesso!`);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      clear();
      const phone = storeSettings?.whatsapp_number.replace(/\D/g, "") ?? "";
      if (phone) {
        const whatsappWindow = window.open("about:blank", "_blank");
        if (whatsappWindow) {
          whatsappWindow.opener = null;
          whatsappWindow.location.href = `https://wa.me/${phone.startsWith("55") ? phone : `55${phone}`}?text=${encodeURIComponent(whatsappMessage)}`;
        }
      } else toast.error("Pedido salvo, mas o WhatsApp da loja ainda não está configurado.");
    },
    onError: (error: Error) => toast.error(`Não foi possível salvar o pedido. ${error.message || ""}`),
  });

  const handleFinishOrder = async () => {
    if (count === 0) return toast.error("Carrinho vazio");
    if (customerName.trim().length < 2) return toast.error("Informe seu nome.");
    if (cleanWhatsapp.length < 10 || cleanWhatsapp.length > 13) return toast.error("Informe um WhatsApp válido.");
    if (selectedDeliveryMethod === "delivery" && (!addressData || !streetNumber.trim())) return toast.error("Informe um CEP válido e o número do endereço.");
    if (selectedDeliveryMethod === "delivery" && !deliveryCalc.withinRadius) return toast.error(`Entrega não disponível. ${deliveryCalc.message || "Confira o CEP ou escolha retirada."}`);
    if (!isOpen) return toast.error(`Loja fechada no momento. ${storeSettings?.closed_message || "Confira nosso horário de atendimento."}`);
    if (availablePaymentMethods.length === 0) return toast.error("Nenhuma forma de pagamento está disponível no momento.");
    if (!availablePaymentMethods.includes(selectedPaymentMethod)) return toast.error("Selecione uma forma de pagamento disponível.");
    await saveOrder();
    return undefined;
  };

  if (settingsLoading) {
    return <div className="flex min-h-screen items-center justify-center p-4"><p className="text-sm text-muted-foreground">Carregando configurações da loja…</p></div>;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mb-6">
        <h1 className="mb-2 text-2xl font-extrabold text-foreground">Finalizar Pedido</h1>
        <StoreStatusBadge />
        {!isOpen && <p className="mt-2 text-sm text-accent-red">{storeSettings?.closed_message || "Estamos fechados no momento."}</p>}
      </div>

      <div className="mb-6 rounded-[10px] border border-border bg-card p-5 shadow-card">
        <h2 className="mb-4 text-lg font-bold text-foreground">Seus dados</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-foreground">Nome</label>
            <Input value={customerName} onChange={(event) => setCustomerName(event.target.value)} autoComplete="name" maxLength={120} placeholder="Seu nome" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-foreground">WhatsApp</label>
            <Input value={customerWhatsapp} onChange={(event) => setCustomerWhatsapp(event.target.value)} autoComplete="tel" inputMode="tel" maxLength={20} placeholder="(11) 99999-9999" />
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-[10px] border border-border bg-card p-5 shadow-card">
        <h2 className="mb-4 text-lg font-bold text-foreground">Entrega ou retirada</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-foreground">Tipo de recebimento</label>
            <Select value={selectedDeliveryMethod} onValueChange={(value) => setSelectedDeliveryMethod(value as DeliveryMethod)}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="delivery">Entrega a domicílio</SelectItem>
                {(storeSettings?.allow_pickup ?? true) && <SelectItem value="pickup">Retirada no balcão</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          {selectedDeliveryMethod === "delivery" && <>
            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">CEP de entrega</label>
              <Input value={cep} onChange={(event) => setCep(event.target.value)} placeholder="00000-000" maxLength={9} inputMode="numeric" />
              {viaCepError && <p className="mt-1 text-xs text-accent-red">{viaCepError}</p>}
            </div>
            {addressData && <p className="text-sm text-muted-foreground">{addressData.address}<span className="ml-2 text-xs">Distância estimada: {distanceKm.toFixed(1)} km</span></p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">Número</label>
                <Input value={streetNumber} onChange={(event) => setStreetNumber(event.target.value)} maxLength={20} placeholder="Número" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">Complemento (opcional)</label>
                <Input value={addressComplement} onChange={(event) => setAddressComplement(event.target.value)} maxLength={120} placeholder="Apto, bloco…" />
              </div>
            </div>
          </>}

          {selectedDeliveryMethod === "delivery" && addressData && <div className="rounded-[8px] border border-border bg-background p-3">
            {deliveryCalc.withinRadius ? <p className="text-xs text-muted-foreground">Taxa de entrega: <span className="font-bold">{brl(deliveryCalc.fee)}</span></p> : <p className="text-xs text-accent-red">{deliveryCalc.message || "Entrega não disponível para este endereço."}</p>}
            {storeSettings?.free_shipping_min_order && total < storeSettings.free_shipping_min_order && <p className="mt-1 text-xs text-muted-foreground">Faltam {brl(storeSettings.free_shipping_min_order - total)} para frete grátis.</p>}
          </div>}
        </div>
      </div>

      <div className="mb-6 rounded-[10px] border border-border bg-card p-5 shadow-card">
        <h2 className="mb-4 text-lg font-bold text-foreground">Pagamento</h2>
        {availablePaymentMethods.length > 0 ? <div className="grid gap-2 sm:grid-cols-3">
          {availablePaymentMethods.map((method) => {
            const config = paymentMethods?.[method];
            return <button key={method} type="button" onClick={() => setSelectedPaymentMethod(method)} aria-pressed={selectedPaymentMethod === method} className={`rounded-[8px] border px-3 py-3 text-sm font-semibold ${selectedPaymentMethod === method ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}>
              {config?.label ?? method}
            </button>;
          })}
        </div> : <p className="text-sm text-muted-foreground">Nenhuma forma de pagamento está habilitada.</p>}
        {selectedPaymentMethod === "cash" && paymentMethods?.cash?.allow_change && <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-foreground">Troco para quanto? (opcional)</label>
          <Input type="number" min={orderTotal} step="0.01" value={cashChangeFor} onChange={(event) => setCashChangeFor(event.target.value)} placeholder="Ex: 100,00" />
        </div>}
      </div>

      <div className="mb-6 rounded-[10px] border border-border bg-card p-5 shadow-card">
        <h2 className="mb-4 text-lg font-bold text-foreground">Resumo do pedido</h2>
        <div className="space-y-2">
          {items.map((item, index) => <div key={`${item.id}-${item.temperature}-${item.has_bottle}-${index}`} className="flex justify-between gap-2 text-sm">
            <span>{item.quantity}x {item.name}{item.temperature === "cold" ? " · Gelada" : item.temperature === "ambient" ? " · Natural" : ""}{item.is_returnable ? item.has_bottle ? " · Com casco" : " · +casco" : ""}</span>
            <span className="shrink-0 font-semibold">{brl(item.price * item.quantity)}</span>
          </div>)}
          <div className="flex justify-between border-t border-border pt-2 text-sm"><span>Subtotal</span><span>{brl(total)}</span></div>
          <div className="flex justify-between text-sm"><span>Entrega</span><span>{brl(deliveryFee)}</span></div>
          <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{brl(orderTotal)}</span></div>
        </div>
        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-foreground">Observação (opcional)</label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Alguma instrução para o pedido?" />
        </div>
      </div>

      <div className="flex gap-3">
        <Link to="/" className="flex-1"><Button type="button" variant="outline" className="w-full">Continuar comprando</Button></Link>
        <Button type="button" onClick={handleFinishOrder} disabled={isSavingOrder || count === 0} className="flex-1">
          {isSavingOrder ? "Finalizando…" : "Finalizar Pedido"}
        </Button>
      </div>
    </div>
  );
}
