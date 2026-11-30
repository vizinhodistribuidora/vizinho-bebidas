"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useOrders, useToggleOrderStatus } from "@/hooks/use-orders";
import { useInventory } from "@/hooks/use-admin-products";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAdminSession } from "@/hooks/use-admin-session";
import { brl } from "@/lib/format";
import { Plus, Trash2, Edit, MessageSquare, Loader2, Package, Phone, MapPin, CreditCard } from "lucide-react";
import type { Order, OrderItem, OrderStatus, OrderChannel, Product } from "@/lib/database.types";

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  delivering: "Em entrega",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const statusColors: Record<OrderStatus, string> = {
  pending: "bg-accent-red text-accent-red-foreground",
  confirmed: "bg-primary text-primary-foreground",
  delivering: "bg-blue-500 text-white",
  completed: "bg-green-500 text-white",
  cancelled: "bg-muted text-muted-foreground",
};

const channelLabels: Record<OrderChannel, string> = {
  app: "App",
  physical_store: "Loja Física",
};

const channelColors: Record<OrderChannel, string> = {
  app: "bg-purple-100 text-purple-800",
  physical_store: "bg-orange-100 text-orange-800",
};

const statusFilters: { value: OrderStatus | "all" | "in_progress"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "in_progress", label: "Em andamento" },
  { value: "completed", label: "Concluídos" },
  { value: "cancelled", label: "Cancelados" },
];

const channelFilters: { value: OrderChannel | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "app", label: "App" },
  { value: "physical_store", label: "Loja Física" },
];

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatWhatsApp(phone: string) {
  const clean = phone.replace(/\D/g, "");
  if (clean.length === 11) return `(${clean.slice(0, 2)}) ${clean.slice(2, 7)}-${clean.slice(7)}`;
  if (clean.length === 10) return `(${clean.slice(0, 2)}) ${clean.slice(2, 6)}-${clean.slice(6)}`;
  return phone;
}

function openWhatsApp(phone: string) {
  const clean = phone.replace(/\D/g, "");
  window.open(`https://wa.me/55${clean}`, "_blank");
}

