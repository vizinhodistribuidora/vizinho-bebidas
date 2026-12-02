import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle, MapPin, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/app/cart-context";
import { useCustomer, addressText, emptyAddress, type SavedAddress } from "@/components/app/customer-context";
import { AddressEditor } from "@/components/app/address-editor";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { useActiveProducts } from "@/hooks/use-public-products";
import { usePublicCatalogSales } from "@/hooks/use-public-offers";
import { supabase } from "@/lib/supabase";
import { brl } from "@/lib/format";
import { cartSummary, checkoutItemsSubtotal } from "@/lib/cart";
import { saveLastOrder } from "@/lib/last-order";
import { deliveryQuote } from "@/lib/checkout";
import { geocodeAddress } from "@/lib/address";
import { isStoreOpen } from "@/lib/store-settings";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StoreStatusBadge } from "@/components/app/store-status-badge";

const schema = z.object({ name: z.string().trim().min(2, "Informe seu nome.").max(120), whatsapp: z.string().refine((v) => /^(55)?\d{10,11}$/.test(v.replace(/\D/g, "")), "Informe um WhatsApp com DDD."), delivery: z.enum(["delivery", "pickup"]), payment: z.enum(["pix", "card", "cash"]), change: z.string(), note: z.string().max(500) });
type Values = z.infer<typeof schema>;

