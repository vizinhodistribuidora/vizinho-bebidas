import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminSession } from "@/hooks/use-admin-session";

export function AdminLogin() {
  const { login } = useAdminSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    login.mutate({ email, password });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-5">
      <section className="w-full max-w-md rounded-[10px] border border-border bg-card p-6 shadow-float">
        <div className="mb-5 flex items-center gap-2"><LogIn className="size-5 text-primary" /><h1 className="text-lg font-extrabold text-foreground">Área do Lojista</h1></div>
        <p className="mb-5 text-sm text-muted-foreground">Entre com seu e-mail autorizado e senha.</p>
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1 text-xs font-semibold text-foreground">E-mail
            <Input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="block space-y-1 text-xs font-semibold text-foreground">Senha
            <Input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          <Button type="submit" className="w-full" disabled={login.isPending}>{login.isPending ? "Entrando…" : "Entrar"}</Button>
        </form>
        <Link to="/" className="mt-4 flex w-full items-center justify-center gap-2 rounded-[8px] border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted">
          <ArrowLeft className="size-4" /> Voltar para a Loja
        </Link>
      </section>
    </main>
  );
}
