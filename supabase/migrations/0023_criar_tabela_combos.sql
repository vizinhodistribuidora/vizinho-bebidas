create table if not exists public.combos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  combo_price numeric(10,2) not null check (combo_price >= 0),
  original_price numeric(10,2),
  show_in_hero boolean not null default true,
  show_in_perfect_combos boolean not null default true,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);