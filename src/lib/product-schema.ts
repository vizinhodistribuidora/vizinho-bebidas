import { z } from "zod";

const nonNegative = z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero.");

export const productSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do produto."),
  category_id: z.string().uuid("Selecione uma categoria."),
  description: z.string(),
  price: nonNegative,
  promo_price: z.union([z.literal(""), nonNegative]).optional(),
  image_url: z.string(),
  temperature_mode: z.enum(["dual", "always_cold", "none"]),
  stock_general: nonNegative,
  stock_cold: nonNegative,
  low_stock_alert: nonNegative,
  is_returnable: z.boolean(),
  deposit_price: z.union([z.literal(""), nonNegative]).optional(),
  is_active: z.boolean(),
}).superRefine((value, context) => {
  for (const field of ["stock_general", "stock_cold", "low_stock_alert"] as const) {
    if (!Number.isInteger(value[field])) context.addIssue({ code: "custom", path: [field], message: "Informe uma quantidade inteira." });
  }
  const promo = value.promo_price === "" ? undefined : value.promo_price;
  if (typeof promo === "number" && promo > value.price) {
    context.addIssue({ code: "custom", path: ["promo_price"], message: "O preço promocional não pode superar o preço normal." });
  }
  if (value.is_returnable && (value.deposit_price === "" || value.deposit_price === undefined)) {
    context.addIssue({ code: "custom", path: ["deposit_price"], message: "Informe o valor do casco retornável." });
  }
});

export type ProductFormValues = z.input<typeof productSchema>;
export type ProductFormOutput = z.output<typeof productSchema>;