function formatWhatsApp(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  const split = digits.length > 10 ? 7 : 6;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, split)}-${digits.slice(split)}`;
}

export const Route = createFileRoute("/checkout")({ head: () => ({ meta: [{ title: "Finalizar pedido — Vizinho Distribuidora" }, { name: "description", content: "Escolha entrega e pagamento, sem login ou senha." }] }), component: Checkout });

function Checkout() {
  const customer = useCustomer();
  const cart = useCart();
  const settingsQuery = useStoreSettings();
  if (!customer.ready || !cart.ready || settingsQuery.isLoading) return <p className="p-6">Preparando seu pedido…</p>;
  if (!settingsQuery.data) return <div className="p-6"><p>Não foi possível carregar as configurações da loja.</p><Button onClick={() => void settingsQuery.refetch()}>Tentar novamente</Button></div>;
  return <CheckoutForm />;
}

function CheckoutForm() {
  const { profile, save } = useCustomer();
  const { items, clear, setOpen } = useCart();
  const { data: settings } = useStoreSettings();
  const availablePayments = (["pix", "card", "cash"] as const).filter((method) => settings?.payment_methods[method]?.enabled);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: profile.name, whatsapp: formatWhatsApp(profile.whatsapp), delivery: "delivery", payment: availablePayments[0] ?? "pix", change: "", note: "" } });
  const values = form.watch();
  const whatsappField = form.register("whatsapp");
  const [addresses, setAddresses] = useState(profile.addresses);
  const [selectedId, setSelectedId] = useState(profile.defaultAddressId ?? profile.addresses[0]?.id ?? null);
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const [receipt, setReceipt] = useState<{ code: string; url: string } | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const request = useRef<{ fingerprint: string; id: string } | null>(null);
  const geocodeRequest = useRef<string | null>(null);
  const busy = useRef(false);
  const selectedAddress = addresses.find((a) => a.id === selectedId) ?? null;
  const productsQuery = useActiveProducts();
  const catalogSalesQuery = usePublicCatalogSales();
  const products = productsQuery.data ?? [];
  const catalogSurcharges = new Map((catalogSalesQuery.data ?? []).filter((sale) => sale.product_id).map((sale) => [sale.product_id!, sale.acrescimo_cartao]));
  const productSubtotal = checkoutItemsSubtotal(items, products, values.payment, catalogSurcharges);
  const quote = settings ? deliveryQuote(settings, selectedAddress, productSubtotal) : { fee: 0, available: false, message: "" };

  useEffect(() => {
    if (!settings || !selectedAddress || selectedAddress.lat != null || selectedAddress.lng != null || !selectedAddress.street.trim() || !selectedAddress.number.trim() || !selectedAddress.neighborhood.trim() || !selectedAddress.city.trim() || !selectedAddress.state.trim()) {
      setGeocoding(false);
      geocodeRequest.current = null;
      return;
    }
    const requestKey = `${selectedAddress.id}:${selectedAddress.street}:${selectedAddress.number}:${selectedAddress.neighborhood}:${selectedAddress.city}:${selectedAddress.state}`;
    if (geocodeRequest.current === requestKey) return;
    geocodeRequest.current = requestKey;
    setGeocoding(true);
    void geocodeAddress(selectedAddress).then((point) => {
      if (!point || geocodeRequest.current !== requestKey) return;
      setAddresses((current) => current.map((address) => address.id === selectedAddress.id ? { ...address, ...point } : address));
    }).catch(() => {
      // O checkout mantém a taxa estimada disponível quando o serviço de mapas falha.
    }).finally(() => {
      if (geocodeRequest.current === requestKey) setGeocoding(false);
    });
  }, [settings, selectedAddress?.id, selectedAddress?.street, selectedAddress?.number, selectedAddress?.neighborhood, selectedAddress?.city, selectedAddress?.state, selectedAddress?.lat, selectedAddress?.lng]);
  const fee = values.delivery === "pickup" ? 0 : quote.fee;
  const orderTotal = productSubtotal + fee;
  const open = settings ? isStoreOpen(settings.hours_mode, settings.operating_hours).isOpen : false;
  const cashEnabled = values.payment === "cash" && settings?.payment_methods.cash.allow_change;

  const finish = useMutation({
    mutationFn: async (submitted: Values) => {
      if (!supabase || !settings) throw new Error("Serviço indisponível.");
      if (!items.length) throw new Error("Sua sacola está vazia.");
      if (productsQuery.isLoading || productsQuery.isError || catalogSalesQuery.isLoading || catalogSalesQuery.isError) throw new Error("Não foi possível confirmar os valores dos produtos. Tente novamente.");
      const submittedProductSubtotal = checkoutItemsSubtotal(items, products, submitted.payment, catalogSurcharges);
      if (submittedProductSubtotal < 20) throw new Error(`O pedido mínimo é de R$ 20,00 em produtos (sem contar a taxa de entrega). Faltam ${brl(20 - submittedProductSubtotal)} para atingir o mínimo.`);
      if (editing) throw new Error("Salve ou cancele a edição do endereço antes de finalizar.");
      if (!open) throw new Error(settings.closed_message || "Loja fechada no momento.");
      if (!availablePayments.includes(submitted.payment)) throw new Error("Escolha uma forma de pagamento habilitada.");
      if (submitted.delivery === "pickup" && !settings.allow_pickup) throw new Error("Retirada indisponível.");
      if (submitted.delivery === "delivery" && !selectedAddress) throw new Error("Adicione um endereço de entrega.");
      if (submitted.payment === "card" && !items.some((item) => item.combo_group)) throw new Error("Preço do cartão atualizado. Revise os produtos e finalize novamente.");
      let address = selectedAddress;
      if (submitted.delivery === "delivery" && address && (address.lat == null || address.lng == null)) {
        try { const point = await geocodeAddress(address); if (point) address = { ...address, ...point }; } catch { /* Manual checkout remains available with the disclosed fallback fee. */ }
      }
      const finalQuote = deliveryQuote(settings, address, submittedProductSubtotal);
      if (submitted.delivery === "delivery" && !finalQuote.available) throw new Error(`${finalQuote.message} A loja confirmará a entrega pelo WhatsApp.`);
      const finalFee = submitted.delivery === "pickup" ? 0 : finalQuote.fee;
      if (Math.abs(finalFee - fee) > 0.009) {
        if (address) setAddresses((prev) => prev.map((a) => a.id === address.id ? address : a));
        throw new Error("Localização encontrada e frete atualizado. Confira o total e finalize novamente.");
      }
      const change = cashEnabled && submitted.change ? Number(submitted.change.replace(",", ".")) : null;
      if (change != null && (!Number.isFinite(change) || change < submittedProductSubtotal + finalFee)) throw new Error("O troco deve ser para um valor igual ou maior que o total.");
      const nextAddresses = address ? addresses.map((a) => a.id === address.id ? address : a) : addresses;
      const stored = save({ ...profile, name: submitted.name, whatsapp: submitted.whatsapp, addresses: nextAddresses, defaultAddressId: selectedId ?? profile.defaultAddressId });
      if (!stored) toast.warning("O navegador bloqueou o salvamento local. Seu pedido pode continuar normalmente.");
      const payload = {
        p_customer: { name: submitted.name, whatsapp: submitted.whatsapp.replace(/\D/g, ""), device_id: profile.deviceId },
        p_address: submitted.delivery === "delivery" && address ? { ...address } : null,
        p_delivery_method: submitted.delivery, p_payment_method: submitted.payment,
        p_cash_change_for: change,
        p_note: [submitted.note.trim(), ...items.filter((item) => item.offer_choice).map((item) => `${item.name}: ${item.offer_choice}`)].filter(Boolean).join(" | ").slice(0, 500) || null,
        p_items: items.map((item) => ({ product_id: item.id, quantity: item.quantity, unit_price: item.price + (submitted.payment === "card" && !item.combo_group ? (catalogSurcharges.get(item.id) ?? products.find((product) => product.id === item.id)?.card_surcharge ?? 0) : 0), temperature: item.temperature, has_bottle: item.has_bottle, flavor: item.flavor ?? null, combo_group: item.combo_group ?? null, combo_role: item.combo_role ?? null })),
      };
      const fingerprint = JSON.stringify(payload);
      if (request.current?.fingerprint !== fingerprint) {
        let id = crypto.randomUUID();
        try {
          const previous = JSON.parse(localStorage.getItem("vizinho-checkout-request") ?? "null") as { fingerprint?: string; id?: string } | null;
          if (previous?.fingerprint === fingerprint && previous.id) id = previous.id as typeof id;
          localStorage.setItem("vizinho-checkout-request", JSON.stringify({ fingerprint, id }));
        } catch { /* Request identity still survives retries during this session. */ }
        request.current = { fingerprint, id };
      }
      const { data, error } = await supabase.rpc("submit_app_order", { ...payload, p_request_id: request.current.id });
      if (error) throw new Error(error.message);
      if (!data?.code) throw new Error("Resposta do pedido inválida. Tente novamente sem alterar a sacola.");
      const payment = settings.payment_methods[submitted.payment];
      const paymentInstruction = submitted.payment === "card" ? "Cobrança no cartão com o motoboy na entrega." : submitted.payment === "pix" ? "Aguardarei a chave Pix pelo WhatsApp e enviarei o comprovante após pagar." : "Pagamento em dinheiro ao motoboy na entrega.";
      const message = `*Pedido ${data.code} — Vizinho Distribuidora*\n\n*Cliente:* ${submitted.name}\n*WhatsApp:* ${formatWhatsApp(submitted.whatsapp)}\n*Recebimento:* ${submitted.delivery === "pickup" ? `Retirada na loja${settings.store_address ? ` — ${settings.store_address}` : ""}` : addressText(address!)}\n\n*Itens:*\n${cartSummary(items)}\n\n*Subtotal:* ${brl(data.total - data.delivery_fee)}\n*Entrega:* ${brl(data.delivery_fee)}\n*Total:* ${brl(data.total)}\n*Pagamento:* ${payment.label}\n${paymentInstruction}${change != null ? `\n*Troco para:* ${brl(change)}` : ""}${payment.note ? `\n${payment.note}` : ""}${submitted.note.trim() ? `\n*Observação:* ${submitted.note.trim()}` : ""}\n\nPedido registrado. Aguardo confirmação da loja.`;
      return { code: data.code, url: `https://wa.me/5532991539918?text=${encodeURIComponent(message)}` };
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = form.handleSubmit(async (submitted) => {
    if (busy.current) return;
    busy.current = true;
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    try {
      const result = await finish.mutateAsync(submitted);
      setReceipt(result);
      saveLastOrder(items);
      clear();
      try { localStorage.removeItem("vizinho-checkout-request"); } catch { /* Optional cleanup. */ }
      if (popup) popup.location.href = result.url;
      toast.success(`Pedido ${result.code} registrado! Envie a mensagem no WhatsApp.`);
    } catch { popup?.close(); } finally { busy.current = false; }
  });

  if (receipt) return <main className="mx-auto max-w-xl space-y-5 p-5 py-12"><CheckCircle className="size-12 text-foreground" /><h1 className="text-2xl font-extrabold">Pedido {receipt.code} registrado!</h1><p className="text-sm text-muted-foreground">Agora envie a mensagem no WhatsApp para a loja confirmar seu pedido. Se a janela não abriu, use o botão abaixo.</p><Button asChild className="w-full"><a href={receipt.url} target="_blank" rel="noopener noreferrer">Enviar pedido pelo WhatsApp</a></Button><Button asChild variant="outline" className="w-full"><Link to="/">Voltar à loja</Link></Button></main>;
  if (!items.length) return <main className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-2xl font-bold">Sua sacola está vazia</h1><Button asChild><Link to="/">Escolher produtos</Link></Button></main>;
  return <main className="mx-auto min-h-screen max-w-2xl p-4 pb-12"><header className="mb-5"><Button asChild variant="ghost" className="mb-3 -ml-3"><Link to="/" onClick={() => setOpen(true)}><ArrowLeft className="size-4" />Voltar à sacola</Link></Button><h1 className="text-3xl font-extrabold sm:text-4xl">Finalizar pedido</h1><p className="my-2 text-sm text-muted-foreground">Finalize sua compra em poucos passos e acompanhe a confirmação pelo WhatsApp.</p><StoreStatusBadge />{!open && <p className="mt-2 text-sm text-accent-red">{settings?.closed_message}</p>}</header>
    <div className="space-y-4">
      <section className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card"><h2 className="font-bold">Seus dados</h2><label className="block text-sm">Nome<Input {...form.register("name")} maxLength={120} autoComplete="name" />{form.formState.errors.name && <span className="text-xs text-accent-red">{form.formState.errors.name.message}</span>}</label><label className="block text-sm">WhatsApp<Input {...whatsappField} onChange={(event) => form.setValue("whatsapp", formatWhatsApp(event.target.value), { shouldValidate: true, shouldDirty: true })} maxLength={16} inputMode="tel" autoComplete="tel" placeholder="(32) 99999-9999" />{form.formState.errors.whatsapp && <span className="text-xs text-accent-red">{form.formState.errors.whatsapp.message}</span>}</label><p className="text-xs text-muted-foreground">Salvos neste dispositivo para facilitar seus próximos pedidos.</p></section>
      <section className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card"><h2 className="font-bold">Entrega ou retirada</h2><div className="flex gap-2"><Button type="button" variant={values.delivery === "delivery" ? "default" : "outline"} onClick={() => form.setValue("delivery", "delivery")}>Entrega</Button>{settings?.allow_pickup && <Button type="button" variant={values.delivery === "pickup" ? "default" : "outline"} onClick={() => form.setValue("delivery", "pickup")}>Retirada na loja</Button>}</div>
        {values.delivery === "pickup" ? <p className="text-sm text-muted-foreground">Sem taxa de entrega. {settings?.store_address || "Combine a retirada com a loja pelo WhatsApp."}</p> : <>
          {addresses.map((address) => <div key={address.id} className={`rounded-[8px] border p-3 ${selectedId === address.id ? "border-primary bg-primary/10" : ""}`}><label className="flex cursor-pointer items-start gap-2 text-sm"><input type="radio" name="saved-address" checked={selectedId === address.id} onChange={() => setSelectedId(address.id)} className="mt-1" /><span><strong>{address.label || "Endereço"}</strong><span className="block text-xs text-muted-foreground">{addressText(address)}</span></span></label><Button type="button" variant="ghost" size="sm" onClick={() => setEditing(address)}><Pencil className="mr-1 size-3" />Editar</Button></div>)}
          {!editing && <Button type="button" variant="outline" className="w-full" onClick={() => setEditing(emptyAddress())}><Plus className="mr-2 size-4" />{addresses.length ? "Novo endereço" : "Adicionar endereço / usar localização"}</Button>}
          {editing && <div><AddressEditor key={editing.id} initial={editing} onCancel={() => setEditing(null)} onSave={(address) => { setAddresses((prev) => [...prev.filter((a) => a.id !== address.id), address]); setSelectedId(address.id); setEditing(null); }} /></div>}
          {selectedAddress && <div className="rounded-[8px] bg-background p-3 text-xs"><p className={quote.available ? "text-muted-foreground" : "text-accent-red"}><MapPin className="mr-1 inline size-3" />{geocoding ? "Calculando a distância e atualizando o frete…" : quote.message}</p><p className="mt-1 font-bold">Entrega: {brl(fee)}</p></div>}
        </>}
      </section>
      <section className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card"><h2 className="font-bold">Pagamento</h2><div className="flex flex-wrap gap-2">{availablePayments.map((method) => <Button key={method} type="button" variant={values.payment === method ? "default" : "outline"} aria-pressed={values.payment === method} onClick={() => form.setValue("payment", method)}>{settings?.payment_methods[method].label}</Button>)}</div>{!availablePayments.length && <p className="text-sm text-accent-red">Nenhum pagamento habilitado no momento.</p>}<p className="rounded-[8px] bg-background p-3 text-sm text-muted-foreground">{values.payment === "card" ? "A cobrança no cartão será feita pelo motoboy no momento da entrega." : values.payment === "pix" ? "A chave Pix será enviada pelo WhatsApp. Após pagar, envie o comprovante por lá." : values.payment === "cash" ? "O pagamento em dinheiro será feito ao motoboy na entrega." : "Selecione uma forma de pagamento."}</p>{settings?.payment_methods[values.payment]?.note && <p className="text-xs text-muted-foreground">{settings.payment_methods[values.payment].note}</p>}{cashEnabled && <label className="block text-sm">Troco para (opcional)<Input {...form.register("change")} inputMode="decimal" placeholder="Ex.: 100,00" /></label>}</section>
      <section className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card"><div className="flex items-center justify-between"><h2 className="font-bold">Resumo</h2><Button type="button" size="sm" variant="ghost" onClick={() => setOpen(true)}>Editar sacola</Button></div><p className="whitespace-pre-line text-sm leading-relaxed">{cartSummary(items)}</p><div className="space-y-1 border-t pt-3 text-sm"><p className="flex justify-between"><span>Subtotal</span><span>{brl(productSubtotal)}</span></p><p className="flex justify-between"><span>Entrega</span><span>{brl(fee)}</span></p><p className="flex justify-between text-lg font-extrabold"><span>Total</span><span>{brl(orderTotal)}</span></p></div><label className="block text-sm">Observações (opcional)<Input {...form.register("note")} maxLength={500} placeholder="Referência, instruções para entrega…" /></label></section>
      <Button type="button" onClick={() => void submit()} className="w-full" disabled={finish.isPending || !open || !availablePayments.length}>{finish.isPending ? "Registrando pedido…" : "Finalizar e enviar pelo WhatsApp"}</Button><p className="text-center text-xs text-muted-foreground">O pedido é salvo antes de abrir o WhatsApp. A loja confirma disponibilidade e entrega na conversa.</p><Button asChild variant="outline" className="w-full"><Link to="/">Continuar comprando</Link></Button>
    </div>
  </main>;
}
