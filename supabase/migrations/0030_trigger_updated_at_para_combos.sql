create trigger combos_set_updated_at
  before update on public.combos
  for each row execute function set_updated_at();