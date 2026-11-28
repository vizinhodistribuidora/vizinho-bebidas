-- 0. Garante coluna opcional de preço de custo (para uso futuro) e flexibiliza campos opcionais
alter table public.products add column if not exists cost_price numeric(10,2);