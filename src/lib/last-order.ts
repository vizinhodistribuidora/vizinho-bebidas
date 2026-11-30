import { z } from "zod";

const KEY = "vizinho-last-order";

const lineSchema = z.object({
  id: z.string().uuid(),
  quantity: z.number().int().positive().max(100),
  temperature: z.enum(["cold", "ambient", "none"]),
  has_bottle: z.boolean(),
  flavor: z.string().optional(),
});
export type LastOrderLine = z.infer<typeof lineSchema>;

export function saveLastOrder(items: LastOrderLine[]) {
  try {
    const lines = items.map(({ id, quantity, temperature, has_bottle, flavor }) => ({ id, quantity, temperature, has_bottle, flavor }));
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch { /* Histórico é opcional. */ }
}

export function readLastOrder(): LastOrderLine[] {
  try {
    const parsed = z.array(lineSchema).max(50).safeParse(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}
