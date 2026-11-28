import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type CartTemperature = "cold" | "ambient" | "none";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  temperature: CartTemperature;
  is_returnable: boolean;
  has_bottle: boolean;
};

type CartItemInput = Pick<CartItem, "id" | "name" | "price"> & Partial<Pick<CartItem, "temperature" | "is_returnable" | "has_bottle">>;

type CartCtx = {
  items: CartItem[];
  count: number;
  total: number;
  add: (item: CartItemInput, qty?: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const add = (input: CartItemInput, qty = 1) => {
    const item: CartItem = {
      ...input,
      quantity: qty,
      temperature: input.temperature ?? "none",
      is_returnable: input.is_returnable ?? false,
      has_bottle: input.has_bottle ?? true,
    };
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id && i.temperature === item.temperature && i.has_bottle === item.has_bottle);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id && i.temperature === item.temperature && i.has_bottle === item.has_bottle
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [...prev, item];
    });
  };

  const clear = () => setItems([]);

  const { count, total } = useMemo(
    () => ({
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    [items]
  );

  return <Ctx.Provider value={{ items, count, total, add, clear }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fora do CartProvider");
  return c;
}
