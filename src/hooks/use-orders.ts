import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Order, OrderItem, OrderStatus, OrderChannel } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export function useOrders(filters?: {
  status?: OrderStatus | OrderStatus[];
  channel?: OrderChannel | OrderChannel[];
}) {
  return useQuery({
    queryKey: ["orders", filters],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<Order[]> => {
      if (!supabase) throw new Error("Supabase não configurado");

      let query = supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false });
      if (filters?.status) {
        const statusArray = Array.isArray(filters.status) ? filters.status : [filters.status];
        query = query.in("status", statusArray);
      }
      if (filters?.channel) {
        const channelArray = Array.isArray(filters.channel) ? filters.channel : [filters.channel];
        query = query.in("channel", channelArray);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    staleTime: 30 * 1000,
  });
}

export function useOrderItems(orderId: string) {
  return useQuery({
    queryKey: ["order-items", orderId],
    enabled: Boolean(supabase && orderId),
    queryFn: async (): Promise<OrderItem[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as OrderItem[];
    },
    staleTime: 60 * 1000,
  });
}

export function useSaveOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderData: {
      id?: string;
      order_code: string;
      user_id: string | null;
      status: OrderStatus;
      total: number;
      channel: OrderChannel;
      delivery_fee: number;
      payment_method: string | null;
      note: string | null;
      customer_name: string;
      customer_whatsapp: string;
      customer_address: string;
      stock_deducted?: boolean;
    }) => {
      if (!supabase) throw new Error("Supabase não configurado");

      const isUpdate = !!orderData.id;
      const payload: any = {
        order_code: orderData.order_code,
        user_id: orderData.user_id,
        status: orderData.status,
        total: orderData.total,
        channel: orderData.channel,
        delivery_fee: orderData.delivery_fee,
        payment_method: orderData.payment_method,
        note: orderData.note,
        customer_name: orderData.customer_name,
        customer_whatsapp: orderData.customer_whatsapp,
        customer_address: orderData.customer_address,
        stock_deducted: orderData.stock_deducted,
      };

      let result;
      if (isUpdate && orderData.id) {
        result = await supabase.from("orders").update(payload).eq("id", orderData.id);
      } else {
        result = await supabase.from("orders").insert(payload).select("*").single();
      }

      if (result.error) throw result.error;
      return result.data as Order;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => {
      toast.error("Não foi possível salvar o pedido: " + (error.message || ""));
    },
  });
}

export function useToggleOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, newStatus }: { orderId: string; newStatus: OrderStatus }) => {
      if (!supabase) throw new Error("Supabase não configurado");

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", orderId)
        .single();
      if (orderError) throw orderError;

      const { data, error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId)
        .select("*")
        .single();
      if (error) throw error;

      if (order.channel === "app" && (newStatus === "confirmed" || newStatus === "completed") && !order.stock_deducted) {
        await deductStockFromItems(order.order_items ?? []);
        const { error: stockError } = await supabase.from("orders").update({ stock_deducted: true }).eq("id", orderId);
        if (stockError) throw stockError;
      } else if (order.channel === "app" && newStatus === "cancelled" && order.stock_deducted) {
        await returnStockToItems(order.order_items ?? []);
        const { error: stockError } = await supabase.from("orders").update({ stock_deducted: false }).eq("id", orderId);
        if (stockError) throw stockError;
      }

      return data as Order;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["physical-store-products"] });
    },
    onError: (error) => {
      toast.error("Não foi possível atualizar o status do pedido: " + (error.message || ""));
    },
  });
}

async function deductStockFromItems(items: OrderItem[]) {
  if (!supabase) return;
  for (const item of items) {
    if (!item.product_id) continue;
    const { data: product, error: productError } = await supabase
      .from("products")
      .select("stock_cold, stock_ambient")
      .eq("id", item.product_id)
      .single();
    if (productError) throw productError;

    const newStockCold = Math.max(0, (product.stock_cold ?? 0) - (item.temperature === "cold" ? item.quantity : 0));
    const newStockAmbient = Math.max(0, (product.stock_ambient ?? 0) - (item.temperature !== "cold" && item.temperature !== "none" ? item.quantity : 0));
    const { error } = await supabase.from("products").update({ stock_cold: newStockCold, stock_ambient: newStockAmbient }).eq("id", item.product_id);
    if (error) throw error;
  }
}

async function returnStockToItems(items: OrderItem[]) {
  if (!supabase) return;
  for (const item of items) {
    if (!item.product_id) continue;
    const { data: product, error: productError } = await supabase
      .from("products")
      .select("stock_cold, stock_ambient")
      .eq("id", item.product_id)
      .single();
    if (productError) throw productError;

    const newStockCold = (product.stock_cold ?? 0) + (item.temperature === "cold" ? item.quantity : 0);
    const newStockAmbient = (product.stock_ambient ?? 0) + (item.temperature !== "cold" && item.temperature !== "none" ? item.quantity : 0);
    const { error } = await supabase.from("products").update({ stock_cold: newStockCold, stock_ambient: newStockAmbient }).eq("id", item.product_id);
    if (error) throw error;
  }
}
