import { useEffect, useMemo, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Trash2, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useInventory } from "@/hooks/use-admin-products";
import { useSaveCombo } from "@/hooks/use-admin-combos";
import { supabaseConfigured } from "@/lib/supabase";
import { toast } from "sonner";
import { z } from "zod";

const itemSchema = z.object({
  product_id: z.string().uuid("Selecione um produto"),
  quantity: z.number().int().min(1, "Quantidade mínima 1"),
  temperature: z.enum(["cold", "ambient", "none"]),
});

const comboSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do combo"),
  description: z.string().optional().nullable(),
  image_url: z.string().optional().nullable(),
  combo_price: z.number().finite().min(0, "Informe um valor igual ou maior que zero"),
  original_price: z.number().finite().min(0).optional().nullable(),
  show_in_hero: z.boolean(),
  show_in_perfect_combos: z.boolean(),
  is_active: z.boolean(),
  items: z.array(itemSchema).min(1, "Adicione pelo menos um item ao combo"),
});

type ComboFormValues = z.infer<typeof comboSchema>;
type ItemFormValues = z.infer<typeof itemSchema>;

const emptyCombo: ComboFormValues = {
  name: "",
  description: null,
  image_url: null,
  combo_price: 0,
  original_price: null,
  show_in_hero: true,
  show_in_perfect_combos: true,
  is_active: true,
  items: [],
};

import type { ComboWithItems } from "@/lib/database.types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  combo?: ComboWithItems | undefined;
};

