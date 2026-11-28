import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Order, OrderItem, Product } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export function usePhysicalStoreProducts() {
  return useQuery({
    queryKey: ["physical-store-products"],
    queryFn: async (): Promise<Product[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

export function useRegisterPhysicalSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      items,
      discount,
      paymentMethod,
      note,
    }: {
      items: { product_id: string; quantity: number; temperature: "cold" | "ambient" | "none"; unit_price: number }[];
      discount: number;
      paymentMethod: "pix" | "dinheiro" | "cartao";
      note: string | null;
    }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.rpc("register_physical_sale", {
        p_items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          temperature: i.temperature,
          unit_price: i.unit_price,
        })),
        p_discount: discount,
        p_payment_method: paymentMethod,
        p_note: note,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["physical-store-products"] });
      void queryClient.invalidateQueries({ queryKey: ["physical-sales-today"] });
      toast.success("Venda física registrada com sucesso.");
    },
    onError: (error) => toast.error(error.message || "Não foi possível registrar a venda física."),
  });
}

export function usePhysicalSalesToday() {
  return useQuery({
    queryKey: ["physical-sales-today"],
    queryFn: async (): Promise<Order[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("channel", "physical_store")
        .eq("status", "completed")
        .gte("created_at", today.toISOString())
        .lt("created_at", tomorrow.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    staleTime: 30 * 1000,
  });
}

export type { Order, OrderItem };
