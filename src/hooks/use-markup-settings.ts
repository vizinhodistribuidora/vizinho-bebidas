import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { MarkupSettings } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export type MarkupSettingsValues = Omit<MarkupSettings, "id" | "updated_at">;

export const DEFAULT_MARKUP_SETTINGS: MarkupSettingsValues = {
  monthly_fixed_costs: 3030,
  rj_trip_extra_cost: 500,
  average_monthly_revenue: 25000,
  average_card_fee_percent: 2.3,
  net_profit_target_percent: 15,
};

export function useMarkupSettings() {
  return useQuery({
    queryKey: ["markup-settings"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<MarkupSettings> => {
      const { data, error } = await supabase
        .from("markup_settings")
        .select("*")
        .eq("id", "default")
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveMarkupSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: MarkupSettingsValues): Promise<MarkupSettings> => {
      const { data, error } = await supabase
        .from("markup_settings")
        .update(values)
        .eq("id", "default")
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(["markup-settings"], settings);
      toast.success("Parâmetros de markup salvos.");
    },
    onError: () => toast.error("Não foi possível salvar os parâmetros de markup."),
  });
}