function formatBrl(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ComboFormDialog({ open, onOpenChange, combo }: Props) {
  const saveCombo = useSaveCombo();
  const { products } = useInventory();
  const [file, setFile] = useState<File>();
    const [preview, setPreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showProductSearch, setShowProductSearch] = useState(false);

  const form = useForm<ComboFormValues>({
    resolver: zodResolver(comboSchema),
    defaultValues: emptyCombo,
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });

  // Filter products for search
  const filteredProducts = useMemo(() => {
    if (!products.data) return [];
    const query = searchQuery.toLowerCase();
    return products.data.filter((p) =>
      p.name.toLowerCase().includes(query) ||
      (p.description ?? "").toLowerCase().includes(query)
    );
  }, [products.data, searchQuery]);

  // Calculate original_price from items
  const originalPrice = useMemo(() => {
    if (!products.data) return 0;
    let sum = 0;
    fields.forEach((field) => {
      const product = products.data?.find((p) => p.id === field.product_id);
      if (product) {
        sum += product.price * field.quantity;
      }
    });
    return sum;
  }, [fields, products.data]);

  // Update original_price in form when items change
  useEffect(() => {
    form.setValue("original_price", originalPrice, { shouldValidate: false, shouldDirty: false });
  }, [originalPrice, form]);

  // Load combo data when editing
  useEffect(() => {
    if (!open) return;
    if (combo) {
      form.reset({
        name: combo.name,
        description: combo.description,
        image_url: combo.image_url,
        combo_price: combo.combo_price,
        original_price: combo.original_price,
        show_in_hero: combo.show_in_hero,
        show_in_perfect_combos: combo.show_in_perfect_combos,
        is_active: combo.is_active,
        items: combo.combo_items?.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          temperature: item.temperature,
        })) ?? [],
      });
    } else {
      form.reset(emptyCombo);
    }
    setFile(undefined);
    setPreview(null);
  }, [open, combo, form]);

  // Handle file selection
  const chooseFile = (selected?: File) => {
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
      toast.error("Use uma imagem JPG, PNG ou WebP de até 5 MB.");
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    form.setValue("image_url", "");
  };

  const removeImage = () => {
    setFile(undefined);
    setPreview(null);
    form.setValue("image_url", "");
  };

  const handleAddItem = (productId: string) => {
    const exists = fields.some((f) => f.product_id === productId);
    if (exists) {
      toast.error("Produto já adicionado ao combo.");
      return;
    }
    append({ product_id: productId, quantity: 1, temperature: "cold" });
    setShowProductSearch(false);
    setSearchQuery("");
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      await saveCombo.mutateAsync({
        ...(combo ? { id: combo.id } : {}),
        values: {
          name: values.name,
          description: values.description ?? null,
          image_url: preview ?? values.image_url ?? null,
          combo_price: Number(values.combo_price),
          original_price: values.original_price === null || values.original_price === undefined ? null : Number(values.original_price),
          show_in_hero: values.show_in_hero,
          show_in_perfect_combos: values.show_in_perfect_combos,
          is_active: values.is_active,
          sort_order: combo?.sort_order ?? 0,
          items: values.items,
        },
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o combo.");
    }
  });

  if (!supabaseConfigured) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configurar Supabase</DialogTitle>
            <DialogDescription>Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para gerenciar combos.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{combo ? "Editar Combo" : "Novo Combo"}</DialogTitle>
          <DialogDescription>
            Preencha os dados do combo promocional. Selecione os produtos e suas quantidades/temperaturas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {/* Basic combo info */}
          <label className="space-y-1 text-xs font-semibold sm:col-span-2">
            Nome do combo
            <Input
              {...form.register("name")}
              placeholder="Ex: Combo Resenha"
            />
            {form.formState.errors.name && <span className="text-accent-red">{form.formState.errors.name.message}</span>}
          </label>

          <label className="space-y-1 text-xs font-semibold sm:col-span-2">
            Descrição curta <span className="text-muted-foreground">(opcional)</span>
            <Input {...form.register("description")} />
          </label>

          <label className="space-y-1 text-xs font-semibold">
            Preço do Combo (R$)
            <Input
              type="number"
              min="0"
              step="0.01"
              {...form.register("combo_price", { valueAsNumber: true })}
            />
            {form.formState.errors.combo_price && <span className="text-accent-red">{form.formState.errors.combo_price.message}</span>}
          </label>

          <label className="space-y-1 text-xs font-semibold">
            Preço original (R$) <span className="text-muted-foreground">(calculado automaticamente)</span>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={formatBrl(originalPrice)}
              readOnly
              className="bg-muted"
            />
          </label>

          {/* Image upload */}
          <label className="space-y-1 text-xs font-semibold sm:col-span-2">
            Imagem (JPG, PNG ou WebP, até 5 MB) <span className="text-muted-foreground">(opcional)</span>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            {preview ? (
              <img src={preview} alt="Prévia do combo" className="h-24 w-24 rounded-[8px] object-cover mt-2" />
            ) : (
              <div className="h-24 w-24 rounded-[8px] border border-border bg-muted text-muted-foreground flex items-center justify-center mt-2">
                <ImagePlus className="size-6" /> Nenhuma imagem
              </div>
            )}
            {preview && (
              <button
                type="button"
                onClick={removeImage}
                className="mt-2 text-xs font-semibold text-accent-red"
              >
                Remover imagem
              </button>
            )}
          </label>

          {/* Items section */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <label className="space-y-1 text-xs font-semibold">
                Itens do Combo
                <p className="text-xs text-muted-foreground mt-1">
                  Adicione produtos, quantidades e temperatura de cada um
                </p>
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowProductSearch(true)}
              >
                <Plus className="size-3.5" /> Adicionar item
              </Button>
            </div>

            {/* Product search modal */}
            {showProductSearch && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-[10px] border border-border bg-card p-4 shadow-float">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold">Selecionar Produto</h3>
                    <button
                      type="button"
                      onClick={() => setShowProductSearch(false)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-5" />
                    </button>
                  </div>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-9"
                      placeholder="Buscar produto..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {filteredProducts.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">Nenhum produto encontrado</p>
                    ) : (
                      filteredProducts.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleAddItem(product.id)}
                          className="w-full text-left p-3 rounded-[8px] border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition"
                        >
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs text-muted-foreground">{formatBrl(product.price)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Existing items */}
            {fields.length > 0 && (
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 rounded-[10px] border border-border bg-card p-3 shadow-card sm:grid-cols-[1fr_100px_120px_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {products.data?.find((p) => p.id === field.product_id)?.name ?? "Produto não encontrado"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {products.data?.find((p) => p.id === field.product_id)?.volume_label ?? ""}
                      </p>
                    </div>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      className="w-full"
                      {...form.register(`items.${index}.quantity`, { valueAsNumber: true })}
                    />
                    <Select
                      value={field.temperature}
                      onValueChange={(value) => form.setValue(`items.${index}.temperature`, value as "cold" | "ambient" | "none")}
                    >
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cold">Gelado</SelectItem>
                        <SelectItem value="ambient">Natural</SelectItem>
                        <SelectItem value="none">Sem temperatura</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="text-accent-red hover:bg-accent-red/10"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {fields.length === 0 && (
              <div className="rounded-[10px] border border-dashed border-border bg-card/50 p-8 text-center">
                <Plus className="mx-auto mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-semibold">Nenhum item adicionado</p>
                <p className="mt-1 text-xs text-muted-foreground">Clique em "Adicionar item" para começar</p>
              </div>
            )}
          </div>

          {/* Display toggles */}
          <Separator className="sm:col-span-2" />
          <div className="sm:col-span-2 space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Switch
                checked={form.watch("show_in_hero")}
                onCheckedChange={(value) => form.setValue("show_in_hero", value)}
              />
              Exibir na Vitrine (Home)
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Switch
                checked={form.watch("show_in_perfect_combos")}
                onCheckedChange={(value) => form.setValue("show_in_perfect_combos", value)}
              />
              Exibir na aba Combos Perfeitos
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Switch
                checked={form.watch("is_active")}
                onCheckedChange={(value) => form.setValue("is_active", value)}
              />
              Combo ativo
            </label>
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saveCombo.isPending}>
              {saveCombo.isPending ? "Salvando…" : combo ? "Atualizar Combo" : "Salvar Combo"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}