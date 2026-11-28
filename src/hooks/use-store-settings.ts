import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { StoreSettings } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export function useStoreSettings() {
  return useQuery({
    queryKey: ["store-settings"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<StoreSettings> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", "default")
        .single();
      if (error) throw error;
      return data as StoreSettings;
    },
    staleTime: 60 * 1000,
  });
}

export function useSaveStoreSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: Partial<Omit<StoreSettings, "id" | "updated_at">>) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("store_settings")
        .update(changes)
        .eq("id", "default")
        .select("*")
        .single();
      if (error) throw error;
      return data as StoreSettings;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Configurações salvas com sucesso.");
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível salvar as configurações.");
    },
  });
}

export type { StoreSettings };