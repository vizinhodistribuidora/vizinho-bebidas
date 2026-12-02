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

export type CatalogSale = {
  id: string;
  catalog_key: string;
  product_id: string | null;
  nome: string;
  categoria: string;
  subcategoria: string | null;
  tipo_item: "avulso" | "combo" | "copao" | "drink_pronto";
  preco_venda: number | null;
  preco_dinheiro: number | null;
  acrescimo_cartao: number;
  composicao_texto: string | null;
  ativo: boolean;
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

export function usePublicCatalogSales() {
  return useQuery({
    queryKey: ["public-catalog-sales"],
    queryFn: async (): Promise<CatalogSale[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("catalogo_publico")
        .select("id,catalog_key,product_id,nome,categoria,subcategoria,tipo_item,preco_venda,preco_dinheiro,acrescimo_cartao,composicao_texto,ativo")
        .eq("ativo", true)
        .order("categoria");
      if (error) throw error;
      return (data ?? []) as CatalogSale[];
    },
    staleTime: 60 * 1000,
  });
}
