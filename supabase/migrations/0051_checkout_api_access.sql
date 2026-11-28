REVOKE INSERT ON TABLE public.orders FROM anon, authenticated;
REVOKE INSERT ON TABLE public.order_items FROM anon, authenticated;

GRANT INSERT (id, status, total, channel, delivery_fee, payment_method, note, order_code, customer_name, customer_whatsapp, customer_address, delivery_method, cash_change_for)
  ON TABLE public.orders TO anon, authenticated;

GRANT INSERT (id, order_id, product_id, product_name, quantity, unit_price, temperature, is_returnable, has_bottle)
  ON TABLE public.order_items TO anon, authenticated;

CREATE POLICY orders_checkout_insert ON public.orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (channel = 'app' AND status = 'pending' AND user_id IS NULL AND stock_deducted = false AND total >= 0 AND delivery_fee >= 0);

CREATE POLICY order_items_checkout_insert ON public.order_items
  FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND o.channel = 'app' AND o.status = 'pending' AND o.stock_deducted = false
  ));
