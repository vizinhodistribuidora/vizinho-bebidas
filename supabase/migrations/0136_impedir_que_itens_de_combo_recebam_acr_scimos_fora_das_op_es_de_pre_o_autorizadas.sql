DO $migration$
DECLARE
  v_definition text := pg_get_functiondef('public.submit_checkout_order(text,text,text,text,text,numeric,numeric,text,jsonb)'::regprocedure);
  v_old text := 'IF (x->>''unit_price'')::numeric<>v_catalog_price AND NOT EXISTS(SELECT 1 FROM public.products WHERE id=pid AND is_returnable AND NOT coalesce((x->>''has_bottle'')::boolean,true) AND (x->>''unit_price'')::numeric=v_catalog_price+coalesce(bottle_deposit_price,0)) THEN RAISE EXCEPTION ''Preço alterado, atualize o carrinho''; END IF;';
  v_new text := 'IF (x->>''unit_price'')::numeric<>v_catalog_price AND NOT (nullif(x->>''combo_group'','''') IS NULL AND EXISTS(SELECT 1 FROM public.products WHERE id=pid AND is_returnable AND NOT coalesce((x->>''has_bottle'')::boolean,true) AND (x->>''unit_price'')::numeric=v_catalog_price+coalesce(bottle_deposit_price,0))) THEN RAISE EXCEPTION ''Preço alterado, atualize o carrinho''; END IF;';
BEGIN
  IF position(v_old IN v_definition) = 0 THEN RAISE EXCEPTION 'Não foi possível localizar a verificação final de preço'; END IF;
  EXECUTE replace(v_definition, v_old, v_new);
END;
$migration$;