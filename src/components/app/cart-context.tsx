import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useActiveProducts } from "@/hooks/use-public-products";
import { usePublicCombos } from "@/hooks/use-public-combos";
import { cartKey, itemLimit } from "@/lib/cart";

const itemSchema = z.object({ id: z.string().uuid(), name: z.string(), price: z.number().nonnegative(), quantity: z.number().int().positive().max(100), temperature: z.enum(["cold", "ambient", "none"]), is_returnable: z.boolean(), has_bottle: z.boolean(), flavor: z.string().optional(), combo_group: z.string().uuid().optional(), combo_role: z.enum(["base", "energy-can", "energy-2l", "flavored-ice", "ice-sack"]).optional(), offer_choice: z.string().max(200).optional() });
export type CartItem = z.infer<typeof itemSchema>;
type CartItemInput = Pick<CartItem, "id" | "name" | "price"> & Partial<Pick<CartItem, "temperature" | "is_returnable" | "has_bottle" | "flavor" | "combo_group" | "combo_role" | "offer_choice">>;
type CartCtx = {
  items: CartItem[]; count: number; total: number; ready: boolean; open: boolean;
  setOpen: (open: boolean) => void;
  add: (item: CartItemInput, qty?: number) => boolean;
  updateQuantity: (item: CartItem, quantity: number) => void;
  remove: (item: CartItem) => void;
  removeCombo: (groupId: string) => void;
  clear: () => void;
};
const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const products = useActiveProducts();
  const combos = usePublicCombos();
  useEffect(() => {
    try {
      const stored = z.array(itemSchema).max(50).safeParse(JSON.parse(localStorage.getItem("vizinho-cart") ?? "[]"));
      if (stored.success) setItems(stored.data);
    } catch { /* Storage can be blocked by the browser. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try { localStorage.setItem("vizinho-cart", JSON.stringify(items)); } catch { /* Keep the cart usable in memory. */ }
    }
  }, [items, ready]);

  const add = (input: CartItemInput, qty = 1) => {
    const item: CartItem = { ...input, quantity: qty, temperature: input.temperature ?? "none", is_returnable: input.is_returnable ?? false, has_bottle: input.has_bottle ?? true };
    if (!products.data || !combos.data) { toast.error("Aguarde o catálogo carregar e tente novamente."); return false; }
    const comboWithoutStockParts = combos.data.some((combo) => combo.id === item.id && combo.combo_items.length === 0);
    if (comboWithoutStockParts) {
      const existingOffer = items.find((row) => cartKey(row) === cartKey(item));
      const quantity = (existingOffer?.quantity ?? 0) + qty;
      if (quantity > 100) { toast.error("Quantidade máxima atingida."); return false; }
      setItems((prev) => existingOffer ? prev.map((row) => cartKey(row) === cartKey(item) ? { ...item, quantity } : row) : [...prev, item]);
      return true;
    }
    const existing = items.find((row) => cartKey(row) === cartKey(item));
    const limit = itemLimit(item, items, products.data, combos.data);
    const quantity = (existing?.quantity ?? 0) + qty;
    if (quantity > limit) { toast.error("Quantidade indisponível nesta opção. Revise sua sacola."); return false; }
    setItems((prev) => existing ? prev.map((row) => cartKey(row) === cartKey(item) ? { ...item, quantity } : row) : [...prev, item]);
    return true;
  };
  const remove = (item: CartItem) => setItems((prev) => prev.filter((row) => item.combo_group ? row.combo_group !== item.combo_group : cartKey(row) !== cartKey(item)));
  const removeCombo = (groupId: string) => setItems((prev) => prev.filter((row) => row.combo_group !== groupId));
  const updateQuantity = (item: CartItem, quantity: number) => {
    if (quantity <= 0) { remove(item); return; }
    const limit = itemLimit(item, items, products.data ?? [], combos.data ?? []);
    if (quantity > item.quantity && quantity > limit) { toast.error("Limite disponível atingido para esta opção."); return; }
    setItems((prev) => prev.map((row) => cartKey(row) === cartKey(item) ? { ...row, quantity } : row));
  };
  const clear = () => setItems([]);
  const { count, total } = useMemo(() => ({ count: items.reduce((sum, i) => sum + i.quantity, 0), total: items.reduce((sum, i) => sum + i.price * i.quantity, 0) }), [items]);
  return <Ctx.Provider value={{ items, count, total, ready, open, setOpen, add, updateQuantity, remove, removeCombo, clear }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const context = useContext(Ctx);
  if (!context) throw new Error("useCart fora do CartProvider");
  return context;
}
