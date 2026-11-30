import type { Product } from "@/lib/database.types";

/**
 * Returns the available stock based on temperature_mode.
 * For 'dual': stock_cold + stock_ambient
 * For 'always_cold': stock_cold
 * For 'none': stock_ambient
 */
export function getAvailableStock(product: Product): number {
  switch (product.temperature_mode) {
    case "dual":
      return product.stock_cold + product.stock_ambient;
    case "always_cold":
      return product.stock_cold;
    case "none":
      return product.stock_ambient;
    default:
      return 0;
  }
}

/**
 * Returns whether the product is sold out (no available stock).
 */
export function isSoldOut(product: Product): boolean {
  return getAvailableStock(product) === 0 || (product.flavor_mode === "multiple" && !product.flavors.some((flavor) => flavor.available));
}

/**
 * Returns the temperature badge info for display on product cards.
 */
export function getTemperatureBadge(product: Product) {
  const available = getAvailableStock(product);

  if (product.flavor_mode === "multiple" && !product.flavors.some((flavor) => flavor.available)) {
    return { label: "Esgotado", showBadge: true, variant: "destructive" as const };
  }

  if (product.temperature_mode === "none") {
    return { label: "", showBadge: false };
  }

  if (product.temperature_mode === "dual") {
    if (available === 0) return { label: "Esgotado", showBadge: true, variant: "destructive" as const };
    if (product.stock_cold > 0 && product.stock_ambient > 0)
      return { label: "Gelada e Natural", showBadge: true };
    if (product.stock_cold > 0)
      return { label: "Gelada", showBadge: true };
    return { label: "Apenas Natural", showBadge: true };
  }

  if (product.temperature_mode === "always_cold") {
    if (available === 0) return { label: "Esgotado", showBadge: true, variant: "destructive" as const };
    return { label: "Gelado", showBadge: true };
  }

  return { label: "", showBadge: false };
}

/**
 * Returns the price display info: whether to show promo, old price, etc.
 */
export function getPriceDisplay(product: Product) {
  const hasPromo = product.promo_price !== null && product.promo_price > 0 && product.promo_price < product.price;

  if (hasPromo) {
    return {
      price: product.promo_price as number,
      oldPrice: product.price,
      showPromo: true,
    };
  }

  return {
    price: product.price,
    oldPrice: null,
    showPromo: false,
  };
}

/**
 * Returns whether the returnable badge should be shown.
 */
export function hasReturnableBadge(product: Product): boolean {
  return product.is_returnable === true;
}