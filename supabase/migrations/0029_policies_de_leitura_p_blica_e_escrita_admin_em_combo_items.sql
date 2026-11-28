create policy "combo_items_public_read" on public.combo_items
  for select to anon
  using (exists (
    select 1 from public.combos c where c.id = combo_id and c.is_active = true
  ));

create policy "combo_items_authenticated_read" on public.combo_items
  for select to authenticated
  using (exists (
    select 1 from public.combos c where c.id = combo_id
    and (c.is_active = true or auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid))
  ));

create policy "combo_items_admin_write" on public.combo_items
  for all to authenticated
  using (auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid))
  with check (auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid));