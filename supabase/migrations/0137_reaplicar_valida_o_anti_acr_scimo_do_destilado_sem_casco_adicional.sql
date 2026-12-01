DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_app_order(uuid,jsonb,jsonb,text,text,numeric,text,jsonb)'::regprocedure);
  v_old text := 'v_returnable:=p.is_returnable; v_name:=p.name; IF NOT v_returnable THEN v_bottle:=true; END IF;';
  v_new text := 'v_returnable:=p.is_returnable; v_name:=p.name; IF v_combo_group IS NOT NULL AND v_combo_role=''base'' AND v_returnable AND NOT v_bottle THEN RAISE EXCEPTION ''O destilado do combo não aceita cobrança de casco nesta opção''; END IF; IF NOT v_returnable THEN v_bottle:=true; END IF;';
BEGIN
  IF position(v_new IN v_definition) = 0 THEN
    IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar a validação de casco'; END IF;
    v_definition := replace(v_definition, v_old, v_new);
    EXECUTE v_definition;
  END IF;
END;
$migration$;