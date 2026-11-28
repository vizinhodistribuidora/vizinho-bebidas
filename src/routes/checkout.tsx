import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useCart } from "@/components/app/cart-context";
import { toast } from "sonner";
import { useRouter } from "@tanstack/react-router";
import { useAdminSession } from "@/hooks/use-admin-session";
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
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { StoreStatusBadge } from "@/components/app/store-status-badge";

type CheckoutProduct = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type CheckoutFormValues = {
  cep: string;
  selectedDeliveryMethod: "delivery" | "pickup";
};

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
  const router = useRouter();
  const { items, count, total, clear } = useCart();
  const { session } = useAdminSession();

  // Buscar configurações da loja
  const { data: storeSettings, isLoading: settingsLoading } = useStoreSettings();

  // Se ainda não carregou, mostrar estado inicial
  if (settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">Carregando configurações da loja…</p>
      </div>
    );
  }

  const pm = storeSettings?.payment_methods ?? { pix: { enabled: false }, card: { enabled: false }, cash: { enabled: false } };

  // Estado do formulário
  const [cep, setCep] = useState("");
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"pix" | "card" | "cash">("pix");
  const [viaCepError, setViaCepError] = useState<string | null>(null);
  const [addressData, setAddressData] = useState<{
    address: string;
    lat: number;
    lng: number;
  } | null>(null);

  const cleanCep = cep.replace(/\D/g, "");

  // Buscar endereço via ViaCEP quando o CEP mudar
  useEffect(() => {
    if (cleanCep.length === 8) {
      void fetchAddressViaCEP(cleanCep).then((data) => {
        if (data.error) {
          setViaCepError(data.error);
        } else {
          setAddressData({
            address: data.address,
            lat: data.lat,
            lng: data.lng,
          });
        }
      });
    } else {
      setViaCepError(null);
      setAddressData(null);
    }
  }, [cleanCep]);

  // Calcular distância e taxa
  const distanceKm = useMemo(() => {
    if (!addressData || !storeSettings?.store_lat || !storeSettings?.store_lng) return 0;
    return calculateDistanceKm(
      storeSettings.store_lat,
      storeSettings.store_lng,
      addressData.lat,
      addressData.lng
    );
  }, [addressData, storeSettings?.store_lat, storeSettings?.store_lng]);

  const deliveryCalc = useMemo(() => {
    if (!addressData || distanceKm <= 0 || !storeSettings) return { fee: 0, withinRadius: false, message: "" };
    return calculateDeliveryFee(distanceKm, storeSettings.delivery_tiers, storeSettings.max_delivery_radius_km);
  }, [distanceKm, storeSettings?.delivery_tiers, storeSettings?.max_delivery_radius_km]);

  // Status da loja
  const { isOpen } = useMemo(() => {
    if (!storeSettings) return { isOpen: true };
    return isStoreOpen(storeSettings.hours_mode, storeSettings.operating_hours);
  }, [storeSettings]);

  // Gerar mensagem WhatsApp
  const whatsappMessage = useMemo(() => {
    if (count === 0 || !isOpen || !storeSettings) return "";
    return generateWhatsAppMessage(
      items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
      })),
      total,
      deliveryCalc.fee,
      selectedPaymentMethod,
      storeSettings.payment_methods,
    );
  }, [items, count, total, isOpen, selectedPaymentMethod, storeSettings]);

  // Mutação para salvar pedido
  const { mutateAsync: saveOrder, isPending: isSavingOrder } = useMutation({
    mutationFn: async (orderData: {
      customer_cep: string;
      customer_address: string;
      distance_km: number;
      delivery_fee: number;
      payment_method: string;
      note: string;
      items: CheckoutProduct[];
      total: number;
    }) => {
      if (!supabase) throw new Error("Supabase não configurado");

      const { data, error } = await supabase
        .from("orders")
        .insert({
          user_id: session?.user?.id ?? null,
          status: "pending",
          total: orderData.total,
          channel: "app",
          delivery_fee: orderData.delivery_fee,
          payment_method: orderData.payment_method,
          note: orderData.note,
        })
        .select("*")
        .single();

      if (error) throw error;

      // Inserir itens do pedido
      if (orderData.items.length > 0) {
        await supabase.from("order_items").insert(
          orderData.items.map((item) => ({
            order_id: data.id,
            product_id: item.id,
            product_name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
          }))
        );
      }

      return data as any;
    },
    onSuccess: () => {
      toast.success("Pedido salvo com sucesso!");
      clear();
      setTimeout(() => {
        const whatsappUrl = `https://wa.me/5511999999999?text=${encodeURIComponent(whatsappMessage || "Pedido Vizinho Distribuidora")}`;
        window.open(whatsappUrl, "_blank");
      }, 1000);
    },
    onError: (error: Error) => {
          toast.error("Não foi possível salvar o pedido. " + (error.message || ""));
        },
  });

  // Função para finalizar pedido
  const handleFinishOrder = async () => {
    if (count === 0) {
      toast.error("Carrinho vazio");
      return;
    }

    // Verificar se loja está aberta
    if (!isOpen) {
      toast.error("Loja fechada no momento. " + (storeSettings?.closed_message || "Confira nosso horário de atendimento."));
      return;
    }

    // Verificar se está dentro do raio de entrega
    if (selectedDeliveryMethod === "delivery" && !deliveryCalc.withinRadius) {
      toast.error("Entrega não disponível para este endereço. " + (deliveryCalc.message || "Tente retirada no balcão."));
      return;
    }

    // Montar dados do pedido
    const orderTotal = total + (deliveryCalc.fee ?? 0);

    await saveOrder({
          customer_cep: cleanCep,
          customer_address: addressData?.address || cep,
          distance_km: distanceKm,
          delivery_fee: deliveryCalc.fee ?? 0,
          payment_method: selectedPaymentMethod,
          note: "",
          items: items as CheckoutProduct[],
          total: orderTotal,
        });
  };

  return (
    <div className="min-h-screen bg-background p-4">
      {/* Header com status da loja */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-foreground mb-2">
          Finalizar Pedido
        </h1>
        <StoreStatusBadge />
        {!isOpen && (
          <p className="mt-2 text-sm text-accent-red">
            {storeSettings?.closed_message || "Estamos fechados no momento."}
          </p>
        )}
      </div>

      {/* Formulário de CEP e entrega */}
      <div className="rounded-[10px] border border-border bg-card p-5 shadow-card mb-6">
        <h2 className="text-lg font-bold text-foreground mb-4">Dados de Entrega</h2>

        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          {/* CEP */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              CEP de entrega
            </label>
            <Input
              value={cep}
              onChange={(e) => setCep(e.target.value)}
              placeholder="00000-000"
              maxLength={9}
            />
            {viaCepError && (
              <p className="mt-1 text-xs text-accent-red">{viaCepError}</p>
            )}
          </div>

          {/* Endereço auto-completo */}
          {addressData && (
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Endereço encontrado
              </label>
              <p className="text-sm text-muted-foreground">{addressData.address}</p>
              <p className="text-[10px] text-muted-foreground">
                Distância da loja: <span className="font-bold">{distanceKm.toFixed(1)} km</span>
              </p>
            </div>
          )}

          {/* Modo entrega vs retirada */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Selecione o tipo de recebimento
            </label>
            <Select value={selectedDeliveryMethod} onValueChange={(value) => setSelectedDeliveryMethod(value as "delivery" | "pickup")}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="delivery">Entrega a domicílio</SelectItem>
                <SelectItem value="pickup">Retirada no balcão</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Mostrar taxa e condições */}
          {addressData && !isNaN(distanceKm) && distanceKm > 0 && (
            <div className="p-3 border rounded-[8px] mb-4" style={{ background: "#FAF9F6" }}>
              {selectedDeliveryMethod === "delivery" ? (
                <>
                  {deliveryCalc.withinRadius ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-1">
                        Taxa de entrega: <span className="font-bold">R$ {deliveryCalc.fee?.toFixed(2).replace(".", ",")}</span>
                      </p>
                      {storeSettings?.free_shipping_min_order && (
                        <p className="text-xs text-muted-foreground">
                          Faltam <span className="font-bold">R$ {(
                            storeSettings.free_shipping_min_order - total
                          ).toFixed(2).replace(".", ",")}</span>
                          para frete grátis (mínimo {storeSettings.free_shipping_min_order.toFixed(2).replace(".", ",")})
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-accent-red">
                      {deliveryCalc.message || "Entrega não disponível para este endereço"}
                    </p>
                  )}
                  {!deliveryCalc.withinRadius && (
                    <p className="text-xs text-muted-foreground">
                      Raio máximo: {storeSettings?.max_delivery_radius_km} km
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Retirada no balcão disponível (confira horário de funcionamento)
                </p>
              )}
            </div>
          )}

          {/* Formas de pagamento disponíveis */}
                    <div>
                      <label className="block text-sm font-semibold text-foreground mb-2">
                        Forma de pagamento
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {["pix", "card", "cash"].map((method) => {
                          const methodConfig = pm[method as keyof typeof pm];
                          if (!methodConfig?.enabled) return null;
                          const isSelected = selectedPaymentMethod === method;
                          return (
                            <button
                              key={method}
                              type="button"
                              onClick={() => setSelectedPaymentMethod(method as "pix" | "card" | "cash")}
                              className={`flex items-center gap-2 rounded-[8px] border px-3 py-2 text-sm transition-colors ${
                                method === "cash" && !isOpen
                                  ? "border-border bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                  : isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border bg-card text-foreground hover:border-primary/50"
                              }`}
                              disabled={method === "cash" && !isOpen}
                            >
                              <span className="size-4">{method === "pix" ? "💳" : method === "card" ? "💳" : "💵"}</span>
                              <span className="font-semibold text-foreground">{methodConfig.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

          {/* Campo de troco apenas quando Dinheiro está ativo */}
          {pm.cash?.enabled && selectedDeliveryMethod !== "pickup" && (
            <div className="mt-3 p-3 border rounded-[8px] bg-card shadow-sm">
              <label className="block text-[10px] text-muted-foreground mb-1">
                Troco para quanto?
              </label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="Ex: 20,00"
                className="w-full rounded-[8px] border border-input bg-card px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Somente disponível quando forma de pagamento for Dinheiro.
              </p>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <Link to="/" className="flex-1">
                          <Button
                            type="button"
                            variant="outline"
                            className={`flex-1 rounded-[8px] px-4 py-2 font-bold transition-colors border border-border bg-white/10 text-foreground hover:bg-white/20`}
                          >
                            Continuar comprando
                          </Button>
                        </Link>
            <Button
              type="button"
              onClick={handleFinishOrder}
              disabled={isSavingOrder}
              className={`flex-1 rounded-[8px] px-4 py-2 font-bold transition-colors bg-primary text-primary-foreground hover:brightness-95`}
            >
              {isSavingOrder ? "Finalizando…" : "Finalizar Pedido"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}