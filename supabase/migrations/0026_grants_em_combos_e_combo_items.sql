grant select, insert, update, delete on public.combos to service_role;
grant select, insert, update, delete on public.combos to authenticated;
grant select on public.combos to anon;
grant select, insert, update, delete on public.combo_items to service_role;
grant select, insert, update, delete on public.combo_items to authenticated;
grant select on public.combo_items to anon;