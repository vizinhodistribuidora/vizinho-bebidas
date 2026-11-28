import { useState, type FormEvent } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminSession } from "@/hooks/use-admin-session";

export function AdminLogin() {
  const { login } = useAdminSession();
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    login.mutate({ alias, password });
  };

  return (
    <section className="mx-auto mt-8 max-w-md rounded-[10px] border border-border bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center gap-2"><LogIn className="size-5 text-primary" /><h2 className="text-lg font-extrabold">Acesso ao estoque</h2></div>
      <p className="mb-4 text-sm text-muted-foreground">Entre com seu apelido autorizado e senha do lojista.</p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block space-y-1 text-xs font-semibold">Apelido
          <Input autoComplete="username" placeholder="@ygor ou @yuri" value={alias} onChange={(event) => setAlias(event.target.value)} required />
        </label>
        <label className="block space-y-1 text-xs font-semibold">Senha
          <Input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <Button type="submit" className="w-full" disabled={login.isPending}>{login.isPending ? "Entrando…" : "Entrar"}</Button>
      </form>
    </section>
  );
}
