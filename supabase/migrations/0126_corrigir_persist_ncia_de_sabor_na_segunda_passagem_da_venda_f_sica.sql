DO $patch$
DECLARE
  d text;
  old text;
  new text;
BEGIN
  d := pg_get_functiondef('public.register_physical_sale(jsonb,numeric,text,text,uuid)'::regprocedure);
  old := '    v_price := CASE WHEN v_product.promo_price IS NOT NULL AND v_product.promo_price > 0 AND v_product.promo_price < v_product.price THEN v_product.promo_price ELSE v_product.price END;' || chr(10) || '    v_flavor := nullif(trim(v_item->>''flavor''),'''');';
  new := '    v_price := CASE WHEN v_product.promo_price IS NOT NULL AND v_product.promo_price > 0 AND v_product.promo_price < v_product.price THEN v_product.promo_price ELSE v_product.price END;' || chr(10) || '    v_flavor := CASE WHEN v_product.flavor_mode = ''multiple'' THEN nullif(trim(v_item->>''flavor''),'''') ELSE NULL END;';
  IF position(old IN d) = 0 THEN RAISE EXCEPTION 'Could not locate physical sale flavor assignment'; END IF;
  d := replace(d, old, new);
  EXECUTE d;
END
$patch$;
