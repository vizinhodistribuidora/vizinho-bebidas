DO $$
DECLARE
  duplicate_group record;
  v_keep uuid;
  v_remove uuid;
BEGIN
  FOR duplicate_group IN
    SELECT p.category_id, lower(p.name) AS normalized_name, array_agg(p.id ORDER BY p.created_at, p.id) AS product_ids
    FROM public.products p
    JOIN public.categories c ON c.id = p.category_id
    WHERE c.slug = 'cerveja-latao'
      AND lower(p.name) IN ('amstel lata','brahma lata','budweiser lata','heineken lata','imperio malte lata','spaten lata')
    GROUP BY p.category_id, lower(p.name)
    HAVING count(*) > 1
  LOOP
    v_keep := duplicate_group.product_ids[1];
    v_remove := duplicate_group.product_ids[2];

    UPDATE public.products AS keep
    SET price = removed.price,
        cost_price_rj = removed.cost_price_rj,
        cost_price_jf = removed.cost_price_jf,
        card_surcharge = removed.card_surcharge,
        updated_at = now()
    FROM public.products AS removed
    WHERE keep.id = v_keep AND removed.id = v_remove;

    UPDATE public.order_items SET product_id = v_keep WHERE product_id = v_remove;
    UPDATE public.combo_items SET product_id = v_keep WHERE product_id = v_remove;
    INSERT INTO public.customer_favorites (user_id, product_id)
    SELECT user_id, v_keep FROM public.customer_favorites WHERE product_id = v_remove
    ON CONFLICT (user_id, product_id) DO NOTHING;
    DELETE FROM public.customer_favorites WHERE product_id = v_remove;
    UPDATE public.produtos SET product_id = v_keep WHERE product_id = v_remove;
    DELETE FROM public.products WHERE id = v_remove;
  END LOOP;
END;
$$;