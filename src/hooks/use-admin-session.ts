import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

export function useAdminSession() {
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: ["admin-session"],
    enabled: Boolean(supabase),
    queryFn: async () => {
      const { data, error } = await supabase!.auth.getSession();
      if (error) throw error;
      if (!data.session) return null;
      const { data: verified, error: verificationError } = await supabase!.auth.getUser();
      if (verificationError) throw verificationError;
      return verified.user.id === data.session.user.id ? data.session : null;
    },
  });

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && !isAuthorizedAdmin(session.user.id)) {
        queryClient.setQueryData<Session | null>(["admin-session"], null);
        void supabase?.auth.signOut();
        return;
      }
      queryClient.setQueryData<Session | null>(["admin-session"], session);
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  const login = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      if (!isAuthorizedAdmin(data.user.id)) {
        await supabase.auth.signOut();
        throw new Error("not_authorized");
      }
      return data.session;
    },
    onSuccess: (session) => queryClient.setQueryData(["admin-session"], session),
    onError: (error) => toast.error(error.message === "not_authorized"
      ? "Acesso não autorizado. Esta conta não pertence aos lojistas aprovados."
      : "Não foi possível entrar. Confira o e-mail e a senha e tente novamente."),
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

  const session = sessionQuery.data ?? null;
  const isAuthorized = isAuthorizedAdmin(session?.user.id);

  return { session, isAuthorized, isLoading: sessionQuery.isLoading, login, logout };
}
