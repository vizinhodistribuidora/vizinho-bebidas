DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('latao-brahma-lata','BRAHMA LATA 473ml'),
      ('latao-skol-lata','SKOL LATA 473ml'),
      ('latao-bg-lata','BG LATA 473ml'),
      ('latao-antarctica','ANTARCTICA LATA 473ml'),
      ('latao-budweiser','BUDWEISER LATA 473ml'),
      ('latao-petra-lata','PETRA LATA 473ml'),
      ('latao-heineken-lata','HEINEKEN LATA 473ml'),
      ('latao-imperio-lata','IMPÉRIO LATA 473ml'),
      ('latao-imperio-lager','IMPÉRIO LAGER LATA 473ml'),
      ('latao-imperio-malte','IMPERIO MALTE LATA 473ml'),
      ('latao-amstel','AMSTEL LATA 473ml'),
      ('latao-itaipava','ITAIPAVA LATA 473ml'),
      ('latao-original','ORIGINAL LATA 473ml'),
      ('latao-bohemia','BOHEMIA LATA 473ml'),
      ('latao-spaten','SPATEN LATA 473ml'),
      ('latao-stella-artois','STELLA ARTOIS LATA 473ml'),
      ('latao-therezopolis','THEREZOPOLIS LATA 473ml'),
      ('latao-stella-pure-gold','STELLA PURE GOLD LATA 473ml'),
      ('long-neck-stella-pg','Stella Pg Long Neck'),
      ('cerveja-600-stella-pg','Cerveja Stella Pg 600ml')
    ) AS names(catalog_key,target_name)
  LOOP
    UPDATE public.products p SET name=r.target_name,updated_at=now()
    FROM public.produtos s WHERE s.catalog_key=r.catalog_key AND p.id=s.product_id AND p.name IS DISTINCT FROM r.target_name;
    UPDATE public.produtos SET nome=r.target_name,updated_at=now()
    WHERE catalog_key=r.catalog_key AND nome IS DISTINCT FROM r.target_name;
  END LOOP;

  UPDATE public.produtos SET nome='Gordon''s Pink',updated_at=now()
  WHERE catalog_key='gin-gordons-pink' AND nome IS DISTINCT FROM 'Gordon''s Pink';

  UPDATE public.produtos SET preco_venda=23.00,preco_dinheiro=22.00,acrescimo_cartao=1.00,updated_at=now()
  WHERE catalog_key IN ('cigarro-tchau-brigadu-ice','cigarro-tchau-brigadu-melancia','cigarro-souza-palha-ouro','cigarro-souza-palha-prata');

  UPDATE public.products p SET card_surcharge=s.acrescimo_cartao
  FROM public.produtos s WHERE s.product_id=p.id AND s.categoria='Cigarro' AND s.catalog_key IN ('cigarro-tchau-brigadu-ice','cigarro-tchau-brigadu-melancia','cigarro-souza-palha-ouro','cigarro-souza-palha-prata');
END;
$$