create policy "combos_public_read" on public.combos
  for select to anon using (is_active = true);

create policy "combos_authenticated_read" on public.combos
  for select to authenticated using (
    is_active = true
    or auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid)
  );

create policy "combos_admin_write" on public.combos
  for all to authenticated
  using (auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid))
  with check (auth.uid() in ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid));