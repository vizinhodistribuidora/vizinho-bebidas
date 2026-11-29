CREATE OR REPLACE FUNCTION public.submit_app_order(p_request_id uuid, p_customer jsonb, p_address jsonb, p_delivery_method text, p_payment_method text, p_cash_change_for numeric, p_note text, p_items jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s public.store_settings%ROWTYPE; p public.products%ROWTYPE; c public.combos%ROWTYPE; x jsonb; r record; v_code text; v_subtotal numeric := 0; v_price numeric; v_fee numeric := 0; v_distance double precision; v_lat double precision; v_lng double precision; v_address text; v_clean_items jsonb := '[]'; v_requirements jsonb := '[]'; v_qty integer; v_temp text; v_bottle boolean; v_returnable boolean; v_name text; v_now timestamp := timezone('America/Sao_Paulo', now()); v_day jsonb; v_prev jsonb; v_open boolean := false;
BEGIN
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Identificador do pedido ausente'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
 SELECT order_code INTO v_code FROM public.orders WHERE checkout_request_id=p_request_id;
 IF FOUND THEN RETURN jsonb_build_object('code',v_code); END IF;
 SELECT * INTO s FROM public.store_settings WHERE id='default';
 IF NOT FOUND THEN RAISE EXCEPTION 'Configurações da loja indisponíveis'; END IF;
 IF p_delivery_method IS NULL OR p_delivery_method NOT IN ('delivery','pickup') OR p_payment_method IS NULL OR p_payment_method NOT IN ('pix','card','cash') OR NOT coalesce((s.payment_methods->p_payment_method->>'enabled')::boolean,false) THEN RAISE EXCEPTION 'Recebimento ou pagamento indisponível'; END IF;
 IF p_delivery_method='pickup' AND NOT s.allow_pickup THEN RAISE EXCEPTION 'Retirada indisponível'; END IF;
 IF s.hours_mode='force_open' THEN v_open:=true; ELSIF s.hours_mode='auto' THEN
 SELECT value INTO v_day FROM jsonb_array_elements(s.operating_hours) WHERE (value->>'day')::int=extract(dow from v_now)::int;
 SELECT value INTO v_prev FROM jsonb_array_elements(s.operating_hours) WHERE (value->>'day')::int=(extract(dow from v_now)::int+6)%7;
 IF coalesce((v_day->>'is_open')::boolean,false) THEN
 v_open := CASE WHEN (v_day->>'close_time')::time > (v_day->>'open_time')::time THEN v_now::time >= (v_day->>'open_time')::time AND v_now::time < (v_day->>'close_time')::time ELSE v_now::time >= (v_day->>'open_time')::time END;
 END IF;
 IF coalesce((v_prev->>'is_open')::boolean,false) AND (v_prev->>'close_time')::time <= (v_prev->>'open_time')::time AND v_now::time < (v_prev->>'close_time')::time THEN v_open:=true; END IF;
 END IF;
 IF NOT v_open THEN RAISE EXCEPTION 'Loja fechada no momento'; END IF;
 IF p_items IS NULL OR jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Sacola inválida'; END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(p_items) LOOP
 v_qty:=(x->>'quantity')::int; v_temp:=x->>'temperature'; v_bottle:=coalesce((x->>'has_bottle')::boolean,true);
 IF v_qty IS NULL OR v_qty NOT BETWEEN 1 AND 100 OR v_temp IS NULL OR v_temp NOT IN ('cold','ambient','none') THEN RAISE EXCEPTION 'Quantidade ou temperatura inválida'; END IF;
 SELECT * INTO p FROM public.products WHERE id=(x->>'product_id')::uuid AND is_active;
 IF FOUND THEN
 IF (p.temperature_mode='always_cold' AND v_temp<>'cold') OR (p.temperature_mode='dual' AND v_temp NOT IN ('cold','ambient')) OR (p.temperature_mode='none' AND v_temp<>'none') THEN RAISE EXCEPTION 'Temperatura inválida para %',p.name; END IF;
 v_price:=CASE WHEN p.promo_price>0 AND p.promo_price<p.price THEN p.promo_price ELSE p.price END;
 v_returnable:=p.is_returnable; v_name:=p.name;
 IF NOT v_returnable THEN v_bottle:=true; END IF;
 IF v_returnable AND NOT v_bottle THEN v_price:=v_price+coalesce(p.bottle_deposit_price,0); END IF;
 v_requirements:=v_requirements||jsonb_build_array(jsonb_build_object('id',p.id,'temperature',v_temp,'quantity',v_qty));
 ELSE
 SELECT * INTO c FROM public.combos WHERE id=(x->>'product_id')::uuid AND is_active;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.combo_items WHERE combo_id=c.id) THEN RAISE EXCEPTION 'Produto ou combo indisponível'; END IF;
 v_price:=c.combo_price; v_returnable:=false; v_bottle:=true; v_name:=c.name; v_temp:='none';
 FOR r IN SELECT ci.*,pr.is_active,pr.temperature_mode FROM public.combo_items ci JOIN public.products pr ON pr.id=ci.product_id WHERE ci.combo_id=c.id LOOP
 IF NOT r.is_active OR (r.temperature_mode='always_cold' AND r.temperature<>'cold') OR (r.temperature_mode='none' AND r.temperature<>'none') OR (r.temperature_mode='dual' AND r.temperature='none') THEN RAISE EXCEPTION 'Item de combo indisponível'; END IF;
 v_requirements:=v_requirements||jsonb_build_array(jsonb_build_object('id',r.product_id,'temperature',r.temperature,'quantity',r.quantity*v_qty));
 END LOOP;
 END IF;
 IF (x->>'unit_price')::numeric IS DISTINCT FROM v_price THEN RAISE EXCEPTION 'Preço alterado. Remova o item e adicione novamente.'; END IF;
 v_subtotal:=v_subtotal+v_price*v_qty;
 v_clean_items:=v_clean_items||jsonb_build_array(jsonb_build_object('product_id',x->>'product_id','product_name',v_name,'quantity',v_qty,'unit_price',v_price,'temperature',v_temp,'is_returnable',v_returnable,'has_bottle',v_bottle));
 END LOOP;
 PERFORM id FROM public.products WHERE id IN (SELECT (value->>'id')::uuid FROM jsonb_array_elements(v_requirements)) ORDER BY id FOR UPDATE;
 FOR r IN SELECT (value->>'id')::uuid AS id,value->>'temperature' AS temperature,sum((value->>'quantity')::int) AS quantity FROM jsonb_array_elements(v_requirements) GROUP BY 1,2 LOOP
 SELECT * INTO p FROM public.products WHERE id=r.id;
 IF r.quantity>(CASE WHEN r.temperature='cold' THEN p.stock_cold ELSE p.stock_ambient END) THEN RAISE EXCEPTION 'Estoque alterado para %. Revise a sacola.',p.name; END IF;
 END LOOP;
 IF p_delivery_method='delivery' THEN
 IF length(trim(coalesce(p_address->>'street','')))<2 OR length(trim(coalesce(p_address->>'number','')))<1 OR length(trim(coalesce(p_address->>'neighborhood','')))<2 OR length(trim(coalesce(p_address->>'city','')))<2 OR length(coalesce(p_address->>'state',''))<>2 THEN RAISE EXCEPTION 'Preencha o endereço completo'; END IF;
 IF cardinality(s.allowed_neighborhoods)>0 AND NOT EXISTS(SELECT 1 FROM unnest(s.allowed_neighborhoods) AS n WHERE lower(trim(n))=lower(trim(p_address->>'neighborhood'))) THEN RAISE EXCEPTION 'Bairro fora da área de entrega'; END IF;
 v_lat:=(p_address->>'lat')::double precision; v_lng:=(p_address->>'lng')::double precision;
 IF v_lat IS NOT NULL AND v_lng IS NOT NULL AND s.store_lat IS NOT NULL AND s.store_lng IS NOT NULL THEN
 IF v_lat NOT BETWEEN -90 AND 90 OR v_lng NOT BETWEEN -180 AND 180 THEN RAISE EXCEPTION 'Localização inválida'; END IF;
 v_distance:=6371*2*asin(sqrt(least(1.0,power(sin(radians(v_lat-s.store_lat)/2),2)+cos(radians(s.store_lat))*cos(radians(v_lat))*power(sin(radians(v_lng-s.store_lng)/2),2))));
 IF v_distance>s.max_delivery_radius_km THEN RAISE EXCEPTION 'Endereço fora da área de entrega'; END IF;
 SELECT (value->>'fee')::numeric INTO v_fee FROM jsonb_array_elements(s.delivery_tiers) WHERE v_distance>=(value->>'min_km')::numeric AND v_distance<=(value->>'max_km')::numeric ORDER BY (value->>'min_km')::numeric DESC LIMIT 1;
 IF v_fee IS NULL THEN RAISE EXCEPTION 'Não há faixa de frete para este endereço'; END IF;
 ELSE
 SELECT max((value->>'fee')::numeric) INTO v_fee FROM jsonb_array_elements(s.delivery_tiers);
 IF v_fee IS NULL THEN RAISE EXCEPTION 'Taxa de entrega não configurada'; END IF;
 END IF;
 IF s.free_shipping_min_order>0 AND v_subtotal>=s.free_shipping_min_order THEN v_fee:=0; END IF;
 v_address:=trim(p_address->>'street')||', '||trim(p_address->>'number')||CASE WHEN coalesce(p_address->>'complement','')<>'' THEN ', '||(p_address->>'complement') ELSE '' END||' — '||(p_address->>'neighborhood')||', '||(p_address->>'city')||'/'||upper(p_address->>'state')||CASE WHEN coalesce(p_address->>'cep','')<>'' THEN ', CEP '||(p_address->>'cep') ELSE '' END;
 ELSE v_address:='Retirada na Loja'; END IF;
 IF p_cash_change_for IS NOT NULL AND (p_payment_method<>'cash' OR NOT coalesce((s.payment_methods->'cash'->>'allow_change')::boolean,false) OR p_cash_change_for<v_subtotal+v_fee) THEN RAISE EXCEPTION 'Valor de troco inválido'; END IF;
 IF length(coalesce(p_note,''))>500 THEN RAISE EXCEPTION 'Observação muito longa'; END IF;
 SELECT public.submit_checkout_order(p_customer->>'name',p_customer->>'whatsapp',v_address,p_delivery_method,p_payment_method,v_fee,p_cash_change_for,p_note,v_clean_items) INTO v_code;
 UPDATE public.orders SET checkout_request_id=p_request_id WHERE order_code=v_code;
 RETURN jsonb_build_object('code',v_code,'total',v_subtotal+v_fee,'delivery_fee',v_fee);
END; $$;