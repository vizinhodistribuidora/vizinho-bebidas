ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_method text NOT NULL DEFAULT 'delivery'
    CHECK (delivery_method IN ('delivery', 'pickup')),
  ADD COLUMN IF NOT EXISTS cash_change_for numeric(10,2)
    CHECK (cash_change_for IS NULL OR cash_change_for >= 0);

CREATE OR REPLACE FUNCTION public.submit_checkout_order(
  p_customer_name text,
  p_customer_whatsapp text,
  p_customer_address text,
  p_delivery_method text,
  p_payment_method text,
  p_delivery_fee numeric,
  p_cash_change_for numeric,
  p_note text,
  p_items jsonb
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order_id uuid;
  v_order_code text := 'VZ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_item jsonb;
  v_product_id uuid;
  v_product_name text;
  v_catalog_price numeric(10,2);
  v_is_returnable boolean;
  v_bottle_deposit numeric(10,2);
  v_quantity integer;
  v_unit_price numeric(10,2);
  v_subtotal numeric(10,2) := 0;
BEGIN
  IF length(trim(coalesce(p_customer_name, ''))) NOT BETWEEN 2 AND 120
    OR length(regexp_replace(coalesce(p_customer_whatsapp, ''), '[^0-9]', '', 'g')) NOT BETWEEN 10 AND 13
    OR p_delivery_method NOT IN ('delivery', 'pickup')
    OR p_payment_method NOT IN ('pix', 'card', 'cash')
    OR p_delivery_fee < 0
    OR (p_delivery_method = 'delivery' AND length(trim(coalesce(p_customer_address, ''))) < 5)
    OR (p_cash_change_for IS NOT NULL AND (p_cash_change_for < 0 OR p_payment_method <> 'cash'))
    OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Dados do pedido inválidos';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::numeric(10,2);

    IF v_quantity NOT BETWEEN 1 AND 100 OR v_unit_price < 0 THEN
      RAISE EXCEPTION 'Quantidade ou preço inválido';
    END IF;

    SELECT p.name, coalesce(p.promo_price, p.price), p.is_returnable, coalesce(p.bottle_deposit_price, 0)
      INTO v_product_name, v_catalog_price, v_is_returnable, v_bottle_deposit
      FROM public.products p
      WHERE p.id = v_product_id AND p.is_active;

    IF FOUND THEN
      IF coalesce((v_item->>'is_returnable')::boolean, false) <> v_is_returnable
        OR v_unit_price <> v_catalog_price + CASE
          WHEN v_is_returnable AND NOT coalesce((v_item->>'has_bottle')::boolean, true) THEN v_bottle_deposit
          ELSE 0
        END THEN
        RAISE EXCEPTION 'Preço do produto alterado, atualize o carrinho';
      END IF;
    ELSE
      SELECT c.name, c.combo_price
        INTO v_product_name, v_catalog_price
        FROM public.combos c
        WHERE c.id = v_product_id AND c.is_active;
      IF NOT FOUND OR v_unit_price <> v_catalog_price THEN
        RAISE EXCEPTION 'Produto indisponível ou preço alterado';
      END IF;
    END IF;

    v_subtotal := v_subtotal + (v_quantity * v_unit_price);
  END LOOP;

  IF p_cash_change_for IS NOT NULL AND p_cash_change_for < v_subtotal + p_delivery_fee THEN
    RAISE EXCEPTION 'O valor para troco deve cobrir o total do pedido';
  END IF;

  INSERT INTO public.orders (
    user_id, status, total, channel, delivery_fee, payment_method, note,
    order_code, customer_name, customer_whatsapp, customer_address,
    delivery_method, cash_change_for, stock_deducted
  ) VALUES (
    NULL, 'pending', v_subtotal + p_delivery_fee, 'app', p_delivery_fee, p_payment_method,
    nullif(trim(coalesce(p_note, '')), ''), v_order_code, trim(p_customer_name),
    regexp_replace(p_customer_whatsapp, '[^0-9]', '', 'g'),
    CASE WHEN p_delivery_method = 'pickup' THEN 'Retirada na Loja' ELSE trim(p_customer_address) END,
    p_delivery_method, CASE WHEN p_payment_method = 'cash' THEN p_cash_change_for END, false
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    SELECT p.name INTO v_product_name FROM public.products p WHERE p.id = v_product_id AND p.is_active;
    IF NOT FOUND THEN
      SELECT c.name INTO v_product_name FROM public.combos c WHERE c.id = v_product_id AND c.is_active;
      v_product_id := NULL;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, quantity, unit_price,
      temperature, is_returnable, has_bottle
    ) VALUES (
      v_order_id, v_product_id, v_product_name, (v_item->>'quantity')::integer,
      (v_item->>'unit_price')::numeric(10,2), coalesce(v_item->>'temperature', 'none'),
      coalesce((v_item->>'is_returnable')::boolean, false),
      coalesce((v_item->>'has_bottle')::boolean, true)
    );
  END LOOP;

  RETURN v_order_code;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_checkout_order(text, text, text, text, text, numeric, numeric, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_checkout_order(text, text, text, text, text, numeric, numeric, text, jsonb) TO anon, authenticated;
