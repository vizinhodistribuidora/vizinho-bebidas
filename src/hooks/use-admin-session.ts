import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

function loginErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message === "Supabase não configurado") {
    return "Login indisponível: configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY neste ambiente.";
  }
  if (error instanceof Error && error.message === "not_authorized") {
    return "Acesso não autorizado. Esta conta não pertence aos lojistas aprovados.";
  }

  const authError = error as { code?: string; status?: number; name?: string };
  switch (authError.code) {
    case "invalid_credentials":
      return "E-mail ou senha não conferem. Confira se a conta e a senha estão corretas no projeto Supabase configurado.";
    case "email_not_confirmed":
      return "Esta conta ainda não foi confirmada no Supabase Auth.";
    case "user_banned":
      return "Esta conta está bloqueada no Supabase Auth.";
    case "over_request_rate_limit":
    case "too_many_requests":
      return "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.";
  }
  if (authError.name === "AuthRetryableFetchError" || authError.status === 0) {
    return "Não foi possível conectar ao Supabase. Confira a URL do projeto, a chave pública e a conexão deste ambiente.";
  }
  if (authError.status && authError.status >= 500) {
    return "O serviço de autenticação do Supabase está indisponível no momento. Tente novamente em instantes.";
  }
  return authError.code
    ? `Falha no login (código ${authError.code}). Confira se este ambiente aponta para o projeto Supabase esperado.`
    : "Não foi possível entrar. Confira a configuração do Supabase e tente novamente.";
}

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
    onError: (error) => toast.error(loginErrorMessage(error)),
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
