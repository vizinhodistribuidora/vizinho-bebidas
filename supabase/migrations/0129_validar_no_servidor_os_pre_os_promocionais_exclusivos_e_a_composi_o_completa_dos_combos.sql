DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_app_order(uuid,jsonb,jsonb,text,text,numeric,text,jsonb)'::regprocedure);
  v_old text;
  v_new text;
BEGIN
  v_old := 'v_flavor text; v_name text;';
  v_new := 'v_flavor text; v_name text; v_combo_group uuid; v_combo_role text;';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar declaração para validação do combo'; END IF;
  v_definition := replace(v_definition, v_old, v_new);

  v_old := 'v_bottle:=coalesce((x->>''has_bottle'')::boolean,true); v_flavor:=nullif(trim(x->>''flavor''),'''');';
  v_new := 'v_bottle:=coalesce((x->>''has_bottle'')::boolean,true); v_flavor:=nullif(trim(x->>''flavor''),''''); v_combo_group:=nullif(x->>''combo_group'','''')::uuid; v_combo_role:=nullif(x->>''combo_role'',''''); IF (v_combo_group IS NULL)<>(v_combo_role IS NULL) THEN RAISE EXCEPTION ''Identificação do combo inválida''; END IF;';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar leitura dos itens'; END IF;
  v_definition := replace(v_definition, v_old, v_new);

  v_old := 'v_price:=CASE WHEN p.promo_price>0 AND p.promo_price<p.price THEN p.promo_price ELSE p.price END; v_returnable:=p.is_returnable;';
  v_new := 'IF v_combo_group IS NULL THEN v_price:=CASE WHEN p.promo_price>0 AND p.promo_price<p.price THEN p.promo_price ELSE p.price END; ELSE IF v_combo_role=''base'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug IN (''whisky'',''vodka'',''gin'',''licor'')) THEN v_price:=p.price; ELSIF v_combo_role=''energy-can'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''energetico'') AND (p.name ILIKE ''%red bull%'' OR p.name ILIKE ''%monster%'') AND p.flavor_mode=''multiple'' THEN v_price:=9; ELSIF v_combo_role=''energy-2l'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''energetico'') AND lower(trim(coalesce(p.volume_label,'''')))=''2l'' THEN v_price:=13; ELSIF v_combo_role=''flavored-ice'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''gelo-e-carvao'') AND p.name ILIKE ''%gelo saborizado%'' AND p.flavor_mode=''multiple'' THEN v_price:=3; ELSIF v_combo_role=''ice-sack'' AND EXISTS(SELECT 1 FROM public.categories WHERE id=p.category_id AND slug=''gelo-e-carvao'') AND lower(coalesce(p.volume_label,'''')) LIKE ''%5kg%'' THEN v_price:=p.price; ELSE RAISE EXCEPTION ''Produto não permitido nesta opção do combo''; END IF; END IF; v_returnable:=p.is_returnable;';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar validação de preço'; END IF;
  v_definition := replace(v_definition, v_old, v_new);

  v_old := 'PERFORM id FROM public.products WHERE id IN (SELECT (value->>''id'')::uuid FROM jsonb_array_elements(v_requirements)) ORDER BY id FOR UPDATE;';
  v_new := 'FOR r IN SELECT (value->>''combo_group'')::uuid AS group_id FROM jsonb_array_elements(p_items) WHERE nullif(value->>''combo_group'','''') IS NOT NULL GROUP BY 1 LOOP IF (SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''base'')<>1 OR NOT (((SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''energy-can'')=5 AND (SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''energy-2l'')=0) OR ((SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''energy-can'')=0 AND (SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''energy-2l'')=1)) OR NOT (((SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''flavored-ice'')=5 AND (SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''ice-sack'')=0) OR ((SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''flavored-ice'')=0 AND (SELECT coalesce(sum((value->>''quantity'')::int),0) FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''ice-sack'')=1)) THEN RAISE EXCEPTION ''Combo incompleto ou opção inválida''; END IF; END LOOP; PERFORM id FROM public.products WHERE id IN (SELECT (value->>''id'')::uuid FROM jsonb_array_elements(v_requirements)) ORDER BY id FOR UPDATE;';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar início da validação de estoque'; END IF;
  v_definition := replace(v_definition, v_old, v_new);

  EXECUTE v_definition;
END;
$migration$;