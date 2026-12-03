import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export type EnergeticoBrand = "baly" | "monster" | "red_bull";
export type EnergeticoFlavor = { id: string; marca: EnergeticoBrand; sabor: string; ativo: boolean; ordem: number };

const QUERY_KEY = ["energetico-sabores"] as const;

export function useEnergeticoSabores() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<EnergeticoFlavor[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("energetico_sabores").select("id,marca,sabor,ativo,ordem").eq("ativo", true).order("ordem");
      if (error) throw error;
      return data as EnergeticoFlavor[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 15_000,
  });
}

export function useAdminEnergeticoSabores() {
  return useQuery({
    queryKey: [...QUERY_KEY, "admin"],
    queryFn: async (): Promise<EnergeticoFlavor[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("energetico_sabores").select("id,marca,sabor,ativo,ordem").order("marca").order("ordem");
      if (error) throw error;
      return data as EnergeticoFlavor[];
    },
  });
}

export function useToggleEnergeticoSabor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("energetico_sabores").update({ ativo }).eq("id", id).select("id,marca,sabor,ativo,ordem").single();
      if (error) throw error;
      return data as EnergeticoFlavor;
    },
    onMutate: async ({ id, ativo }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: [...QUERY_KEY, "admin"] }),
        queryClient.cancelQueries({ queryKey: QUERY_KEY }),
      ]);
      const previousAdmin = queryClient.getQueryData<EnergeticoFlavor[]>([...QUERY_KEY, "admin"]);
      const previousPublic = queryClient.getQueryData<EnergeticoFlavor[]>(QUERY_KEY);
      const changed = previousAdmin?.find((row) => row.id === id);
      queryClient.setQueryData<EnergeticoFlavor[]>([...QUERY_KEY, "admin"], (rows) => rows?.map((row) => row.id === id ? { ...row, ativo } : row));
      queryClient.setQueryData<EnergeticoFlavor[]>(QUERY_KEY, (rows) => ativo && changed
        ? [...(rows ?? []).filter((row) => row.id !== id), { ...changed, ativo }].sort((a, b) => a.ordem - b.ordem)
        : rows?.filter((row) => row.id !== id));
      return { previousAdmin, previousPublic };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousAdmin) queryClient.setQueryData([...QUERY_KEY, "admin"], context.previousAdmin);
      if (context?.previousPublic) queryClient.setQueryData(QUERY_KEY, context.previousPublic);
      toast.error("Não foi possível atualizar a disponibilidade do sabor.");
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<EnergeticoFlavor[]>([...QUERY_KEY, "admin"], (rows) => rows?.map((row) => row.id === saved.id ? saved : row));
      queryClient.setQueryData<EnergeticoFlavor[]>(QUERY_KEY, (rows) => saved.ativo
        ? [...(rows ?? []).filter((row) => row.id !== saved.id), saved].sort((a, b) => a.ordem - b.ordem)
        : rows?.filter((row) => row.id !== saved.id));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["public-products"] });
      void queryClient.invalidateQueries({ queryKey: ["physical-store-products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
  });
}
