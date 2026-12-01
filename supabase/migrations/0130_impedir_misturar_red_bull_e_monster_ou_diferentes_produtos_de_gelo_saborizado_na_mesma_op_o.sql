DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_app_order(uuid,jsonb,jsonb,text,text,numeric,text,jsonb)'::regprocedure);
  v_old text := 'THEN RAISE EXCEPTION ''Combo incompleto ou opção inválida''; END IF; END LOOP; PERFORM id FROM public.products';
  v_new text := 'THEN RAISE EXCEPTION ''Combo incompleto ou opção inválida''; END IF; IF (SELECT count(DISTINCT value->>''product_id'') FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''energy-can'')>1 OR (SELECT count(DISTINCT value->>''product_id'') FROM jsonb_array_elements(p_items) WHERE (value->>''combo_group'')::uuid=r.group_id AND value->>''combo_role''=''flavored-ice'')>1 THEN RAISE EXCEPTION ''Escolha uma única opção para cada etapa do combo''; END IF; END LOOP; PERFORM id FROM public.products';
BEGIN
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar validação final de composição do combo'; END IF;
  EXECUTE replace(v_definition, v_old, v_new);
END;
$migration$;