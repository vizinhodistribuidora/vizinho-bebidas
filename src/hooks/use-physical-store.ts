import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Order, OrderItem, Product } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export type CreditTransaction = {
  id: string;
  account_id: string;
  order_id: string | null;
  type: "debt" | "payment";
  amount: number;
  payment_method: "pix" | "credit_card" | "debit_card" | "cash" | null;
  description: string | null;
  created_at: string;
};

export type CreditAccount = {
  id: string;
  customer_name: string;
  customer_whatsapp: string | null;
  notes: string | null;
  credit_limit: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  credit_transactions?: CreditTransaction[];
};

export function usePhysicalStoreProducts() {
  return useQuery({
    queryKey: ["physical-store-products"],
    queryFn: async (): Promise<Product[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("products").select("*").eq("is_active", true).order("name");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

export function useCreditAccounts() {
  return useQuery({
    queryKey: ["credit-accounts"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<CreditAccount[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data: accountRows, error: accountError } = await supabase.from("credit_accounts").select("*").eq("is_active", true).order("customer_name");
      if (accountError) throw accountError;
      const { data: transactionRows, error: transactionError } = await supabase.from("credit_transactions").select("*");
      if (transactionError) throw transactionError;
      return (accountRows ?? []).map((account) => ({ ...account, credit_transactions: (transactionRows ?? []).filter((transaction) => transaction.account_id === account.id) })) as CreditAccount[];
    },
    staleTime: 30 * 1000,
  });
}

export function useSaveCreditAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (account: { customer_name: string; customer_whatsapp: string | null; notes: string | null; credit_limit: number | null }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("credit_accounts").insert(account).select("*").single();
      if (error) throw error;
      return data as CreditAccount;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["credit-accounts"] }); toast.success("Cliente fiado cadastrado."); },
    onError: (error) => toast.error(error.message || "Não foi possível cadastrar o cliente."),
  });
}

export function useRegisterPhysicalSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ items, discount, paymentMethod, note, accountId }: {
      items: { product_id: string; quantity: number; temperature: "cold" | "ambient" | "none"; unit_price: number }[];
      discount: number;
      paymentMethod: "pix" | "credit_card" | "debit_card" | "cash" | "fiado";
      note: string | null;
      accountId: string | null;
    }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.rpc("register_physical_sale", {
        p_items: items,
        p_discount: discount,
        p_payment_method: paymentMethod,
        p_note: note,
        p_account_id: accountId,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["physical-store-products"] });
      void queryClient.invalidateQueries({ queryKey: ["physical-sales-today"] });
      void queryClient.invalidateQueries({ queryKey: ["credit-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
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
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").eq("channel", "physical_store").eq("status", "completed").gte("created_at", today.toISOString()).lt("created_at", tomorrow.toISOString()).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    staleTime: 30 * 1000,
  });
}

export function useRegisterCreditPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payment: { accountId: string; amount: number; paymentMethod: "pix" | "credit_card" | "debit_card" | "cash"; description?: string }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.rpc("register_credit_payment", { p_account_id: payment.accountId, p_amount: payment.amount, p_payment_method: payment.paymentMethod, p_description: payment.description ?? null });
      if (error) throw error;
      return data;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["credit-accounts"] }); void queryClient.invalidateQueries({ queryKey: ["cash-summary"] }); toast.success("Pagamento lançado no caixa."); },
    onError: (error) => toast.error(error.message || "Não foi possível registrar o pagamento."),
  });
}

export type { Order, OrderItem };
