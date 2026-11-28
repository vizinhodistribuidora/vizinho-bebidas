import { useState } from "react";
import { Plus, Package, Sparkles, Home, Trash2, Pencil, Image as ImageIcon, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAdminCombos, useDeleteCombo, useToggleCombo } from "@/hooks/use-admin-combos";
import { ComboFormDialog } from "./combo-form-dialog";
import { supabaseConfigured } from "@/lib/supabase";
import { brl } from "@/lib/format";
import type { ComboWithItems } from "@/lib/database.types";

export function AdminCombos() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ComboWithItems | undefined>();
  const [formOpen, setFormOpen] = useState(false);

  const { data: combos, isLoading, isError, refetch } = useAdminCombos();
  const deleteCombo = useDeleteCombo();
  const toggleCombo = useToggleCombo();

  const visible = combos?.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  if (!supabaseConfigured) {
    return (
      <p className="rounded-[10px] border border-border bg-card p-5 text-sm">
        Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para conectar os combos ao Supabase.
      </p>
    );
  }

  if (isLoading) {
    return <p className="rounded-[10px] border border-border bg-card p-5 text-sm text-muted-foreground">Carregando combos…</p>;
  }

  if (isError) {
    return (
      <div className="rounded-[10px] border border-border bg-card p-5 text-sm">
        <p className="font-bold">Não foi possível carregar os combos.</p>
        <Button className="mt-3" variant="outline" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Combos <span className="text-sm font-semibold text-muted-foreground">({combos?.length ?? 0})</span></h2>
          <p className="text-xs text-muted-foreground">Crie, edite e gerencie combos promocionais.</p>
        </div>
        <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}>
          <Plus className="size-4" /> Novo Combo
        </Button>
      </div>

      <div className="mb-3">
        <label className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label="Buscar combo"
            placeholder="Buscar por nome"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-card p-8 text-center">
          <Package className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm font-semibold">{combos?.length ? "Nenhum combo encontrado." : "Nenhum combo cadastrado."}</p>
          <p className="mt-1 text-xs text-muted-foreground">Cadastre um combo ou ajuste a busca.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((combo) => (
            <article
              key={combo.id}
              className="grid gap-3 rounded-[10px] border border-border bg-card p-3 shadow-card sm:grid-cols-[56px_minmax(0,1fr)_auto] sm:items-center"
            >
              {combo.image_url ? (
                <img src={combo.image_url} alt="" loading="lazy" className="size-14 rounded-[8px] object-cover" />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-[8px] bg-muted text-muted-foreground">
                  <ImageIcon className="size-5" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold">{combo.name}</p>
                  <span className={`rounded-[6px] px-2 py-0.5 text-[10px] font-bold ${
                    combo.is_active ? "bg-primary/30 text-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    {combo.is_active ? "Ativo" : "Pausado"}
                  </span>
                  {combo.show_in_hero && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      <Home className="size-3" /> Vitrine
                    </span>
                  )}
                  {combo.show_in_perfect_combos && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      <Sparkles className="size-3" /> Combos Perfeitos
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {combo.combo_items?.length ?? 0} itens · {brl(combo.combo_price)}
                  {combo.original_price !== null && combo.original_price !== undefined && (
                    <span className="ml-1 line-through">{brl(combo.original_price)}</span>
                  )}
                </p>
                {combo.description && (
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{combo.description}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold">
                  {combo.is_active ? "Ativo" : "Pausado"}
                  <Switch
                    checked={combo.is_active}
                    aria-label={`${combo.is_active ? "Pausar" : "Ativar"} ${combo.name}`}
                    disabled={toggleCombo.isPending}
                    onCheckedChange={(checked) => toggleCombo.mutate({ id: combo.id, isActive: checked })}
                  />
                </label>
                <Button variant="outline" size="icon" aria-label={`Editar ${combo.name}`} onClick={() => { setEditing(combo); setFormOpen(true); }}>
                  <Pencil />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Excluir ${combo.name}`}
                  onClick={() => {
                    if (confirm(`Excluir o combo "${combo.name}"? Esta ação não pode ser desfeita.`)) {
                      deleteCombo.mutate(combo.id);
                    }
                  }}
                  disabled={deleteCombo.isPending}
                  className="text-accent-red hover:bg-accent-red/10"
                >
                  <Trash2 />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ComboFormDialog open={formOpen} onOpenChange={setFormOpen} combo={editing} />
    </section>
  );
}