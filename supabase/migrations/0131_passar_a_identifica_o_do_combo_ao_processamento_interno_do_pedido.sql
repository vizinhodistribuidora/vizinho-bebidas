DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_app_order(uuid,jsonb,jsonb,text,text,numeric,text,jsonb)'::regprocedure);
  v_old text;
  v_new text;
BEGIN
  v_old := 'jsonb_build_object(''product_id'',x->>''product_id'',''product_name'',v_name,''quantity'',v_qty,''unit_price'',v_price,''temperature'',v_temp,''is_returnable'',v_returnable,''has_bottle'',v_bottle,''flavor'',v_flavor)';
  v_new := 'jsonb_build_object(''product_id'',x->>''product_id'',''product_name'',v_name,''quantity'',v_qty,''unit_price'',v_price,''temperature'',v_temp,''is_returnable'',v_returnable,''has_bottle'',v_bottle,''flavor'',v_flavor,''combo_group'',v_combo_group,''combo_role'',v_combo_role)';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível transferir identificação do combo ao checkout interno'; END IF;
  v_definition := replace(v_definition, v_old, v_new);
  EXECUTE v_definition;
END;
$migration$;