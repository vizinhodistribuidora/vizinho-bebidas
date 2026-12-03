export function slugifyCategoryName(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function uniqueCategorySlug(name: string, existingSlugs: string[]): string {
  const base = slugifyCategoryName(name);
  if (!existingSlugs.includes(base)) return base;
  let suffix = 2;
  while (existingSlugs.includes(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}
