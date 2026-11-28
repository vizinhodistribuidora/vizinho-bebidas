import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Category, Product } from "@/lib/database.types";

export type { Category, Product };

export const useCategories = () => {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: async (): Promise<Category[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("categories").select("*").eq("is_active", true).order("sort_order");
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
      const { data, error } = await supabase.from("products").select("*").eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
    staleTime: 60 * 1000,
  });
};