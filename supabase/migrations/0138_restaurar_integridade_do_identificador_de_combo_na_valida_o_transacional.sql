DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_app_order(uuid,jsonb,jsonb,text,text,numeric,text,jsonb)'::regprocedure);
  v_old text := 'FOR r IN SELECT (value->>''combo_group'')::uuid AS group_id FROM jsonb_array_elements(p_items) WHERE nullif(value->>''combo_group'','''') IS NOT NULL GROUP BY 1 LOOP';
  v_new text := 'IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_items) WHERE (nullif(value->>''combo_group'','''') IS NULL)<>(nullif(value->>''combo_role'','''') IS NULL)) THEN RAISE EXCEPTION ''Identificação do combo inválida''; END IF; FOR r IN SELECT (value->>''combo_group'')::uuid AS group_id FROM jsonb_array_elements(p_items) WHERE nullif(value->>''combo_group'','''') IS NOT NULL GROUP BY 1 LOOP';
BEGIN
  IF position(v_new IN v_definition) = 0 THEN
    IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar validação de grupo'; END IF;
    v_definition := replace(v_definition, v_old, v_new);
    EXECUTE v_definition;
  END IF;
END;
$migration$;