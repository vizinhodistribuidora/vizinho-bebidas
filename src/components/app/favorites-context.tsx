import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

type FavoritesContextValue = {
  productIds: string[];
  ready: boolean;
  toggle: (productId: string) => Promise<void>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [productIds, setProductIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      let user = sessionData.session?.user;
      if (!user) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) {
          if (active) setReady(true);
          return;
        }
        user = data.user;
      }
      const { data, error } = await supabase.from("customer_favorites").select("product_id").eq("user_id", user.id);
      if (active) {
        if (!error) setProductIds((data ?? []).map((row) => row.product_id));
        setReady(true);
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  const toggle = useCallback(async (productId: string) => {
    const isFavorite = productIds.includes(productId);
    const { data: sessionData } = await supabase.auth.getSession();
    let user = sessionData.session?.user;
    if (!user) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      user = data.user;
    }
    if (isFavorite) {
      const { error } = await supabase.from("customer_favorites").delete().eq("user_id", user.id).eq("product_id", productId);
      if (error) throw error;
      setProductIds((current) => current.filter((id) => id !== productId));
    } else {
      const { error } = await supabase.from("customer_favorites").insert({ user_id: user.id, product_id: productId });
      if (error) throw error;
      setProductIds((current) => [...current, productId]);
    }
  }, [productIds]);

  return <FavoritesContext.Provider value={{ productIds, ready, toggle }}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites fora do FavoritesProvider");
  return context;
}
