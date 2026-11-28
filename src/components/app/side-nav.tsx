import { Link } from "@tanstack/react-router";
import { Home, Layers, Sparkles, User, Lock, Wine, X } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import { Logo } from "./logo";

const links = [
  { to: "/", label: "Início", icon: Home },
  { to: "/combos", label: "Combos Perfeitos", icon: Layers },
  { to: "/novidades", label: "Novidades", icon: Sparkles },
  { to: "/perfil", label: "Meu Perfil", icon: User },
] as const;

export function SideNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label="Abrir menu"
        onClick={() => setOpen(true)}
        className="fixed left-0 top-[20vh] z-40 flex h-14 w-10 items-center justify-center rounded-r-[10px] border border-l-0 border-primary bg-primary-dark text-primary shadow-float transition-all hover:w-12"
      >
        <Wine className="size-5" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="flex w-[82vw] max-w-xs flex-col border-border bg-sidebar p-0 shadow-float [&>button]:hidden">
          <div className="flex items-center justify-between border-b border-border bg-primary-dark px-5 py-5">
            <SheetTitle asChild><div><Logo inverse /></div></SheetTitle>
            <SheetClose aria-label="Fechar menu" className="rounded-[8px] p-1.5 text-white/80 hover:bg-white/10"><X className="size-5" /></SheetClose>
          </div>
          <SheetDescription className="sr-only">Navegação do app</SheetDescription>
          <nav className="flex flex-1 flex-col gap-1 p-3">
            {links.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                activeOptions={{ exact: true }}
                className="flex items-center gap-3 rounded-[8px] px-4 py-3.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
              >
                <Icon className="size-5" /> {label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border p-3">
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-[8px] px-4 py-2.5 text-xs text-muted-foreground hover:text-foreground">
              <Lock className="size-3.5" /> Área do Lojista
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
