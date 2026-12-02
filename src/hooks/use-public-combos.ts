import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Combo, ComboItem, Product } from "@/lib/database.types";

export type PublicComboItem = ComboItem & { product: Product | null };

export type PublicCombo = Combo & { combo_items: PublicComboItem[] };

export function usePublicCombos() {
  return useQuery({
    queryKey: ["public-combos"],
    queryFn: async (): Promise<PublicCombo[]> => {
          if (!supabase) throw new Error("Supabase não configurado");
          const { data, error } = await supabase
            .from("combos")
            .select("*, combo_items(*, product:products(id,category_id,name,description,price,promo_price,card_surcharge,image_url,volume_label,temperature_mode,stock_cold,stock_ambient,low_stock_alert,is_returnable,bottle_deposit_price,flavor_mode,flavors,is_active,created_at,updated_at))")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []) as unknown as PublicCombo[];
        },
    staleTime: 60 * 1000,
  });
}