export function AdminOrders() {
  const { isAuthorized } = useAdminSession();
  const queryClient = useQueryClient();
  const { products } = useInventory();
  const { data: orders, isLoading } = useOrders();
  const { mutateAsync: toggleStatus, isPending: isToggling } = useToggleOrderStatus();

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all" | "in_progress">("all");
  const [channelFilter, setChannelFilter] = useState<OrderChannel | "all">("all");
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter((order) => {
      const statusMatch = statusFilter === "all"
        || (statusFilter === "in_progress" ? order.status === "confirmed" || order.status === "delivering" : order.status === statusFilter);
      const channelMatch = channelFilter === "all" || order.channel === channelFilter;
      return statusMatch && channelMatch;
    });
  }, [orders, statusFilter, channelFilter]);

  const handleStatusChange = async (order: Order, newStatus: OrderStatus) => {
    try {
      await toggleStatus({ orderId: order.id, newStatus });
      toast.success(`Status alterado para ${statusLabels[newStatus]}.`);
    } catch {
      // handled by mutation
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold">Pedidos</h2>
        <div className="rounded-[10px] border border-border bg-card p-8 text-center shadow-card">
          <Loader2 className="mx-auto size-6 animate-spin text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Carregando pedidos…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Pedidos</h2>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-[8px] border border-border bg-card p-1 shadow-card">
            {statusFilters.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-bold transition-colors ${
                  statusFilter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-[8px] border border-border bg-card p-1 shadow-card">
            {channelFilters.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setChannelFilter(f.value)}
                className={`shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-bold transition-colors ${
                  channelFilter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {filteredOrders.length === 0 ? (
          <div className="rounded-[10px] border border-border bg-card p-8 text-center shadow-card">
            <Package className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-2 text-sm font-semibold text-foreground">Nenhum pedido encontrado</p>
            <p className="mt-1 text-xs text-muted-foreground">Os pedidos aparecerão aqui assim que forem feitos.</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onView={() => setViewingOrder(order)}
              onEdit={() => setEditingOrder(order)}
              onStatusChange={handleStatusChange}
              isToggling={isToggling}
            />
          ))
        )}
      </div>

      <OrderViewModal order={viewingOrder} onClose={() => setViewingOrder(null)} onEdit={(o) => { setViewingOrder(null); setEditingOrder(o); }} />

      <OrderEditModal
        open={!!editingOrder}
        order={editingOrder}
        products={products?.data ?? []}
        onClose={() => setEditingOrder(null)}
        isAuthorized={isAuthorized}
        onSaved={() => {
          setEditingOrder(null);
          void queryClient.invalidateQueries({ queryKey: ["orders"] });
        }}
      />
    </div>
  );
}

function OrderCard({
  order,
  onView,
  onEdit,
  onStatusChange,
  isToggling,
}: {
  order: Order;
  onView: () => void;
  onEdit: () => void;
  onStatusChange: (order: Order, newStatus: OrderStatus) => void;
  isToggling: boolean;
}) {
  const items = order.order_items ?? [];
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);

  const nextStatus: Record<OrderStatus, OrderStatus | null> = {
    pending: "confirmed",
    confirmed: "delivering",
    delivering: "completed",
    completed: null,
    cancelled: null,
  };

  const next = nextStatus[order.status];

  return (
    <div className="rounded-[10px] border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-extrabold text-foreground">{order.order_code}</span>
            <Badge className={statusColors[order.status]}>{statusLabels[order.status]}</Badge>
            <Badge variant="outline" className={channelColors[order.channel]}>{channelLabels[order.channel]}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{formatDate(order.created_at)}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold text-foreground">{brl(order.total)}</p>
          <p className="text-[10px] text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "itens"}</p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <span className="font-semibold text-foreground">{order.customer_name || "Cliente"}</span>
        </div>
        {order.customer_whatsapp && (
          <button
            type="button"
            onClick={() => openWhatsApp(order.customer_whatsapp)}
            className="flex items-center gap-1.5 text-left text-primary hover:underline"
          >
            <Phone className="size-3.5" /> {formatWhatsApp(order.customer_whatsapp)}
          </button>
        )}
        <div className="flex items-center gap-1.5 text-muted-foreground sm:col-span-2">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{order.customer_address || "Retirada na Loja"}</span>
        </div>
        {order.payment_method && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CreditCard className="size-3.5" />
            <span>{order.payment_method}</span>
            {order.cash_change_for !== null && order.cash_change_for !== undefined && <span>· Troco para {brl(order.cash_change_for)}</span>}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="mt-3 space-y-1 rounded-[8px] border border-border bg-background p-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 flex-1 truncate text-foreground">
                {item.quantity}x {item.product_name}
                {item.temperature === "cold" && <span className="ml-1 text-blue-500">· Gelada</span>}
                {item.temperature === "ambient" && <span className="ml-1 text-amber-600">· Natural</span>}
                {item.flavor && <span className="ml-1 text-primary">· {item.flavor}</span>}
                {item.is_returnable && !item.has_bottle && <span className="ml-1 text-accent-red">· +casco</span>}
              </span>
              <span className="shrink-0 font-semibold text-foreground">{brl(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-border pt-1 text-xs">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold">{brl(subtotal)}</span>
          </div>
          {order.delivery_fee > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Entrega</span>
              <span className="font-semibold">{brl(order.delivery_fee)}</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onView}>
          <Edit className="size-3.5 mr-1" /> Ver detalhes
        </Button>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Edit className="size-3.5 mr-1" /> Editar pedido
        </Button>
        {next && (
          <Button size="sm" onClick={() => onStatusChange(order, next)} disabled={isToggling}>
            {statusLabels[next]}
          </Button>
        )}
        {(order.status === "pending" || order.status === "confirmed" || order.status === "delivering") && (
          <Button variant="ghost" size="sm" className="text-accent-red" onClick={() => onStatusChange(order, "cancelled")} disabled={isToggling}>
            Cancelar
          </Button>
        )}
      </div>
    </div>
  );
}

function OrderViewModal({
  order,
  onClose,
  onEdit,
}: {
  order: Order | null;
  onClose: () => void;
  onEdit: (order: Order) => void;
}) {
  if (!order) return null;
  const items = order.order_items ?? [];
  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);

  return (
    <Dialog open={!!order} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pedido {order.order_code}</DialogTitle>
          <DialogDescription>Detalhes completos do pedido</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-[8px] border border-border bg-background p-3 text-sm">
            <div>
              <p className="text-[10px] text-muted-foreground">Status</p>
              <Badge className={statusColors[order.status]}>{statusLabels[order.status]}</Badge>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Canal</p>
              <Badge variant="outline" className={channelColors[order.channel]}>{channelLabels[order.channel]}</Badge>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Data/Hora</p>
              <p className="font-semibold">{formatDate(order.created_at)}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Pagamento</p>
              <p className="font-semibold">{order.payment_method || "—"}{order.cash_change_for !== null && order.cash_change_for !== undefined ? ` · Troco para ${brl(order.cash_change_for)}` : ""}</p>
            </div>
          </div>

          <div className="space-y-1 rounded-[8px] border border-border bg-background p-3 text-sm">
            <p className="text-[10px] text-muted-foreground">Cliente</p>
            <p className="font-semibold">{order.customer_name || "—"}</p>
            {order.customer_whatsapp && (
              <button type="button" onClick={() => openWhatsApp(order.customer_whatsapp)} className="flex items-center gap-1 text-primary hover:underline">
                <Phone className="size-3.5" /> {formatWhatsApp(order.customer_whatsapp)}
              </button>
            )}
            <p className="text-muted-foreground">{order.customer_address || "Retirada na Loja"}</p>
          </div>

          <div className="overflow-hidden rounded-[8px] border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead>Produto</TableHead>
                  <TableHead className="w-20">Temp.</TableHead>
                  <TableHead className="w-16">Qtd</TableHead>
                  <TableHead className="w-24 text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id} className="border-t border-border/50">
                    <TableCell className="font-medium">
                      {item.product_name}
                      {item.flavor && <span className="ml-1 text-[10px] text-primary">· {item.flavor}</span>}
                      {item.is_returnable && !item.has_bottle && <span className="ml-1 text-[10px] text-accent-red">(+casco)</span>}
                    </TableCell>
                    <TableCell>
                      <span className={`text-[10px] font-semibold ${item.temperature === "cold" ? "text-blue-500" : "text-amber-600"}`}>
                        {item.temperature === "cold" ? "Gelada" : item.temperature === "ambient" ? "Natural" : "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">{item.quantity}</TableCell>
                    <TableCell className="text-right font-semibold">{brl(item.unit_price * item.quantity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="text-right font-semibold">Subtotal</TableCell>
                  <TableCell className="text-right font-semibold">{brl(subtotal)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={3} className="text-right font-semibold">Entrega</TableCell>
                  <TableCell className="text-right font-semibold">{brl(order.delivery_fee)}</TableCell>
                </TableRow>
                <TableRow className="bg-primary/5">
                  <TableCell colSpan={3} className="text-right font-extrabold">Total</TableCell>
                  <TableCell className="text-right font-extrabold">{brl(order.total)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          {order.note && (
            <div className="rounded-[8px] border border-border bg-background p-3">
              <p className="text-[10px] text-muted-foreground">Observação</p>
              <p className="text-sm">{order.note}</p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Fechar</Button>
            <Button onClick={() => onEdit(order)}>Editar pedido</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type EditableItem = {
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  temperature: "cold" | "ambient" | "none";
  is_returnable: boolean;
  has_bottle: boolean;
  flavor: string | null;
};

function OrderEditModal({
  open,
  order,
  products,
  onClose,
  isAuthorized,
  onSaved,
}: {
  open: boolean;
  order: Order | null;
  products: Product[];
  onClose: () => void;
  isAuthorized: boolean;
  onSaved: () => void;
}) {
  const [items, setItems] = useState<EditableItem[]>([]);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Initialize when order changes
  useMemo(() => {
    if (order) {
      setItems(
        (order.order_items ?? []).map((i) => ({
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
          unit_price: i.unit_price,
          temperature: i.temperature,
          is_returnable: i.is_returnable,
          has_bottle: i.has_bottle,
          flavor: i.flavor,
        }))
      );
      setDeliveryFee(order.delivery_fee);
      setNote(order.note ?? "");
    }
  }, [order]);

  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  const total = subtotal + deliveryFee;

  const updateItem = (index: number, patch: Partial<EditableItem>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { product_id: null, product_name: "", quantity: 1, unit_price: 0, temperature: "none", is_returnable: false, has_bottle: true, flavor: null },
    ]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const selectProduct = (index: number, productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      updateItem(index, {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.promo_price ?? product.price,
        temperature: product.temperature_mode === "always_cold" ? "cold" : "none",
        is_returnable: product.is_returnable,
        has_bottle: product.is_returnable,
        flavor: null,
      });
    }
  };

  const handleSave = async () => {
    if (!order) return;
    if (items.some((item) => item.product_id && products.find((product) => product.id === item.product_id)?.flavor_mode === "multiple" && (!item.flavor || !products.find((product) => product.id === item.product_id)?.flavors.some((flavor) => flavor.name === item.flavor && flavor.available)))) {
      toast.error("Selecione um sabor disponível para cada produto com sabores.");
      return;
    }
    setSaving(true);
    try {
      if (!supabase) throw new Error("Supabase não configurado");

      // Delete existing items and re-insert
      const { error: deleteError } = await supabase.from("order_items").delete().eq("order_id", order.id);
      if (deleteError) throw deleteError;

      if (items.length > 0) {
        const { error: insertError } = await supabase.from("order_items").insert(
          items.map((item) => ({
            order_id: order.id,
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            temperature: item.temperature,
            is_returnable: item.is_returnable,
            has_bottle: item.has_bottle,
            flavor: item.flavor,
          }))
        );
        if (insertError) throw insertError;
      }

      // Update order total and delivery fee
      const { error: updateError } = await supabase
        .from("orders")
        .update({ total, delivery_fee: deliveryFee, note: note || null })
        .eq("id", order.id);
      if (updateError) throw updateError;

      toast.success("Pedido atualizado com sucesso.");
      onSaved();
    } catch (error) {
      toast.error("Não foi possível salvar o pedido: " + (error instanceof Error ? error.message : ""));
    } finally {
      setSaving(false);
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Pedido {order.order_code}</DialogTitle>
          <DialogDescription>Adicione, remova ou altere itens do pedido</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Itens do Pedido</h4>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="size-4 mr-1" /> Adicionar Item
            </Button>
          </div>

          {items.map((item, index) => (
            <div key={index} className="space-y-2 rounded-[8px] border border-border bg-card p-3 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Item {index + 1}</p>
                <Button type="button" variant="ghost" size="icon" className="text-accent-red" onClick={() => removeItem(index)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-[10px] text-muted-foreground">Produto</label>
                  <Select value={item.product_id ?? ""} onValueChange={(value) => selectProduct(index, value)}>
                    <SelectTrigger><SelectValue placeholder="Selecione um produto" /></SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} - {brl(product.promo_price ?? product.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-muted-foreground">Nome</label>
                  <Input value={item.product_name} onChange={(e) => updateItem(index, { product_name: e.target.value })} />
                </div>
                {item.product_id && products.find((product) => product.id === item.product_id)?.flavor_mode === "multiple" && <div className="col-span-2"><label className="mb-1 block text-[10px] text-muted-foreground">Sabor</label><Select value={item.flavor ?? ""} onValueChange={(value) => updateItem(index, { flavor: value })}><SelectTrigger><SelectValue placeholder="Selecione um sabor" /></SelectTrigger><SelectContent>{products.find((product) => product.id === item.product_id)?.flavors.filter((flavor) => flavor.available).map((flavor) => <SelectItem key={flavor.name} value={flavor.name}>{flavor.name}</SelectItem>)}</SelectContent></Select></div>}
                <div>
                  <label className="mb-1 block text-[10px] text-muted-foreground">Qtd</label>
                  <Input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(index, { quantity: e.target.value ? Number(e.target.value) : 1 })} />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-muted-foreground">Preço Unit.</label>
                  <Input type="number" min="0" step="0.01" value={item.unit_price} onChange={(e) => updateItem(index, { unit_price: e.target.value ? Number(e.target.value) : 0 })} />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-muted-foreground">Temperatura</label>
                  <Select value={item.temperature} onValueChange={(value) => updateItem(index, { temperature: value as "cold" | "ambient" | "none" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cold">Gelada</SelectItem>
                      <SelectItem value="ambient">Natural</SelectItem>
                      <SelectItem value="none">Sem temp.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <Switch checked={item.is_returnable} onCheckedChange={(checked) => updateItem(index, { is_returnable: checked })} />
                  <label className="text-sm">Retornável</label>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <Switch checked={item.has_bottle} onCheckedChange={(checked) => updateItem(index, { has_bottle: checked })} />
                  <label className="text-sm">Tem casco</label>
                </div>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">Nenhum item. Clique em "Adicionar Item" para começar.</p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">Taxa de Entrega (R$)</label>
              <Input type="number" min="0" step="0.01" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value ? Number(e.target.value) : 0)} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">Observação</label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Observações do pedido" />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4 text-lg font-bold">
            <span>Total</span>
            <span>{brl(total)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button type="button" onClick={handleSave} disabled={saving || !isAuthorized}>
              {saving ? <Loader2 className="size-4 mr-2 animate-spin" /> : null} Salvar Pedido
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}