alter table public.products add column if not exists volume_label text;
alter table public.products add column if not exists stock_ambient integer not null default 0;
alter table public.products add column if not exists bottle_deposit_price numeric(10,2);
alter table public.products add constraint products_stock_ambient_check check (stock_ambient >= 0);
alter table public.products add constraint products_bottle_deposit_price_check check (bottle_deposit_price is null or bottle_deposit_price >= 0);