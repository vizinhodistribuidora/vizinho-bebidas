alter table public.orders
  add column if not exists channel text not null default 'app' check (channel in ('app', 'physical_store')),
  add column if not exists delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0),
  add column if not exists payment_method text,
  add column if not exists note text;