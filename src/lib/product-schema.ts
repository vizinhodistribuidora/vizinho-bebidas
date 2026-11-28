import { z } from "zod";

const optionalNonNegative = z.union([z.literal(""), z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero.")]).optional().nullable();
const optionalNonNegativeInt = z.union([z.literal(""), z.coerce.number().finite().min(0, "Informe uma quantidade inteira igual ou maior que zero.").int()]).optional().nullable();

export const productSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do produto."),
  category_id: z.string().uuid("Selecione uma categoria."),
  description: z.string().optional().nullable(),
  price: z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero."),
  promo_price: optionalNonNegative,
  image_url: z.string().optional().nullable(),
  volume_label: z.string().optional().nullable(),
  temperature_mode: z.enum(["dual", "always_cold", "none"]),
  stock_cold: optionalNonNegativeInt,
  stock_ambient: optionalNonNegativeInt,
  low_stock_alert: optionalNonNegativeInt,
  is_returnable: z.boolean(),
  bottle_deposit_price: optionalNonNegative,
  is_active: z.boolean(),
}).superRefine((value, context) => {
  const promo = value.promo_price === "" || value.promo_price === undefined ? undefined : value.promo_price;
  if (typeof promo === "number" && promo > value.price) {
    context.addIssue({ code: "custom", path: ["promo_price"], message: "O preço promocional não pode superar o preço normal." });
  }
  if (value.is_returnable && (value.bottle_deposit_price === "" || value.bottle_deposit_price === undefined || value.bottle_deposit_price === null)) {
    context.addIssue({ code: "custom", path: ["bottle_deposit_price"], message: "Informe o valor do casco retornável." });
  }
});

export type ProductFormValues = z.input<typeof productSchema>;
export type ProductFormOutput = z.output<typeof productSchema>;