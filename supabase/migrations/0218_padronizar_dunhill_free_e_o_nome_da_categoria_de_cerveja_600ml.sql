DO $$
BEGIN
  UPDATE public.products SET name='Dunhill Free',updated_at=now() WHERE id='4a5af4b7-4e50-44c3-b2bc-d10d121af602' AND name='Dunhil Free';
  UPDATE public.produtos SET nome='Dunhill Free',updated_at=now() WHERE catalog_key='cigarro-dunhil-free' AND nome IS DISTINCT FROM 'Dunhill Free';
  UPDATE public.categories SET name='Cerveja 600ml' WHERE slug='cerveja-600cml' AND name IS DISTINCT FROM 'Cerveja 600ml';
END;
$$