DO $$
DECLARE
  v_unmatched integer;
BEGIN
  CREATE TEMP TABLE product_merge_map (
    duplicate_id uuid PRIMARY KEY,
    canonical_id uuid NOT NULL
  ) ON COMMIT DROP;

  WITH normalized AS (
    SELECT p.id, p.name, p.price, c.slug,
      CASE
        WHEN c.slug IN ('cerveja-garrafa','cerveja-600cml','long-neck','cerveja-latao') THEN 'beer'
        WHEN c.slug IN ('sem-alcool','refrigerante') THEN 'soft-drink'
        WHEN c.slug IN ('bomboniere','gelo-e-carvao') THEN 'convenience'
        ELSE c.slug
      END AS family,
      CASE lower(trim(p.name))
        WHEN 'gordon''s london dry' THEN 'gordons'
        WHEN 'tanqueray london dry' THEN 'tanqueray dry'
        WHEN 'jack daniel''s old no. 7' THEN 'jack daniel''s n7'
        WHEN 'jack daniel''s tennessee honey' THEN 'jack daniel''s honey'
        WHEN 'johnnie walker red label' THEN 'red label'
        WHEN 'white horse (cavalo branco)' THEN 'cavalo branco'
        WHEN 'licor 43 original' THEN 'licor 43'
        WHEN 'amarula cream' THEN 'amarula'
        WHEN 'ballena licor de morango com tequila' THEN 'balena'
        WHEN 'absolut original' THEN 'absolut'
        WHEN 'smirnoff red' THEN 'smirnoff'
        WHEN 'coca-cola 2 litros (descartável)' THEN 'coca descartavel 2l'
        WHEN 'coca-cola 600 ml' THEN 'coca 600ml'
        WHEN 'coca-cola lata' THEN 'coca lata'
        WHEN 'guaraná antarctica lata' THEN 'guarana lata'
        WHEN 'vinho pérgola tinto suave' THEN 'vinho pergola 1l'
        WHEN 'vinho tinto seco (garrafa 1l)' THEN 'vinho tinto seco 1l'
        WHEN 'vinho tinto suave (garrafa 1l)' THEN 'vinho tinto suave 1l'
        WHEN 'dunhill free' THEN 'dunhil free'
        WHEN 'cigarro de palha souza paiol ouro' THEN 'souza palha ouro'
        WHEN 'cigarro de palha souza paiol prata' THEN 'souza palha prata'
        WHEN 'cigarro de palha tchau brigado ice' THEN 'tchau brigadu ice'
        ELSE regexp_replace(regexp_replace(translate(lower(trim(p.name)), 'áàãâäéèêëíìîïóòõôöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '(^|[^a-z0-9])(cerveja|latao|lata|garrafa|600ml|600|long[[:space:]]*neck|[0-9]+([,.][0-9]+)?[[:space:]]*(ml|litros?|l))([^a-z0-9]|$)', ' ', 'g'), '[^a-z0-9]', '', 'g')
      END AS base
    FROM public.products p
    JOIN public.categories c ON c.id=p.category_id
    WHERE p.is_active
  ), ranked AS (
    SELECT n.*, row_number() OVER (
      PARTITION BY family, base, price
      ORDER BY CASE WHEN slug='cerveja-garrafa' THEN 1 ELSE 0 END,
        CASE WHEN EXISTS (SELECT 1 FROM public.produtos s WHERE s.product_id=n.id AND s.ativo) THEN 0 ELSE 1 END,
        lower(name), id
    ) AS position
    FROM normalized n
    WHERE base<>''
  )
  INSERT INTO product_merge_map(duplicate_id,canonical_id)
  SELECT dup.id, keeper.id
  FROM ranked dup
  JOIN ranked keeper ON keeper.family=dup.family AND keeper.base=dup.base AND keeper.price=dup.price AND keeper.position=1
  WHERE dup.position>1;

  WITH mapped_keys AS (
    SELECT d.catalog_key AS duplicate_key, k.catalog_key AS canonical_key
    FROM public.produtos d
    JOIN product_merge_map m ON m.duplicate_id=d.product_id
    JOIN public.produtos k ON k.product_id=m.canonical_id AND k.ativo
    WHERE d.catalog_key IS NOT NULL
    ORDER BY k.id
  )
  UPDATE public.combos_copoes o
  SET produto_key=m.canonical_key, updated_at=now()
  FROM mapped_keys m
  WHERE o.produto_key=m.duplicate_key AND o.produto_key IS DISTINCT FROM m.canonical_key;

  WITH mapped_favorites AS (
    SELECT f.ctid, m.canonical_id, f.user_id
    FROM public.customer_favorites f
    JOIN product_merge_map m ON m.duplicate_id=f.product_id
  )
  DELETE FROM public.customer_favorites f
  USING mapped_favorites m
  WHERE f.ctid=m.ctid AND EXISTS (
    SELECT 1 FROM public.customer_favorites keep
    WHERE keep.user_id=m.user_id AND keep.product_id=m.canonical_id
  );

  UPDATE public.customer_favorites f SET product_id=m.canonical_id
  FROM product_merge_map m WHERE f.product_id=m.duplicate_id;

  WITH candidates AS (
    SELECT ci.ctid, ci.combo_id, ci.product_id, ci.quantity, m.canonical_id,
      row_number() OVER (PARTITION BY ci.combo_id,m.canonical_id ORDER BY ci.ctid) AS position,
      sum(ci.quantity) OVER (PARTITION BY ci.combo_id,m.canonical_id) AS total_quantity
    FROM public.combo_items ci
    JOIN product_merge_map m ON m.duplicate_id=ci.product_id
  )
  DELETE FROM public.combo_items ci
  USING candidates x
  WHERE ci.ctid=x.ctid AND x.position>1;

  WITH totals AS (
    SELECT ci.combo_id,m.canonical_id,sum(ci.quantity)::integer AS quantity
    FROM public.combo_items ci
    JOIN product_merge_map m ON m.duplicate_id=ci.product_id
    GROUP BY ci.combo_id,m.canonical_id
  )
  UPDATE public.combo_items ci SET product_id=t.canonical_id,quantity=t.quantity
  FROM totals t,product_merge_map m
  WHERE ci.combo_id=t.combo_id AND ci.product_id=m.duplicate_id AND m.canonical_id=t.canonical_id;

  UPDATE public.order_items oi SET product_id=m.canonical_id
  FROM product_merge_map m WHERE oi.product_id=m.duplicate_id;

  DELETE FROM public.produtos s
  USING product_merge_map m
  WHERE s.product_id=m.duplicate_id;

  DELETE FROM public.products p
  USING product_merge_map m
  WHERE p.id=m.duplicate_id;

  UPDATE public.products p
  SET category_id=CASE
    WHEN lower(p.name) LIKE '%ultra long neck%' OR lower(p.name) LIKE '%zero long neck%' OR lower(p.name) LIKE '%long neck%' OR lower(p.name) LIKE '%corona%' OR lower(p.name) LIKE '%michelob%' OR lower(p.name) LIKE '%therezopolis%' OR lower(p.name) LIKE '%império gold%' OR lower(p.name) LIKE '%imperio gold%' OR lower(p.name) LIKE '%império ultra%' OR lower(p.name) LIKE '%imperio ultra%' THEN (SELECT id FROM public.categories WHERE slug='long-neck')
    WHEN lower(p.name) LIKE '%amstel ultra%' THEN (SELECT id FROM public.categories WHERE slug='long-neck')
    ELSE (SELECT id FROM public.categories WHERE slug='cerveja-600cml')
  END
  WHERE p.category_id=(SELECT id FROM public.categories WHERE slug='cerveja-garrafa');

  SELECT count(*) INTO v_unmatched
  FROM public.products p
  WHERE p.category_id=(SELECT id FROM public.categories WHERE slug='cerveja-garrafa');
  IF v_unmatched>0 THEN RAISE EXCEPTION 'Não foi possível migrar % produto(s) restantes da categoria Cerveja Garrafa; nenhuma alteração foi confirmada.',v_unmatched; END IF;

  UPDATE public.categories SET name='Cerveja 600ml' WHERE slug='cerveja-600cml';
  DELETE FROM public.categories WHERE slug='cerveja-garrafa';
END;
$$