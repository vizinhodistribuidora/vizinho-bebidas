import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Category, Product, Supplier, TemperatureMode } from "@/lib/database.types";
import { brl } from "@/lib/format";
import { productSchema, type ProductFormOutput, type ProductFormValues } from "@/lib/product-schema";
import { useInventory } from "@/hooks/use-admin-products";
import { toast } from "sonner";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; product?: Product | undefined; categories: Category[] };

const emptyForm: ProductFormValues = {
  name: "", category_id: "", description: "", price: 0, promo_price: "", image_url: "", volume_label: "",
  temperature_mode: "none", flavor_mode: "single", flavors: [], stock_cold: 0, stock_ambient: 0,
  low_stock_alert: 5, is_returnable: false, bottle_deposit_price: "", cost_price_jf: 0, cost_price_rj: 0,
  logistics_cost_rj: 0, active_supplier: "JF", is_active: true,
};

export function ProductFormDialog({ open, onOpenChange, product, categories }: Props) {
  const { saveProduct } = useInventory();
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState("");
  const [useCategoryMode, setUseCategoryMode] = useState(true);
  const form = useForm<ProductFormValues, unknown, ProductFormOutput>({ resolver: zodResolver(productSchema), defaultValues: emptyForm });
  const categoryId = form.watch("category_id");
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const mode = form.watch("temperature_mode");
  const flavorMode = form.watch("flavor_mode");
  const flavors = form.watch("flavors");
  const regularPrice = Number(form.watch("price")) || 0;
  const promoValue = form.watch("promo_price");
  const promoPrice = Number(promoValue);
  const price = promoValue !== "" && Number.isFinite(promoPrice) && promoPrice >= 0 ? promoPrice : regularPrice;
  const costJf = Number(form.watch("cost_price_jf")) || 0;
  const costRj = (Number(form.watch("cost_price_rj")) || 0) + (Number(form.watch("logistics_cost_rj")) || 0);
  const activeSupplier = form.watch("active_supplier");
  const savedImageUrl = form.watch("image_url") ?? "";
  const imagePreview = useMemo(() => preview || savedImageUrl, [preview, savedImageUrl]);

  useEffect(() => {
    if (!open) return;
    const category = categories.find((item) => item.id === product?.category_id) ?? categories[0];
    const categoryMode = category?.temperature_mode ?? "none";
    form.reset(product ? {
      name: product.name, category_id: product.category_id, description: product.description ?? "", price: product.price,
      promo_price: product.promo_price ?? "", image_url: product.image_url ?? "", volume_label: product.volume_label ?? "",
      temperature_mode: product.temperature_mode, flavor_mode: product.flavor_mode ?? "single", flavors: product.flavors ?? [],
      stock_cold: product.stock_cold, stock_ambient: product.stock_ambient, low_stock_alert: product.low_stock_alert,
      is_returnable: product.is_returnable, bottle_deposit_price: product.bottle_deposit_price ?? "", is_active: product.is_active,
      cost_price_jf: product.cost_price_jf, cost_price_rj: product.cost_price_rj,
      logistics_cost_rj: product.logistics_cost_rj, active_supplier: product.active_supplier,
    } : { ...emptyForm, category_id: category?.id ?? "", temperature_mode: categoryMode });
    setUseCategoryMode(!product || product.temperature_mode === categoryMode);
    setFile(undefined);
    setPreview("");
  }, [open, product, categories, form]);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const chooseCategory = (id: string) => {
    form.setValue("category_id", id, { shouldValidate: true });
    if (useCategoryMode) form.setValue("temperature_mode", categories.find((item) => item.id === id)?.temperature_mode ?? "none", { shouldValidate: true });
  };
  const chooseFile = (selected?: File) => {
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
      toast.error("Use uma imagem JPG, PNG ou WebP de até 5 MB.");
      return;
    }
    setFile(selected);
    setPreview("");
    form.setValue("image_url", "");
  };
  const submit = form.handleSubmit(async (values) => {
    try {
      await saveProduct.mutateAsync({ ...(product ? { id: product.id } : {}), values, ...(file ? { file } : {}) });
      onOpenChange(false);
    } catch {
      // Mutation reports a generic user-facing error.
    }
  });
  const setMode = (value: TemperatureMode) => {
    form.setValue("temperature_mode", value, { shouldValidate: true });
    setUseCategoryMode(value === selectedCategory?.temperature_mode);
  };
  const setFlavor = (index: number, name: string) => form.setValue(`flavors.${index}.name`, name, { shouldValidate: true });

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>{product ? "Editar produto" : "Novo produto"}</DialogTitle><DialogDescription>Preencha os dados do produto e do estoque. Apenas nome, categoria e preço são obrigatórios.</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold sm:col-span-2">Nome do produto<Input {...form.register("name")} />{form.formState.errors.name && <span className="text-accent-red">{form.formState.errors.name.message}</span>}</label>
        <label className="space-y-1 text-xs font-semibold">Categoria<Select value={categoryId} onValueChange={chooseCategory}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select>{selectedCategory && <span className="block text-muted-foreground">Modo herdado: {selectedCategory.temperature_mode}</span>}</label>
        <label className="space-y-1 text-xs font-semibold">Modo térmico<Select value={mode} onValueChange={(value) => setMode(value as TemperatureMode)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="dual">Gelado e geral</SelectItem><SelectItem value="always_cold">Sempre gelado</SelectItem><SelectItem value="none">Estoque geral</SelectItem></SelectContent></Select><span className="flex items-center gap-2 pt-1 text-muted-foreground"><Switch checked={useCategoryMode} onCheckedChange={(checked) => { setUseCategoryMode(checked); if (checked) form.setValue("temperature_mode", selectedCategory?.temperature_mode ?? "none"); }} /> Herdar modo da categoria</span></label>
        <label className="space-y-1 text-xs font-semibold">Preço normal (R$)<Input type="number" min="0" step="0.01" {...form.register("price", { valueAsNumber: true })} />{form.formState.errors.price && <span className="text-accent-red">{form.formState.errors.price.message}</span>}</label>
        <label className="space-y-1 text-xs font-semibold">Preço promocional (R$) <span className="text-muted-foreground">(opcional)</span><Input type="number" min="0" step="0.01" {...form.register("promo_price")} />{form.formState.errors.promo_price && <span className="text-accent-red">{form.formState.errors.promo_price.message}</span>}</label>
        <label className="space-y-1 text-xs font-semibold">Volume <span className="text-muted-foreground">(opcional)</span><Input {...form.register("volume_label")} placeholder="Ex: 473ml, 600ml, 2L" /></label>
        <section className="space-y-3 rounded-[8px] border border-border p-3 sm:col-span-2"><div><p className="text-xs font-bold">Custos e Fornecedores</p><p className="text-[11px] text-muted-foreground">Informe os custos unitários para simular a margem real.</p></div><div className="grid gap-3 sm:grid-cols-3"><label className="space-y-1 text-xs font-semibold">Custo JF (R$)<Input type="number" min="0" step="0.01" {...form.register("cost_price_jf", { valueAsNumber: true })} /></label><label className="space-y-1 text-xs font-semibold">Custo RJ (R$)<Input type="number" min="0" step="0.01" {...form.register("cost_price_rj", { valueAsNumber: true })} /></label><label className="space-y-1 text-xs font-semibold">Custo de Busca RJ (R$)<Input type="number" min="0" step="0.01" {...form.register("logistics_cost_rj", { valueAsNumber: true })} /></label></div><fieldset><legend className="mb-2 text-xs font-semibold">Fornecedor Atual do Estoque</legend><div className="flex gap-2">{(["JF", "RJ"] as Supplier[]).map((supplier) => <Button key={supplier} type="button" variant={activeSupplier === supplier ? "default" : "outline"} aria-pressed={activeSupplier === supplier} onClick={() => form.setValue("active_supplier", supplier, { shouldValidate: true })}>{supplier}</Button>)}</div></fieldset><div className="grid gap-2 sm:grid-cols-2"><div className={`rounded-[8px] border p-3 ${activeSupplier === "JF" ? "border-primary bg-primary/10" : "border-border"}`}><p className="text-xs font-bold">JF {activeSupplier === "JF" && "· Selecionado"}</p><p className="mt-1 text-xs">Custo Total: {brl(costJf)}</p><p className="text-xs">Lucro: {brl(price - costJf)} ({price > 0 ? `${(((price - costJf) / price) * 100).toFixed(1)}%` : "—"})</p></div><div className={`rounded-[8px] border p-3 ${activeSupplier === "RJ" ? "border-primary bg-primary/10" : "border-border"}`}><p className="text-xs font-bold">RJ {activeSupplier === "RJ" && "· Selecionado"}</p><p className="mt-1 text-xs">Custo Total: {brl(costRj)}</p><p className="text-xs">Lucro: {brl(price - costRj)} ({price > 0 ? `${(((price - costRj) / price) * 100).toFixed(1)}%` : "—"})</p></div></div></section>
        <section className="space-y-3 rounded-[8px] border border-border p-3 sm:col-span-2"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold">Sabores do produto</p><p className="text-[11px] text-muted-foreground">Ative a seleção para bebidas com mais de um sabor.</p></div><Switch checked={flavorMode === "multiple"} aria-label="Produto possui sabores diferentes" onCheckedChange={(checked) => form.setValue("flavor_mode", checked ? "multiple" : "single", { shouldValidate: true })} /></div>{flavorMode === "multiple" && <><div className="space-y-2">{flavors.map((flavor, index) => <div key={index} className="flex items-center gap-2"><Input value={flavor.name} aria-label={`Sabor ${index + 1}`} placeholder="Nome do sabor" onChange={(event) => setFlavor(index, event.target.value)} /><Button type="button" variant="outline" size="icon" aria-label={`Remover sabor ${flavor.name || index + 1}`} onClick={() => form.setValue("flavors", flavors.filter((_, itemIndex) => itemIndex !== index), { shouldValidate: true })}><Trash2 className="size-4" /></Button></div>)}</div><Button type="button" variant="outline" size="sm" onClick={() => form.setValue("flavors", [...flavors, { name: "", available: true }])}><Plus className="size-4" />Adicionar sabor</Button>{form.formState.errors.flavors && <p className="text-xs text-accent-red">{form.formState.errors.flavors.message?.toString()}</p>}</>}</section>
        {mode === "dual" && <label className="space-y-1 text-xs font-semibold">Estoque geral <span className="text-muted-foreground">(opcional)</span><Input type="number" min="0" step="1" {...form.register("stock_ambient", { valueAsNumber: true })} /></label>}
        {mode !== "none" && <label className="space-y-1 text-xs font-semibold">Estoque gelado <span className="text-muted-foreground">(opcional)</span><Input type="number" min="0" step="1" {...form.register("stock_cold", { valueAsNumber: true })} /></label>}
        {mode === "none" && <label className="space-y-1 text-xs font-semibold">Estoque geral <span className="text-muted-foreground">(opcional)</span><Input type="number" min="0" step="1" {...form.register("stock_ambient", { valueAsNumber: true })} /></label>}
        <label className="space-y-1 text-xs font-semibold">Alerta de estoque baixo <span className="text-muted-foreground">(opcional)</span><Input type="number" min="0" step="1" {...form.register("low_stock_alert", { valueAsNumber: true })} /></label>
        <label className="flex items-center gap-2 pt-5 text-xs font-semibold"><Switch checked={form.watch("is_returnable")} onCheckedChange={(value) => form.setValue("is_returnable", value)} /> Produto retornável</label>
        {form.watch("is_returnable") && <label className="space-y-1 text-xs font-semibold">Valor do casco (R$) <span className="text-muted-foreground">(obrigatório se retornável)</span><Input type="number" min="0" step="0.01" {...form.register("bottle_deposit_price")} />{form.formState.errors.bottle_deposit_price && <span className="text-accent-red">{form.formState.errors.bottle_deposit_price.message}</span>}</label>}
        <label className="space-y-1 text-xs font-semibold sm:col-span-2">Descrição <span className="text-muted-foreground">(opcional)</span><textarea className="min-h-20 w-full rounded-[8px] border border-input bg-transparent px-3 py-2 text-sm" {...form.register("description")} /></label>
        <div className="space-y-2 sm:col-span-2"><label className="block space-y-1 text-xs font-semibold">Imagem (JPG, PNG ou WebP, até 5 MB) <span className="text-muted-foreground">(opcional)</span><Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseFile(event.target.files?.[0])} /></label><label className="block space-y-1 text-xs font-semibold">Ou URL da imagem <span className="text-muted-foreground">(opcional)</span><Input type="url" value={savedImageUrl} onChange={(event) => { form.setValue("image_url", event.target.value); setFile(undefined); }} placeholder="https://…" /></label>{imagePreview ? <img src={imagePreview} alt="Prévia do produto" className="h-28 w-28 rounded-[8px] border border-border object-cover" /> : <div className="flex h-20 items-center gap-2 text-xs text-muted-foreground"><ImagePlus className="size-5" /> Nenhuma imagem selecionada</div>}</div>
        <label className="flex items-center gap-2 text-xs font-semibold"><Switch checked={form.watch("is_active")} onCheckedChange={(value) => form.setValue("is_active", value)} /> Produto ativo</label>
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" disabled={saveProduct.isPending}>{saveProduct.isPending ? "Salvando…" : "Salvar produto"}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}