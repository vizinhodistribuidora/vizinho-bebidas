DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_checkout_order(text,text,text,text,text,numeric,numeric,text,jsonb)'::regprocedure);
  v_old text;
  v_new text;
BEGIN
  v_old := 'v_catalog_price:=CASE WHEN p.promo_price > 0 AND p.promo_price < p.price THEN p.promo_price ELSE p.price END; IF p.flavor_mode=''multiple'' THEN';
  v_new := 'IF nullif(x->>''combo_group'','''') IS NULL THEN v_catalog_price:=CASE WHEN p.promo_price > 0 AND p.promo_price < p.price THEN p.promo_price ELSE p.price END; ELSE IF x->>''combo_role''=''base'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug IN (''whisky'',''vodka'',''gin'',''licor'')) THEN v_catalog_price:=p.price; ELSIF x->>''combo_role''=''energy-can'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''energetico'') AND (p.name ILIKE ''%red bull%'' OR p.name ILIKE ''%monster%'') AND p.flavor_mode=''multiple'' THEN v_catalog_price:=9; ELSIF x->>''combo_role''=''energy-2l'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''energetico'') AND lower(trim(coalesce(p.volume_label,'''')))=''2l'' THEN v_catalog_price:=13; ELSIF x->>''combo_role''=''flavored-ice'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''gelo-e-carvao'') AND p.name ILIKE ''%gelo saborizado%'' AND p.flavor_mode=''multiple'' THEN v_catalog_price:=3; ELSIF x->>''combo_role''=''ice-sack'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''gelo-e-carvao'') AND lower(coalesce(p.volume_label,'''')) LIKE ''%5kg%'' THEN v_catalog_price:=p.price; ELSE RAISE EXCEPTION ''Produto não permitido nesta opção do combo''; END IF; END IF; IF p.flavor_mode=''multiple'' THEN';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar a validação do preço no checkout interno'; END IF;
  v_definition := replace(v_definition, v_old, v_new);
  EXECUTE v_definition;
END;
$migration$;