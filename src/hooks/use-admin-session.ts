import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { emailForAdminAlias } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

export function useAdminSession() {
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: ["admin-session"],
    enabled: Boolean(supabase),
    queryFn: async () => {
      const { data, error } = await supabase!.auth.getSession();
      if (error) throw error;
      return data.session;
    },
  });

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      queryClient.setQueryData<Session | null>(["admin-session"], session);
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  const login = useMutation({
    mutationFn: async ({ alias, password }: { alias: string; password: string }) => {
      const email = emailForAdminAlias(alias);
      if (!email || !supabase) throw new Error("Invalid credentials");
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },
    onSuccess: (session) => queryClient.setQueryData(["admin-session"], session),
    onError: () => toast.error("Não foi possível entrar. Confira os dados e tente novamente."),
  });

  const logout = useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData(["admin-session"], null);
      toast.success("Sessão encerrada.");
    },
    onError: () => toast.error("Não foi possível encerrar a sessão."),
  });

  return { session: sessionQuery.data ?? null, isLoading: sessionQuery.isLoading, login, logout };
}
