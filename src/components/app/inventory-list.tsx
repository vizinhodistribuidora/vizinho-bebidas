import { useMemo, useState } from "react";
import { AlertTriangle, ImagePlus, Minus, PackagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MarkupSettingsPanel, calculateMarkups } from "@/components/app/markup-settings-panel";
import { useMarkupSettings, DEFAULT_MARKUP_SETTINGS } from "@/hooks/use-markup-settings";
import type { Product } from "@/lib/database.types";
import { brl } from "@/lib/format";
import { useInventory } from "@/hooks/use-admin-products";
import { ProductFormDialog } from "@/components/app/product-form-dialog";
import { supabaseConfigured } from "@/lib/supabase";
import { toast } from "sonner";

export function InventoryList() {
  const { categories, products, updateProduct, deleteProduct, searchProductPhoto } = useInventory();
  const markupSettings = useMarkupSettings();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [editing, setEditing] = useState<Product>();
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Product>();
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [photoBatch, setPhotoBatch] = useState<{ current: number; total: number; failed: number } | null>(null);
  const categoryItems = categories.data ?? [];
  const markupValues = markupSettings.data ? {
    monthly_fixed_costs: markupSettings.data.monthly_fixed_costs,
    rj_trip_extra_cost: markupSettings.data.rj_trip_extra_cost,
    average_monthly_revenue: markupSettings.data.average_monthly_revenue,
    average_card_fee_percent: markupSettings.data.average_card_fee_percent,
    net_profit_target_percent: markupSettings.data.net_profit_target_percent,
  } : DEFAULT_MARKUP_SETTINGS;
  const markups = calculateMarkups(markupValues);
  const visible = useMemo(() => (products.data ?? []).filter((product) => {
    const category = categoryItems.find((item) => item.id === product.category_id);
    return product.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())
      && (categoryFilter === "all" || product.category_id === categoryFilter)
      && (supplierFilter === "all" || product.active_supplier === supplierFilter)
      && Boolean(category);
  }), [products.data, categoryItems, search, categoryFilter, supplierFilter]);

  const increment = async (product: Product, field: "stock_ambient" | "stock_cold", amount: number) => {
    setPending((state) => ({ ...state, [`${product.id}-${field}`]: true }));
    try {
      await updateProduct.mutateAsync({ id: product.id, changes: { [field]: Math.max(0, product[field] + amount) } });
    } catch {
      // Mutation restores the cached value and notifies the user.
    } finally {
      setPending((state) => ({ ...state, [`${product.id}-${field}`]: false }));
    }
  };

  const toggleFlavor = async (product: Product, flavorName: string, available: boolean) => {
    setPending((state) => ({ ...state, [`${product.id}-flavors`]: true }));
    const flavors = product.flavors.map((flavor) => flavor.name === flavorName ? { ...flavor, available } : flavor);
    try {
      await updateProduct.mutateAsync({ id: product.id, changes: { flavors } });
    } catch {
      // Mutation restores the cached value and notifies the user.
    } finally {
      setPending((state) => ({ ...state, [`${product.id}-flavors`]: false }));
    }
  };

  const findPhoto = async (product: Product, quiet = false) => {
    const category = categoryItems.find((item) => item.id === product.category_id)?.name ?? "";
    try {
      await searchProductPhoto.mutateAsync({ product, category });
      if (!quiet) toast.success(`Foto atualizada: ${product.name}`);
      return true;
    } catch (error) {
      if (!quiet) toast.error(`${product.name}: ${error instanceof Error ? error.message : "não foi possível buscar a foto."}`);
      return false;
    }
  };

  const applySuggestedPrice = async (product: Product, price: number) => {
    try {
      await updateProduct.mutateAsync({ id: product.id, changes: { price, promo_price: null } });
      toast.success(`Preço de venda atualizado para ${brl(price)}.`);
    } catch {
      // Mutation reports the failure and restores the cached value.
    }
  };

  const findMissingPhotos = async () => {
    const missing = (products.data ?? []).filter((product) => !product.image_url?.trim());
    if (!missing.length) {
      toast.info("Todos os produtos já têm foto.");
      return;
    }
    setPhotoBatch({ current: 0, total: missing.length, failed: 0 });
    let failed = 0;
    try {
      for (const [index, product] of missing.entries()) {
        const found = await findPhoto(product, true);
        if (!found) failed += 1;
        setPhotoBatch({ current: index + 1, total: missing.length, failed });
        if (index < missing.length - 1) await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
    } finally {
      setPhotoBatch(null);
    }
    toast.success(`Lote concluído: ${missing.length - failed} foto(s) atualizada(s), ${failed} sem foto.`);
  };

  const controls = (product: Product, field: "stock_ambient" | "stock_cold", label: string) => {
    const low = product[field] <= product.low_stock_alert;
    const busy = pending[`${product.id}-${field}`] ?? false;
    return <div key={field} className="flex items-center gap-1.5 text-xs"><span className="w-12 text-muted-foreground">{label}</span><Button size="icon" variant="outline" className="size-7" aria-label={`Diminuir ${label} de ${product.name}`} disabled={busy || product[field] <= 0} onClick={() => void increment(product, field, -1)}><Minus className="size-3" /></Button><span className={`min-w-8 text-center font-extrabold ${low ? "text-accent-red" : "text-foreground"}`} aria-live="polite">{busy ? "…" : product[field]}</span><Button size="icon" variant="outline" className="size-7" aria-label={`Aumentar ${label} de ${product.name}`} disabled={busy} onClick={() => void increment(product, field, 1)}><Plus className="size-3" /></Button>{low && <span className="flex items-center gap-1 font-semibold text-accent-red"><AlertTriangle className="size-3.5" /> Baixo</span>}</div>;
  };

  if (!supabaseConfigured) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm">Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para conectar o estoque ao Supabase.</p>;
  if (categories.isLoading || products.isLoading) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm text-muted-foreground">Carregando estoque…</p>;
  if (categories.isError || products.isError) return <div className="rounded-[10px] border border-border bg-card p-5 text-sm"><p className="font-bold">Não foi possível carregar o estoque.</p><p className="mt-1 text-muted-foreground">Aplique a migration de produtos e categorias no Supabase e tente novamente.</p><Button className="mt-3" variant="outline" onClick={() => { void categories.refetch(); void products.refetch(); }}>Tentar novamente</Button></div>;

  return <section>
    <MarkupSettingsPanel />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold">Estoque <span className="text-sm font-semibold text-muted-foreground">({products.data?.length ?? 0})</span></h2><p className="text-xs text-muted-foreground">Gerencie produtos e quantidades disponíveis.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void findMissingPhotos()} disabled={photoBatch !== null}><ImagePlus className="size-4" /> {photoBatch ? "Buscando fotos…" : "Buscar Fotos em Lote"}</Button><Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><PackagePlus className="size-4" /> Novo Produto</Button></div></div>
    {photoBatch && <div className="mb-4 rounded-[10px] border border-border bg-card p-3" aria-live="polite"><div className="flex justify-between gap-3 text-xs"><span className="font-semibold">Buscando fotos… {photoBatch.current} de {photoBatch.total}</span><span className="text-muted-foreground">{photoBatch.failed} sem resultado</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${photoBatch.total ? (photoBatch.current / photoBatch.total) * 100 : 0}%` }} /></div></div>}
    <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_200px_180px]"><label className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" aria-label="Buscar produto" placeholder="Buscar por nome" value={search} onChange={(event) => setSearch(event.target.value)} /></label><Select value={categoryFilter} onValueChange={setCategoryFilter}><SelectTrigger aria-label="Filtrar categoria"><SelectValue placeholder="Todas as categorias" /></SelectTrigger><SelectContent><SelectItem value="all">Todas as categorias</SelectItem>{categoryItems.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select><Select value={supplierFilter} onValueChange={setSupplierFilter}><SelectTrigger aria-label="Filtrar fornecedor ativo"><SelectValue placeholder="Todos fornecedores" /></SelectTrigger><SelectContent><SelectItem value="all">Todos fornecedores</SelectItem><SelectItem value="JF">Comprados em JF</SelectItem><SelectItem value="RJ">Comprados no RJ</SelectItem></SelectContent></Select></div>
    {visible.length === 0 ? <div className="rounded-[10px] border border-border bg-card p-8 text-center"><PackagePlus className="mx-auto mb-2 size-6 text-muted-foreground" /><p className="text-sm font-semibold">{products.data?.length ? "Nenhum produto encontrado." : "Seu estoque está vazio."}</p><p className="mt-1 text-xs text-muted-foreground">Cadastre um produto ou ajuste os filtros.</p></div> : <div className="space-y-2"><AnimatePresence initial={false}>{visible.map((product) => {
      const category = categoryItems.find((item) => item.id === product.category_id)!;
      const photoBusy = searchProductPhoto.isPending && searchProductPhoto.variables?.product.id === product.id;
      const flavorBusy = pending[`${product.id}-flavors`] ?? false;
      const activeCost = product.active_supplier === "RJ" ? product.cost_price_rj : product.cost_price_jf;
      const alternateCost = product.active_supplier === "RJ" ? product.cost_price_jf : product.cost_price_rj;
      const salePrice = product.promo_price ?? product.price;
      const profit = salePrice - activeCost;
      const margin = salePrice > 0 ? (profit / salePrice) * 100 : 0;
      const lowMargin = profit < 0 || margin < 10;
      const suggestedJf = markups.markupJf === null ? null : Math.round(product.cost_price_jf * markups.markupJf * 100) / 100;
      const suggestedRj = markups.markupRj === null ? null : Math.round(product.cost_price_rj * markups.markupRj * 100) / 100;
      const betterSupplier = suggestedJf === null || suggestedRj === null ? null : suggestedJf <= suggestedRj ? "JF" : "RJ";
      const fixedWeight = product.active_supplier === "JF" ? markups.fixedWeightJf : markups.fixedWeightRj;
      const netMargin = salePrice > 0 ? ((salePrice - activeCost - salePrice * markupValues.average_card_fee_percent / 100 - salePrice * fixedWeight / 100) / salePrice) * 100 : 0;
      const meetsProfitTarget = netMargin >= markupValues.net_profit_target_percent;
      return <motion.article layout key={product.id} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 34 }} className="grid gap-3 rounded-[10px] border border-border bg-card p-3 shadow-card sm:grid-cols-[56px_minmax(0,1fr)_auto] sm:items-center">
        {product.image_url ? <img src={product.image_url} alt="" loading="lazy" className="size-14 rounded-[8px] object-cover" /> : <div className="flex size-14 items-center justify-center rounded-[8px] bg-muted text-muted-foreground"><PackagePlus className="size-5" /></div>}
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-bold">{product.name}</p><span className={`rounded-[6px] px-2 py-0.5 text-[10px] font-bold ${product.is_active ? "bg-primary/30 text-foreground" : "bg-muted text-muted-foreground"}`}>{product.is_active ? "Ativo" : "Pausado"}</span><Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[10px]" aria-label={`Alternar fornecedor ativo de ${product.name} para ${product.active_supplier === "JF" ? "RJ" : "JF"}`} onClick={() => updateProduct.mutate({ id: product.id, changes: { active_supplier: product.active_supplier === "JF" ? "RJ" : "JF" } })}>{product.active_supplier === "JF" ? "Fornecedor JF" : "Fornecedor RJ"} · Alternar</Button></div>
          <p className="text-xs text-muted-foreground">{category.name} · Venda {brl(product.promo_price ?? product.price)}{product.promo_price !== null && <span className="ml-1 line-through">{brl(product.price)}</span>}</p>
          <div className="mt-2 space-y-0.5 text-xs"><p className="font-semibold">Custo Atual ({product.active_supplier}): {brl(activeCost)}</p><p className="text-muted-foreground">Ref. {product.active_supplier === "JF" ? "RJ" : "JF"}: {brl(alternateCost)}</p><p className={`font-bold ${lowMargin ? "text-accent-red" : "text-emerald-600"}`}>Lucro real: {brl(profit)} ({margin.toFixed(1)}%){lowMargin && <span> · Margem baixa</span>}</p><p className={`font-bold ${meetsProfitTarget ? "text-emerald-600" : "text-amber-600"}`}>Margem líquida real: {netMargin.toFixed(1)}% · Meta {markupValues.net_profit_target_percent.toFixed(1)}%</p></div>
          <div className="mt-2 space-y-1.5 text-xs"><p className="font-semibold">Preços sugeridos{betterSupplier && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Melhor opção: {betterSupplier}</span>}</p><div className="flex flex-wrap items-center gap-2"><span className="text-muted-foreground">JF: {suggestedJf === null ? "—" : brl(suggestedJf)}</span>{suggestedJf !== null && <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[10px]" disabled={updateProduct.isPending} onClick={() => void applySuggestedPrice(product, suggestedJf)}>Aplicar JF</Button>}<span className="ml-1 text-muted-foreground">RJ: {suggestedRj === null ? "—" : brl(suggestedRj)}</span>{suggestedRj !== null && <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[10px]" disabled={updateProduct.isPending} onClick={() => void applySuggestedPrice(product, suggestedRj)}>Aplicar RJ</Button>}</div></div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">{product.temperature_mode === "dual" && controls(product, "stock_ambient", "Geral")}{product.temperature_mode !== "none" && controls(product, "stock_cold", "Gelado")}{product.temperature_mode === "none" && controls(product, "stock_ambient", "Estoque")}</div>
          {product.flavor_mode === "multiple" && <div className="mt-3 space-y-2 border-t border-border pt-2"><p className="text-[11px] font-bold text-muted-foreground">Sabores disponíveis</p>{product.flavors.map((flavor) => <label key={flavor.name} className="flex items-center gap-2 text-xs"><Switch checked={flavor.available} aria-label={`${flavor.available ? "Desativar" : "Ativar"} sabor ${flavor.name} de ${product.name}`} disabled={flavorBusy} onCheckedChange={(checked) => void toggleFlavor(product, flavor.name, checked)} />{flavor.name}<span className={flavor.available ? "text-emerald-600" : "text-muted-foreground"}>{flavor.available ? "Disponível" : "Indisponível"}</span></label>)}</div>}
        </div>
        <div className="flex items-center justify-end gap-2"><label className="flex items-center gap-2 text-xs font-semibold">{product.is_active ? "Ativo" : "Pausado"}<Switch checked={product.is_active} aria-label={`${product.is_active ? "Pausar" : "Ativar"} ${product.name}`} disabled={updateProduct.isPending} onCheckedChange={(checked) => updateProduct.mutate({ id: product.id, changes: { is_active: checked } })} /></label><Button variant="outline" size="icon" aria-label={`${product.image_url ? "Buscar outra foto de" : "Buscar foto de"} ${product.name}`} title={product.image_url ? "Buscar outra foto" : "Buscar foto"} disabled={photoBusy || photoBatch !== null} onClick={() => void findPhoto(product)}><ImagePlus className="size-4" /></Button><Button variant="outline" size="icon" aria-label={`Editar ${product.name}`} onClick={() => { setEditing(product); setFormOpen(true); }}><Pencil /></Button><Button type="button" variant="ghost" size="icon" className="text-accent-red/80 transition-colors hover:bg-accent-red/10 hover:text-accent-red" aria-label={`Excluir ${product.name}`} title="Excluir definitivamente" onClick={() => setPendingDelete(product)}><Trash2 className="size-4" /></Button></div>
      </motion.article>;
    })}</AnimatePresence></div>}
    <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} {...(editing ? { product: editing } : {})} categories={categoryItems} />
    <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => { if (!open && !deleteProduct.isPending) setPendingDelete(undefined); }}>
      <AlertDialogContent className="rounded-2xl border-border/60">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir produto permanentemente?</AlertDialogTitle>
          <AlertDialogDescription>Tem certeza que deseja excluir <span className="font-semibold text-foreground">{pendingDelete?.name}</span> permanentemente do estoque? Essa ação não pode ser desfeita.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteProduct.isPending}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={deleteProduct.isPending} onClick={() => {
            if (!pendingDelete) return;
            const productId = pendingDelete.id;
            deleteProduct.mutate(productId, { onSuccess: () => setPendingDelete(undefined) });
          }}>{deleteProduct.isPending ? "Excluindo…" : "Excluir definitivamente"}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}
