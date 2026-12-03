DO $$
DECLARE r record;
BEGIN
  CREATE TEMP TABLE product_merge_map (duplicate_id uuid PRIMARY KEY, canonical_id uuid NOT NULL) ON COMMIT DROP;
  INSERT INTO product_merge_map(duplicate_id,canonical_id)
  SELECT duplicate.id,canonical.id
  FROM (VALUES
    ('gin','Tanqueray London Dry','Tanqueray Dry'),
    ('whisky','Jack Daniel''s Old No. 7','Jack Daniel''s N7'),
    ('whisky','Jack Daniel''s Tennessee Honey','Jack Daniel''s Honey'),
    ('whisky','Johnnie Walker Red Label','Red Label'),
    ('whisky','White Horse (Cavalo Branco)','Cavalo Branco'),
    ('refrigerante','Coca-Cola 600 ml','Coca 600Ml'),
    ('refrigerante','Coca-Cola Lata','Coca Lata'),
    ('refrigerante','Coca-Cola 2 Litros (Descartável)','Coca Descartável 2L'),
    ('refrigerante','Guaraná Antarctica Lata','Guaraná Lata'),
    ('vinho','Vinho Pérgola Tinto Suave','Vinho Pergola 1L'),
    ('licor','Amarula Cream','Amarula'),
    ('licor','Ballena Licor de Morango com Tequila','Balena'),
    ('vodka','Absolut Original','Absolut'),
    ('vodka','Smirnoff Red','Smirnoff'),
    ('cigarro','Dunhil Free','Dunhill Free'),
    ('energetico','Monster Energy','Monster'),
    ('energetico','Red Bull Energy Drink','Red Bull')
  ) AS aliases(slug,duplicate_name,canonical_name)
  JOIN public.categories c ON c.slug=aliases.slug
  JOIN public.products duplicate ON duplicate.category_id=c.id AND lower(duplicate.name)=lower(aliases.duplicate_name) AND duplicate.is_active
  JOIN public.products canonical ON canonical.category_id=c.id AND lower(canonical.name)=lower(aliases.canonical_name) AND canonical.is_active AND canonical.price=duplicate.price;

  FOR r IN SELECT * FROM product_merge_map LOOP
    UPDATE public.products keeper
    SET image_url=coalesce(keeper.image_url,duplicate.image_url),
        stock_general=keeper.stock_general+duplicate.stock_general,
        stock_cold=keeper.stock_cold+duplicate.stock_cold,
        stock_ambient=keeper.stock_ambient+duplicate.stock_ambient,
        cost_price_jf=CASE WHEN keeper.cost_price_jf=0 THEN duplicate.cost_price_jf ELSE keeper.cost_price_jf END,
        cost_price_rj=CASE WHEN keeper.cost_price_rj=0 THEN duplicate.cost_price_rj ELSE keeper.cost_price_rj END,
        updated_at=now()
    FROM public.products duplicate WHERE keeper.id=r.canonical_id AND duplicate.id=r.duplicate_id;

    DELETE FROM public.customer_favorites old
    WHERE old.product_id=r.duplicate_id AND EXISTS (SELECT 1 FROM public.customer_favorites keep WHERE keep.user_id=old.user_id AND keep.product_id=r.canonical_id);
    UPDATE public.customer_favorites SET product_id=r.canonical_id WHERE product_id=r.duplicate_id;

    UPDATE public.combo_items keep SET quantity=keep.quantity+old_totals.quantity
    FROM (SELECT combo_id,temperature,sum(quantity)::integer AS quantity FROM public.combo_items WHERE product_id=r.duplicate_id GROUP BY combo_id,temperature) old_totals
    WHERE keep.product_id=r.canonical_id AND keep.combo_id=old_totals.combo_id AND keep.temperature=old_totals.temperature;
    DELETE FROM public.combo_items old
    WHERE old.product_id=r.duplicate_id AND EXISTS (SELECT 1 FROM public.combo_items keep WHERE keep.product_id=r.canonical_id AND keep.combo_id=old.combo_id AND keep.temperature=old.temperature);
    UPDATE public.combo_items SET product_id=r.canonical_id WHERE product_id=r.duplicate_id;
    UPDATE public.order_items SET product_id=r.canonical_id WHERE product_id=r.duplicate_id;
    UPDATE public.produtos SET product_id=r.canonical_id WHERE product_id=r.duplicate_id;
    UPDATE public.products SET is_active=false,updated_at=now() WHERE id=r.duplicate_id;
  END LOOP;
END;
$$