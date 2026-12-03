import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Category, Product } from "@/lib/database.types";

export type { Category, Product };

export const useCategories = () => {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: async (): Promise<Category[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("categories").select("*").eq("is_active", true).order("sort_order").order("name");
      if (error) throw error;
      return data || [];
    },
    staleTime: 60 * 1000,
  });
};

export const useActiveProducts = () => {
  return useQuery({
    queryKey: ["public-products"],
    queryFn: async (): Promise<Product[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data: categories, error: categoriesError } = await supabase.from("categories").select("id").eq("is_active", true);
      if (categoriesError) throw categoriesError;
      if (!categories?.length) return [];
      const { data, error } = await supabase.from("products").select("id,category_id,name,description,price,promo_price,card_surcharge,catalog_key,catalog_name,catalog_category,catalog_subcategory,catalog_item_type,catalog_sale_price,cash_price,catalog_composition,catalog_active,image_url,volume_label,temperature_mode,stock_cold,stock_ambient,low_stock_alert,is_returnable,bottle_deposit_price,flavor_mode,flavors,is_active,created_at,updated_at").eq("is_active", true).in("category_id", categories.map((category) => category.id));
      if (error) throw error;
      return (data ?? []) as unknown as Product[];
    },
    staleTime: 60 * 1000,
  });
};