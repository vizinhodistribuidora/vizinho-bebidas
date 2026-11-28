alter table public.categories add column if not exists sort_order integer;
alter table public.categories add column if not exists is_active boolean default true;
update public.categories set sort_order = 0, is_active = true;
alter table public.categories alter column sort_order set default 0;
alter table public.categories alter column is_active set default true;