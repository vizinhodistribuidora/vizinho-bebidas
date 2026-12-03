import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useCategoryManagement } from "@/hooks/use-category-management";
import type { Category } from "@/lib/database.types";

export function CategoryManagement() {
  const { categories, products, saveCategory, deleteCategory, toggleCategory } = useCategoryManagement();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category>();
  const [pendingDelete, setPendingDelete] = useState<Category>();
  const [name, setName] = useState("");
  const [order, setOrder] = useState("");
  const [active, setActive] = useState(true);

  const startNew = () => {
    setEditing(undefined);
    setName("");
    setOrder("");
    setActive(true);
    setFormOpen(true);
  };

  const startEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setOrder(String(category.sort_order));
    setActive(category.is_active);
    setFormOpen(true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const parsedOrder = order.trim() ? Number(order) : undefined;
    if (!trimmedName) return;
    if (parsedOrder !== undefined && (!Number.isSafeInteger(parsedOrder) || parsedOrder < 0)) {
      toast.error("Informe uma ordem inteira igual ou maior que zero.");
      return;
    }
    try {
      await saveCategory.mutateAsync({
        ...(editing ? { id: editing.id } : {}),
        name: trimmedName,
        sort_order: parsedOrder,
        is_active: active,
      });
      setFormOpen(false);
    } catch {
      // Mutation reports a user-facing error.
    }
  };

  const removeCategory = async () => {
    if (!pendingDelete) return;
    try {
      await deleteCategory.mutateAsync(pendingDelete.id);
      setPendingDelete(undefined);
    } catch {
      return;
    }
  };

  const items = categories.data ?? [];
  const productCounts = new Map<string, number>();
  for (const product of products.data ?? []) productCounts.set(product.category_id, (productCounts.get(product.category_id) ?? 0) + 1);

  return <section className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-extrabold">Categorias <span className="text-sm font-semibold text-muted-foreground">({items.length})</span></h2><p className="text-xs text-muted-foreground">Organize as categorias que aparecem no catálogo e na vitrine.</p></div>
      <Button onClick={startNew}><Plus className="size-4" /> Nova Categoria</Button>
    </header>

    {products.isError && <p role="status" className="text-xs text-muted-foreground">Não foi possível conferir os produtos vinculados; a exclusão de categorias está temporariamente indisponível.</p>}
    {categories.isLoading ? <p className="rounded-xl bg-card p-5 text-sm text-muted-foreground">Carregando categorias…</p> : categories.isError ? <div className="rounded-xl bg-card p-5 text-sm"><p>Não foi possível carregar as categorias.</p><Button className="mt-3" size="sm" variant="outline" onClick={() => void categories.refetch()}>Tentar novamente</Button></div> : items.length === 0 ? <div className="rounded-xl bg-card p-8 text-center"><Tags className="mx-auto mb-2 size-6 text-muted-foreground" /><p className="text-sm font-semibold">Nenhuma categoria cadastrada.</p></div> : <div className="space-y-2"><AnimatePresence initial={false}>{items.map((category) => <motion.article layout key={category.id} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 34 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card p-3 shadow-card">
      <div className="min-w-0"><p className="truncate text-sm font-bold">{category.name}</p><p className="text-xs text-muted-foreground">/{category.slug} · ordem {category.sort_order} · {productCounts.get(category.id) ?? 0} produtos</p></div>
      <div className="flex items-center gap-2"><label className="flex items-center gap-2 text-xs font-semibold">{category.is_active ? "Ativa" : "Oculta"}<Switch checked={category.is_active} aria-label={`${category.is_active ? "Ocultar" : "Ativar"} categoria ${category.name}`} disabled={toggleCategory.isPending} onCheckedChange={(checked) => toggleCategory.mutate({ id: category.id, is_active: checked })} /></label><Button variant="ghost" size="icon" aria-label={`Editar ${category.name}`} onClick={() => startEdit(category)}><Pencil className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`Excluir ${category.name}`} className="text-accent-red/80 hover:bg-accent-red/10 hover:text-accent-red" disabled={products.isLoading || products.isError || deleteCategory.isPending} title={(productCounts.get(category.id) ?? 0) > 0 ? "Categoria possui produtos vinculados" : "Excluir categoria"} onClick={() => {
        if ((productCounts.get(category.id) ?? 0) > 0) {
          toast.error("Esta categoria ainda possui produtos. Mova os produtos antes de excluí-la.");
          return;
        }
        setPendingDelete(category);
      }}><Trash2 className="size-4" /></Button></div>
    </motion.article>)}</AnimatePresence></div>}

    <Dialog open={formOpen} onOpenChange={setFormOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle><DialogDescription>Defina o nome, a ordem na vitrine e se a categoria ficará visível.</DialogDescription></DialogHeader><form onSubmit={(event) => void submit(event)} className="space-y-4">
      <label className="block space-y-1.5 text-xs font-semibold">Nome da categoria<Input autoFocus maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Petiscos" required /></label>
      <label className="block space-y-1.5 text-xs font-semibold">Ordem de exibição <span className="font-normal text-muted-foreground">(opcional; ao final se vazio)</span><Input type="number" min="0" step="1" value={order} onChange={(event) => setOrder(event.target.value)} placeholder="Automática" /></label>
      <label className="flex items-center gap-2 text-xs font-semibold"><Switch checked={active} onCheckedChange={setActive} /> {active ? "Ativa na vitrine" : "Oculta da vitrine"}</label>
      <DialogFooter><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button><Button type="submit" disabled={!name.trim() || saveCategory.isPending}>{saveCategory.isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar categoria"}</Button></DialogFooter>
    </form></DialogContent></Dialog>

    <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => { if (!open) setPendingDelete(undefined); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir categoria?</AlertDialogTitle><AlertDialogDescription>A categoria <span className="font-semibold text-foreground">{pendingDelete?.name}</span> será excluída permanentemente. Essa ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={(event) => { event.preventDefault(); void removeCategory(); }}>Excluir categoria</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}
