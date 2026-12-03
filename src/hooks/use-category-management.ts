import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { uniqueCategorySlug } from "@/lib/category-utils";
import type { Category, Product } from "@/lib/database.types";

const categoryQueryKeys = [["admin-categories"], ["public-categories"]] as const;

export function useCategoryManagement() {
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ["admin-categories"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<Category[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("categories").select("*").order("sort_order").order("name");
      if (error) throw error;
      return data as Category[];
    },
  });
  const products = useQuery({
    queryKey: ["admin-category-product-counts"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<Array<Pick<Product, "id" | "category_id">>> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("products").select("id,category_id");
      if (error) throw error;
      return (data ?? []) as unknown as Array<Pick<Product, "id" | "category_id">>;
    },
  });
  const refreshCategories = () => {
    for (const queryKey of categoryQueryKeys) void queryClient.invalidateQueries({ queryKey });
    void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    void queryClient.invalidateQueries({ queryKey: ["public-products"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-category-product-counts"] });
  };
  const saveCategory = useMutation({
    mutationFn: async ({ id, name, sort_order, is_active }: { id?: string; name: string; sort_order?: number; is_active: boolean }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      if (!(await supabase.auth.getUser()).data.user) throw new Error("Entre como lojista para gerenciar categorias.");
      const { data: existingCategories, error: categoryError } = await supabase.from("categories").select("id,slug,sort_order,name");
      if (categoryError) throw categoryError;
      const current = existingCategories?.find((category) => category.id === id);
      const existingSlugs = (existingCategories ?? []).filter((category) => category.id !== id).map((category) => category.slug);
      const slug = current?.slug ?? uniqueCategorySlug(name, existingSlugs);
      if (!slug) throw new Error("Informe um nome válido para a categoria.");
      const lastOrder = Math.max(0, ...(existingCategories ?? []).map((category) => category.sort_order ?? 0));
      const order = sort_order ?? (id ? undefined : lastOrder + 1);
      const values = { name, slug, ...(order !== undefined ? { sort_order: order } : {}), is_active };
      const result = id
        ? await supabase.from("categories").update(values).eq("id", id).select("*").single()
        : await supabase.from("categories").insert(values).select("*").single();
      if (result.error) throw result.error;
      return result.data as Category;
    },
    onSuccess: (_category, variables) => {
      refreshCategories();
      void queryClient.invalidateQueries({ queryKey: ["admin-category-product-counts"] });
      toast.success(variables.id ? "Categoria atualizada." : "Categoria criada.");
    },
    onError: (error) => toast.error(error.message.includes("categories_slug_key") || error.message.includes("duplicate key") ? "Já existe uma categoria com este nome." : error.message || "Não foi possível salvar a categoria."),
  });
  const toggleCategory = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) throw new Error("Entre como lojista para alterar categorias.");
      const { error } = await supabase.from("categories").update({ is_active }).eq("id", id);
      if (error) throw error;
      return { id, is_active };
    },
    onMutate: async ({ id, is_active }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-categories"] });
      const previous = queryClient.getQueryData<Category[]>(["admin-categories"]);
      queryClient.setQueryData<Category[]>(["admin-categories"], (items) => items?.map((category) => category.id === id ? { ...category, is_active } : category));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["admin-categories"], context.previous);
      toast.error("Não foi possível atualizar o status da categoria.");
    },
    onSuccess: () => {
      refreshCategories();
      toast.success("Status da categoria atualizado.");
    },
  });
  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) throw new Error("Entre como lojista para excluir categorias.");
      const { data: linkedProducts, error: productsError } = await supabase.from("products").select("id").eq("category_id", id).limit(1);
      if (productsError) throw productsError;
      if (linkedProducts?.length) throw new Error("Esta categoria ainda possui produtos. Mova ou exclua os produtos antes de removê-la.");
      const { data: deleted, error } = await supabase.from("categories").delete().eq("id", id).select("id").single();
      if (error) throw error;
      return deleted.id;
    },
    onSuccess: () => {
      refreshCategories();
      toast.success("Categoria excluída.");
    },
    onError: (error) => toast.error(error.message || "Não foi possível excluir a categoria."),
  });
  return { categories, products, saveCategory, toggleCategory, deleteCategory };
}
