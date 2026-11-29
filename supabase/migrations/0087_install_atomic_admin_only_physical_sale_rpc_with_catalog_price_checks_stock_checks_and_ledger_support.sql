CREATE OR REPLACE FUNCTION public.register_physical_sale(
  p_items jsonb,
  p_discount numeric DEFAULT 0,
  p_payment_method text DEFAULT 'pix',
  p_note text DEFAULT NULL,
  p_account_id uuid DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_need record;
  v_total numeric(10,2) := 0;
  v_discount numeric(10,2) := coalesce(p_discount, 0);
  v_code text := 'BZ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_product_id uuid;
  v_quantity integer;
  v_temperature text;
  v_price numeric(10,2);
BEGIN
  IF v_uid IS NULL OR v_uid NOT IN ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid) THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 OR v_discount < 0 OR p_payment_method NOT IN ('pix','credit_card','debit_card','cash','fiado') OR (p_payment_method = 'fiado' AND p_account_id IS NULL) OR (p_payment_method <> 'fiado' AND p_account_id IS NOT NULL) THEN RAISE EXCEPTION 'invalid_sale'; END IF;
  IF p_payment_method = 'fiado' AND NOT EXISTS (SELECT 1 FROM public.credit_accounts WHERE id = p_account_id AND is_active) THEN RAISE EXCEPTION 'credit_account_unavailable'; END IF;
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_temperature := coalesce(v_item->>'temperature','none');
    IF v_quantity NOT BETWEEN 1 AND 100 OR v_temperature NOT IN ('cold','ambient','none') THEN RAISE EXCEPTION 'invalid_item'; END IF;
    SELECT * INTO v_product FROM public.products WHERE id = v_product_id AND is_active;
    IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable'; END IF;
    IF (v_product.temperature_mode = 'always_cold' AND v_temperature <> 'cold') OR (v_product.temperature_mode = 'dual' AND v_temperature NOT IN ('cold','ambient')) OR (v_product.temperature_mode = 'none' AND v_temperature <> 'none') THEN RAISE EXCEPTION 'invalid_temperature'; END IF;
    v_price := CASE WHEN v_product.promo_price IS NOT NULL AND v_product.promo_price > 0 AND v_product.promo_price < v_product.price THEN v_product.promo_price ELSE v_product.price END;
    IF (v_item->>'unit_price')::numeric IS DISTINCT FROM v_price THEN RAISE EXCEPTION 'price_changed'; END IF;
    v_total := v_total + v_price * v_quantity;
  END LOOP;
  IF v_discount > v_total THEN RAISE EXCEPTION 'invalid_discount'; END IF;
  PERFORM id FROM public.products WHERE id IN (SELECT (value->>'product_id')::uuid FROM jsonb_array_elements(p_items)) ORDER BY id FOR UPDATE;
  FOR v_need IN SELECT (value->>'product_id')::uuid AS product_id, value->>'temperature' AS temperature, sum((value->>'quantity')::integer) AS quantity FROM jsonb_array_elements(p_items) GROUP BY 1,2 LOOP
    SELECT * INTO v_product FROM public.products WHERE id = v_need.product_id;
    IF v_need.quantity > (CASE WHEN v_need.temperature = 'cold' THEN v_product.stock_cold WHEN v_need.temperature = 'ambient' THEN v_product.stock_ambient ELSE v_product.stock_general END) THEN RAISE EXCEPTION 'insufficient_stock: %', v_product.name; END IF;
  END LOOP;
  v_total := v_total - v_discount;
  INSERT INTO public.orders(user_id,status,total,channel,delivery_fee,payment_method,note,order_code,customer_name,customer_whatsapp,customer_address,delivery_method,stock_deducted)
  VALUES(v_uid,'completed',v_total,'physical_store',0,p_payment_method,nullif(trim(coalesce(p_note,'')),''),v_code,'Cliente Balcão','','Retirada na Loja','pickup',true) RETURNING id INTO v_order_id;
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_temperature := coalesce(v_item->>'temperature','none');
    SELECT * INTO v_product FROM public.products WHERE id = v_product_id;
    v_price := CASE WHEN v_product.promo_price IS NOT NULL AND v_product.promo_price > 0 AND v_product.promo_price < v_product.price THEN v_product.promo_price ELSE v_product.price END;
    INSERT INTO public.order_items(order_id,product_id,product_name,quantity,unit_price,temperature,is_returnable,has_bottle)
    VALUES(v_order_id,v_product_id,v_product.name,v_quantity,v_price,v_temperature,v_product.is_returnable,true);
    IF v_temperature = 'cold' THEN UPDATE public.products SET stock_cold = stock_cold - v_quantity WHERE id = v_product_id;
    ELSIF v_temperature = 'ambient' THEN UPDATE public.products SET stock_ambient = stock_ambient - v_quantity WHERE id = v_product_id;
    ELSE UPDATE public.products SET stock_general = stock_general - v_quantity WHERE id = v_product_id;
    END IF;
  END LOOP;
  IF p_payment_method = 'fiado' THEN INSERT INTO public.credit_transactions(account_id,order_id,type,amount,description) VALUES(p_account_id,v_order_id,'debt',v_total,'Venda física fiada'); END IF;
  RETURN v_order_id;
END;
$function$;