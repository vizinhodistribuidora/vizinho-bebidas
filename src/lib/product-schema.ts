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
  flavor_mode: z.enum(["single", "multiple"]),
  flavors: z.array(z.object({ name: z.string().trim().min(1), available: z.boolean() })).superRefine((flavors, context) => {
    if (flavors.some((flavor) => !flavor.name)) context.addIssue({ code: "custom", message: "Informe o nome de cada sabor." });
  }),
  stock_cold: optionalNonNegativeInt,
  stock_ambient: optionalNonNegativeInt,
  low_stock_alert: optionalNonNegativeInt,
  is_returnable: z.boolean(),
  bottle_deposit_price: optionalNonNegative,
  cost_price_jf: z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero."),
  cost_price_rj: z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero."),
  logistics_cost_rj: z.coerce.number().finite().min(0, "Informe um valor igual ou maior que zero."),
  active_supplier: z.enum(["JF", "RJ"]),
  is_active: z.boolean(),
}).superRefine((value, context) => {
  const promo = value.promo_price === "" || value.promo_price === undefined ? undefined : value.promo_price;
  if (typeof promo === "number" && promo > value.price) {
    context.addIssue({ code: "custom", path: ["promo_price"], message: "O preço promocional não pode superar o preço normal." });
  }
  if (value.is_returnable && (value.bottle_deposit_price === "" || value.bottle_deposit_price === undefined || value.bottle_deposit_price === null)) {
    context.addIssue({ code: "custom", path: ["bottle_deposit_price"], message: "Informe o valor do casco retornável." });
  }
  if (value.flavor_mode === "multiple" && value.flavors.length < 2) {
    context.addIssue({ code: "custom", path: ["flavors"], message: "Cadastre pelo menos dois sabores ou selecione sabor único." });
  }
  if (new Set(value.flavors.map((flavor) => flavor.name.toLocaleLowerCase())).size !== value.flavors.length) {
    context.addIssue({ code: "custom", path: ["flavors"], message: "Remova sabores repetidos." });
  }
});

export type ProductFormValues = z.input<typeof productSchema>;
export type ProductFormOutput = z.output<typeof productSchema>;