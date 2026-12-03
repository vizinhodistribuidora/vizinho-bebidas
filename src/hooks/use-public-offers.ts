import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type CatalogOffer = {
  id: string;
  oferta_key: string;
  produto_key: string | null;
  combo_id: string | null;
  nome: string;
  categoria: "Whisky" | "Gin" | "Vodka" | "Copão da Casa";
  tipo_item: "combo" | "copao" | "drink_pronto";
  subcategoria: string | null;
  preco_venda: number;
  composicao_texto: string;
  ativo: boolean;
  ordem: number;
};


export function usePublicOffers() {
  return useQuery({
    queryKey: ["public-catalog-offers"],
    queryFn: async (): Promise<CatalogOffer[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("combos_copoes")
        .select("id,oferta_key,produto_key,combo_id,nome,categoria,tipo_item,subcategoria,preco_venda,composicao_texto,ativo,ordem")
        .eq("ativo", true)
        .order("ordem");
      if (error) throw error;
      return (data ?? []) as CatalogOffer[];
    },
    staleTime: 60 * 1000,
  });
}
