import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Category, Product } from "@/lib/database.types";
import type { ProductFormOutput } from "@/lib/product-schema";
import { supabase } from "@/lib/supabase";

export function useInventory() {
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ["admin-categories"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<Category[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("categories").select("*").order("sort_order").order("name");
      if (error) throw error;
      return data;
    },
  });
  const products = useQuery({
    queryKey: ["admin-products"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase!.from("products").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });
  const saveProduct = useMutation({
    mutationFn: async ({ id, values, file }: { id?: string; values: ProductFormOutput; file?: File }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      let imageUrl = values.image_url ?? null;
      let uploadedPath: string | null = null;
      if (file) {
        const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        uploadedPath = `${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from("product-images").upload(uploadedPath, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        imageUrl = supabase.storage.from("product-images").getPublicUrl(uploadedPath).data.publicUrl;
      }
      const payload = {
        category_id: values.category_id,
        name: values.name.trim(),
        description: values.description ?? null,
        price: Number(values.price),
        promo_price: values.promo_price === "" || values.promo_price === undefined ? null : Number(values.promo_price),
        image_url: imageUrl,
        volume_label: values.volume_label ?? null,
        temperature_mode: values.temperature_mode,
        stock_cold: Number(values.stock_cold ?? 0),
        stock_ambient: Number(values.stock_ambient ?? 0),
        low_stock_alert: Number(values.low_stock_alert ?? 5),
        is_returnable: values.is_returnable,
        bottle_deposit_price: values.bottle_deposit_price === "" || values.bottle_deposit_price === undefined ? null : Number(values.bottle_deposit_price),
        cost_price_jf: Number(values.cost_price_jf),
        cost_price_rj: Number(values.cost_price_rj),
        active_supplier: values.active_supplier,
        flavor_mode: values.flavor_mode,
        flavors: values.flavor_mode === "multiple" ? values.flavors.map((flavor) => ({ name: flavor.name.trim(), available: flavor.available })) : [],
        is_active: values.is_active,
      };
      const oldProduct = id ? queryClient.getQueryData<Product[]>(["admin-products"])?.find((product) => product.id === id) : undefined;
      const result = id
        ? await supabase.from("products").update(payload).eq("id", id).select("*").single()
        : await supabase.from("products").insert(payload).select("*").single();
      if (result.error) {
        if (uploadedPath) await supabase.storage.from("product-images").remove([uploadedPath]);
        throw result.error;
      }
      const previousImage = oldProduct?.image_url ?? null;
      if (file && previousImage) {
        const oldPath = previousImage.split("/product-images/")[1];
        if (oldPath) await supabase.storage.from("product-images").remove([decodeURIComponent(oldPath)]);
      }
      return result.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-category-product-counts"] });
      void queryClient.invalidateQueries({ queryKey: ["public-catalog-offers"] });
      toast.success("Produto salvo.");
    },
    onError: (error) => toast.error(error.message.includes("does not exist") || error.message.includes("schema cache")
      ? "O banco ainda não está preparado. Aplique a migration de estoque no Supabase."
      : "Não foi possível salvar o produto."),
  });
  const updateProduct = useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: Partial<Omit<Product, "id" | "created_at" | "updated_at">> }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("products").update(changes).eq("id", id).select("*").single();
      if (error) throw error;
      return data;
    },
    onMutate: async ({ id, changes }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-products"] });
      const previous = queryClient.getQueryData<Product[]>(["admin-products"]);
      queryClient.setQueryData<Product[]>(["admin-products"], (items) => items?.map((item) => item.id === id ? { ...item, ...changes } : item));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["admin-products"], context.previous);
      toast.error("Não foi possível atualizar o estoque. Os dados foram restaurados.");
    },
    onSuccess: (saved) => queryClient.setQueryData<Product[]>(["admin-products"], (items) => items?.map((item) => item.id === saved.id ? saved : item)),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-catalog-offers"] });
    },
  });
  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("products").delete().eq("id", id).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onMutate: async (id) => {
      const keys = [["admin-products"], ["public-products"], ["physical-store-products"]] as const;
      await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
      const previous = keys.map((queryKey) => queryClient.getQueryData<Product[]>(queryKey));
      keys.forEach((queryKey) => queryClient.setQueryData<Product[]>(queryKey, (items) => items?.filter((item) => item.id !== id)));
      return { keys, previous };
    },
    onError: (_error, _id, context) => {
      context?.keys.forEach((queryKey, index) => {
        if (context.previous[index]) queryClient.setQueryData(queryKey, context.previous[index]);
      });
      toast.error("Não foi possível excluir o produto. Os dados foram restaurados.");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-category-product-counts"] });
      toast.success("Produto excluído definitivamente.");
      void queryClient.invalidateQueries({ queryKey: ["admin-combos"] });
      void queryClient.invalidateQueries({ queryKey: ["public-combos"] });
      void queryClient.invalidateQueries({ queryKey: ["public-catalog-offers"] });
      void queryClient.invalidateQueries({ queryKey: ["public-catalog-sales"] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-products"] });
      void queryClient.invalidateQueries({ queryKey: ["physical-store-products"] });
    },
  });
  const searchProductPhoto = useMutation({
    mutationFn: async ({ product, category }: { product: Product; category: string }) => {
      const { data, error } = await supabase.functions.invoke<{ url?: string; error?: string }>("buscar-foto-produto", {
        body: { product: { id: product.id, nome: product.name, volume: product.volume_label, categoria: category } },
      });
      if (error) {
        const response = (error as Error & { context?: Response }).context;
        if (response) {
          const details = await response.clone().json().catch(() => null) as { error?: string } | null;
          throw new Error(details?.error ?? error.message);
        }
        throw error;
      }
      if (!data?.url) throw new Error(data?.error ?? "Nenhuma foto adequada foi encontrada.");
      const { data: saved, error: updateError } = await supabase.from("products").update({ image_url: data.url }).eq("id", product.id).select("*").single();
      if (updateError) throw updateError;
      return saved;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<Product[]>(["admin-products"], (items) => items?.map((item) => item.id === saved.id ? saved : item));
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-products"] });
      void queryClient.invalidateQueries({ queryKey: ["public-catalog-offers"] });
    },
  });
  return { categories, products, saveProduct, updateProduct, deleteProduct, searchProductPhoto };
}