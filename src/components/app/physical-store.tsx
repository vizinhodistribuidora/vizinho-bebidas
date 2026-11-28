import { useMemo, useState } from "react";
import { Search, Plus, Minus, Trash2, ShoppingCart, Snowflake, ThermometerSun, Package, CreditCard, Banknote, QrCode, Receipt, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePhysicalStoreProducts, useRegisterPhysicalSale, usePhysicalSalesToday } from "@/hooks/use-physical-store";
import { supabaseConfigured } from "@/lib/supabase";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/database.types";

type CartItem = {
  product: Product;
  quantity: number;
  temperature: "cold" | "ambient" | "none";
  unit_price: number;
};

type PaymentMethod = "pix" | "dinheiro" | "cartao";

function availableStock(product: Product, temperature: "cold" | "ambient" | "none"): number {
  if (temperature === "cold") return product.stock_cold;
  if (temperature === "ambient") return product.stock_ambient;
  return product.stock_ambient;
}

function defaultTemperature(product: Product): "cold" | "ambient" | "none" {
  if (product.temperature_mode === "always_cold") return "cold";
  if (product.temperature_mode === "none") return "none";
  return "cold";
}

export function PhysicalStore() {
  const { data: products, isLoading: productsLoading, isError: productsError, refetch: refetchProducts } = usePhysicalStoreProducts();
  const registerSale = useRegisterPhysicalSale();
  const { data: salesToday, isLoading: salesLoading } = usePhysicalSalesToday();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [note, setNote] = useState("");
  const [tempProduct, setTempProduct] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    [cart]
  );
  const discountValue = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const total = Math.max(0, subtotal - discountValue);

  const addToCart = (product: Product, temperature: "cold" | "ambient" | "none") => {
    const existing = cart.find((item) => item.product.id === product.id && item.temperature === temperature);
    const maxStock = availableStock(product, temperature);
    if (existing) {
      if (existing.quantity >= maxStock) return;
      setCart((prev) =>
        prev.map((item) =>
          item.product.id === product.id && item.temperature === temperature
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      if (maxStock <= 0) return;
      setCart((prev) => [
        ...prev,
        { product, quantity: 1, temperature, unit_price: product.promo_price ?? product.price },
      ]);
    }
  };

  const selectProduct = (product: Product) => {
    if (product.temperature_mode === "dual") {
      setTempProduct(product);
      return;
    }
    addToCart(product, defaultTemperature(product));
  };

  const changeQuantity = (index: number, delta: number) => {
    setCart((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const maxStock = availableStock(item.product, item.temperature);
        const next = Math.max(1, Math.min(item.quantity + delta, maxStock));
        return { ...item, quantity: next };
      })
    );
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount("");
    setNote("");
  };

  const handleRegister = async () => {
    if (cart.length === 0) return;
    try {
      await registerSale.mutateAsync({
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          temperature: item.temperature,
          unit_price: item.unit_price,
        })),
        discount: discountValue,
        paymentMethod,
        note: note.trim() || null,
      });
      clearCart();
    } catch {
      // handled by mutation
    }
  };

  if (!supabaseConfigured) {
    return (
      <p className="rounded-[10px] border border-border bg-card p-5 text-sm">
        Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para registrar vendas físicas.
      </p>
    );
  }

  if (productsLoading) {
    return <p className="rounded-[10px] border border-border bg-card p-5 text-sm text-muted-foreground">Carregando produtos…</p>;
  }

  if (productsError) {
    return (
      <div className="rounded-[10px] border border-border bg-card p-5 text-sm">
        <p className="font-bold">Não foi possível carregar os produtos.</p>
        <Button className="mt-3" variant="outline" onClick={() => void refetchProducts()}>Tentar novamente</Button>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">Loja Física</h2>
        <p className="text-xs text-muted-foreground">Registre vendas feitas diretamente no balcão.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Product search + list */}
        <div className="space-y-3">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label="Buscar produto"
              placeholder="Buscar produto por nome…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="rounded-[10px] border border-border bg-card p-6 text-center">
                <Package className="mx-auto mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-semibold">Nenhum produto encontrado</p>
              </div>
            ) : (
              filtered.map((product) => {
                const soldOut = availableStock(product, defaultTemperature(product)) <= 0 &&
                  (product.temperature_mode !== "dual" || (product.stock_cold <= 0 && product.stock_ambient <= 0));
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => selectProduct(product)}
                    disabled={soldOut}
                    className={`flex w-full items-center gap-3 rounded-[10px] border border-border bg-card p-3 text-left shadow-card transition hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {product.image_url ? (
                      <img src={product.image_url} alt="" loading="lazy" className="size-11 rounded-[8px] object-cover" />
                    ) : (
                      <div className="flex size-11 items-center justify-center rounded-[8px] bg-muted text-muted-foreground">
                        <Package className="size-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {brl(product.promo_price ?? product.price)}
                        {product.temperature_mode === "dual" && " · Gelada/Natural"}
                        {product.temperature_mode === "always_cold" && " · Gelado"}
                      </p>
                    </div>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                      <Plus className="size-4" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Cart + summary */}
        <div className="space-y-3">
          <div className="rounded-[10px] border border-border bg-card p-3 shadow-card">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold"><ShoppingCart className="size-4" /> Cesta ({cart.length})</h3>
              {cart.length > 0 && (
                <button type="button" onClick={clearCart} className="text-xs font-semibold text-accent-red hover:underline">
                  Limpar
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Nenhum item na cesta. Busque e adicione produtos.</p>
            ) : (
              <div className="space-y-2">
                {cart.map((item, index) => (
                  <div key={`${item.product.id}-${item.temperature}`} className="flex items-center gap-2 rounded-[8px] border border-border bg-background p-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{item.product.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {item.temperature === "cold" ? "Gelada" : item.temperature === "ambient" ? "Natural" : "Sem temperatura"} · {brl(item.unit_price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="outline" className="size-7" aria-label="Diminuir" onClick={() => changeQuantity(index, -1)} disabled={item.quantity <= 1}>
                        <Minus className="size-3" />
                      </Button>
                      <span className="w-6 text-center text-xs font-extrabold">{item.quantity}</span>
                      <Button size="icon" variant="outline" className="size-7" aria-label="Aumentar" onClick={() => changeQuantity(index, 1)}>
                        <Plus className="size-3" />
                      </Button>
                    </div>
                    <Button size="icon" variant="ghost" className="size-7 text-accent-red" aria-label="Remover" onClick={() => removeItem(index)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[10px] border border-border bg-card p-3 shadow-card space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-bold">{brl(subtotal)}</span>
            </div>
            <label className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Desconto (R$)</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="w-28 text-right"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                placeholder="0,00"
              />
            </label>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Pagamento</span>
              <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix"><span className="flex items-center gap-1.5"><QrCode className="size-3.5" /> Pix</span></SelectItem>
                  <SelectItem value="dinheiro"><span className="flex items-center gap-1.5"><Banknote className="size-3.5" /> Dinheiro</span></SelectItem>
                  <SelectItem value="cartao"><span className="flex items-center gap-1.5"><CreditCard className="size-3.5" /> Cartão</span></SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Nome ou observação (opcional)"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm font-bold">Total</span>
              <span className="text-xl font-extrabold text-foreground">{brl(total)}</span>
            </div>
            <Button
              className="w-full"
              onClick={() => void handleRegister()}
              disabled={cart.length === 0 || registerSale.isPending}
            >
              <Receipt className="size-4" />
              {registerSale.isPending ? "Registrando…" : "Registrar Venda Física"}
            </Button>
          </div>
        </div>
      </div>

      {/* Today's sales history */}
      <div className="rounded-[10px] border border-border bg-card p-3 shadow-card">
        <h3 className="mb-2 text-sm font-bold">Vendas de hoje</h3>
        {salesLoading ? (
          <p className="py-4 text-center text-xs text-muted-foreground">Carregando…</p>
        ) : !salesToday || salesToday.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">Nenhuma venda física registrada hoje.</p>
        ) : (
          <div className="space-y-2">
            {salesToday.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-background p-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold">
                    {new Date(sale.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    {" · "}
                    {sale.order_items?.map((item) => `${item.quantity}x ${item.product_name}`).join(", ") ?? ""}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {sale.payment_method === "pix" ? "Pix" : sale.payment_method === "dinheiro" ? "Dinheiro" : sale.payment_method === "cartao" ? "Cartão" : "—"}
                    {sale.note ? ` · ${sale.note}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-extrabold">{brl(sale.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Temperature selection dialog */}
      <Dialog open={!!tempProduct} onOpenChange={(open) => { if (!open) setTempProduct(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{tempProduct?.name}</DialogTitle>
            <DialogDescription>Como prefere?</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {(["cold", "ambient"] as const).map((t) => {
              const Icon = t === "cold" ? Snowflake : ThermometerSun;
              const available = tempProduct ? availableStock(tempProduct, t) : 0;
              const label = t === "cold" ? "Gelada" : "Natural";
              return (
                <button
                  key={t}
                  type="button"
                  disabled={available <= 0}
                  onClick={() => {
                    if (tempProduct) addToCart(tempProduct, t);
                    setTempProduct(null);
                  }}
                  className={`flex flex-col items-center gap-1 rounded-[8px] border py-3 text-sm font-bold transition ${
                    available <= 0
                      ? "border-border bg-muted text-muted-foreground opacity-50"
                      : "border-border bg-background text-foreground hover:border-primary"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                  <span className="text-[10px] font-normal text-muted-foreground">{available} un.</span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}