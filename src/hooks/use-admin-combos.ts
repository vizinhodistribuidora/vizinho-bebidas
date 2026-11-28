import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Combo, ComboItem, ComboWithItems } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export function useAdminCombos() {
  return useQuery({
    queryKey: ["admin-combos"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<ComboWithItems[]> => {
          if (!supabase) throw new Error("Supabase não configurado");
          const { data, error } = await supabase
            .from("combos")
            .select("*, combo_items(*)")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []) as unknown as ComboWithItems[];
        },
  });
}

export function useSaveCombo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string;
      values: {
        name: string;
        description: string | null;
        image_url: string | null;
        combo_price: number;
        original_price: number | null;
        show_in_hero: boolean;
        show_in_perfect_combos: boolean;
        is_active: boolean;
        sort_order: number;
        items: {
          product_id: string;
          quantity: number;
          temperature: "cold" | "ambient" | "none";
        }[];
      };
    }) => {
      if (!supabase) throw new Error("Supabase não configurado");

      const payload = {
        name: values.name.trim(),
        description: values.description ?? null,
        image_url: values.image_url ?? null,
        combo_price: Number(values.combo_price),
        original_price: values.original_price === null ? null : Number(values.original_price),
        show_in_hero: values.show_in_hero,
        show_in_perfect_combos: values.show_in_perfect_combos,
        is_active: values.is_active,
        sort_order: Number(values.sort_order),
      };

      const result = id
        ? await supabase.from("combos").update(payload).eq("id", id).select("*").single()
        : await supabase.from("combos").insert(payload).select("*").single();

      if (result.error) throw result.error;
      const combo = result.data as Combo;

      // Replace combo items
      await supabase.from("combo_items").delete().eq("combo_id", combo.id);

      if (values.items.length > 0) {
        const { error: itemsError } = await supabase.from("combo_items").insert(
          values.items.map((item) => ({
            combo_id: combo.id,
            product_id: item.product_id,
            quantity: item.quantity,
            temperature: item.temperature,
          }))
        );
        if (itemsError) throw itemsError;
      }

      return combo;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-combos"] });
      toast.success("Combo salvo.");
    },
    onError: (error) => toast.error(error.message || "Não foi possível salvar o combo."),
  });
}

export function useDeleteCombo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { error } = await supabase.from("combos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-combos"] });
      toast.success("Combo excluído.");
    },
    onError: () => toast.error("Não foi possível excluir o combo."),
  });
}

export function useToggleCombo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("combos")
        .update({ is_active: isActive })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Combo;
    },
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-combos"] });
      const previous = queryClient.getQueryData<Combo[]>(["admin-combos"]);
      queryClient.setQueryData<Combo[]>(["admin-combos"], (items) =>
        items?.map((item) => (item.id === id ? { ...item, is_active: isActive } : item))
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["admin-combos"], context.previous);
      toast.error("Não foi possível atualizar o status do combo.");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-combos"] });
    },
  });
}

export type { Combo, ComboItem };
