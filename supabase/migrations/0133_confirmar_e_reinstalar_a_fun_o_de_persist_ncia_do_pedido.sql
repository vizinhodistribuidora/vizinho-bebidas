DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_checkout_order(text,text,text,text,text,numeric,numeric,text,jsonb)'::regprocedure);
  v_old text := 'FOR x IN SELECT value FROM jsonb_array_elements(p_items) LOOP pid:=(x->>''product_id'')::uuid; flavor:=nullif(trim(x->>''flavor''),''''); SELECT name INTO pname FROM public.products WHERE id=pid AND is_active;';
  v_new text := 'FOR x IN SELECT value FROM jsonb_array_elements(p_items) LOOP pid:=(x->>''product_id'')::uuid; flavor:=nullif(trim(x->>''flavor''),''''); SELECT name INTO pname FROM public.products WHERE id=pid AND is_active;';
BEGIN
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar persistência dos itens'; END IF;
  v_old := 'INSERT INTO public.order_items(order_id,product_id,product_name,quantity,unit_price,temperature,is_returnable,has_bottle,flavor) VALUES(v_id,pid,pname,(x->>''quantity'')::int,(x->>''unit_price'')::numeric,coalesce(x->>''temperature'',''none''),coalesce((x->>''is_returnable'')::boolean,false),coalesce((x->>''has_bottle'')::boolean,true),flavor);';
  v_new := 'INSERT INTO public.order_items(order_id,product_id,product_name,quantity,unit_price,temperature,is_returnable,has_bottle,flavor) VALUES(v_id,pid,pname,(x->>''quantity'')::int,(x->>''unit_price'')::numeric,coalesce(x->>''temperature'',''none''),coalesce((x->>''is_returnable'')::boolean,false),coalesce((x->>''has_bottle'')::boolean,true),flavor);';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar inserção de item do pedido'; END IF;
  v_old := 'IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; flavor:=NULL; END IF;';
  v_new := 'IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; flavor:=NULL; END IF;';
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar montagem da linha de pedido'; END IF;
  v_definition := replace(v_definition, v_old, v_new);
  EXECUTE v_definition;
END;
$migration$;