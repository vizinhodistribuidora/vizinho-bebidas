-- Migration: 0040_store_settings
-- Tabela de configurações da loja Vizinho Distribuidora
-- Apenas os 2 UUIDs autorizados podem escrever; leitura pública para vitrine/checkout

-- Garante que a tabela não existe antes de criar (idempotente)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'store_settings') THEN

    CREATE TABLE public.store_settings (
      id text PRIMARY KEY DEFAULT 'default',
      store_name text NOT NULL DEFAULT 'Vizinho Distribuidora',
      whatsapp_number text NOT NULL DEFAULT '',
      
      -- 1. Horário de funcionamento
      hours_mode text NOT NULL DEFAULT 'auto' CHECK (hours_mode IN ('auto', 'force_open', 'force_closed')),
      closed_message text NOT NULL DEFAULT 'Estamos fechados no momento. Confira nosso horário de atendimento!',
      operating_hours jsonb NOT NULL DEFAULT '[
        {"day": 0, "label": "Domingo", "is_open": true, "open_time": "12:00", "close_time": "23:00"},
        {"day": 1, "label": "Segunda", "is_open": true, "open_time": "17:00", "close_time": "23:30"},
        {"day": 2, "label": "Terça", "is_open": true, "open_time": "17:00", "close_time": "23:30"},
        {"day": 3, "label": "Quarta", "is_open": true, "open_time": "17:00", "close_time": "23:30"},
        {"day": 4, "label": "Quinta", "is_open": true, "open_time": "17:00", "close_time": "00:00"},
        {"day": 5, "label": "Sexta", "is_open": true, "open_time": "17:00", "close_time": "02:00"},
        {"day": 6, "label": "Sábado", "is_open": true, "open_time": "14:00", "close_time": "02:00"}
      ]'::jsonb,

      -- 2. Área de entrega
      store_cep text NOT NULL DEFAULT '',
      store_address text NOT NULL DEFAULT '',
      store_lat numeric(10,7),
      store_lng numeric(10,7),
      max_delivery_radius_km numeric(6,2) NOT NULL DEFAULT 8.0,
      allowed_neighborhoods text[] NOT NULL DEFAULT '{}',
      allow_pickup boolean NOT NULL DEFAULT true,

      -- 3. Taxa de entrega (faixas por KM + frete grátis opcional)
      delivery_tiers jsonb NOT NULL DEFAULT '[
        {"min_km": 0, "max_km": 2, "fee": 5.00},
        {"min_km": 2, "max_km": 5, "fee": 8.00},
        {"min_km": 5, "max_km": 8, "fee": 12.00}
      ]'::jsonb,
      free_shipping_min_order numeric(10,2),

      -- 4. Formas de pagamento
      payment_methods jsonb NOT NULL DEFAULT '{
        "pix": {"enabled": true, "label": "Pix", "pix_key": "", "pix_holder": "", "note": "Envie o comprovante no WhatsApp"},
        "card": {"enabled": true, "label": "Cartão na entrega", "note": "Levamos maquininha (crédito/débito)"},
        "cash": {"enabled": true, "label": "Dinheiro", "allow_change": true, "note": "Informe se precisar de troco"}
      }'::jsonb,

      updated_at timestamptz NOT NULL DEFAULT now()
    );

    -- Políticas RLS
    ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

    -- Política de leitura pública (anon + authenticated) para vitrine e checkout
    CREATE POLICY "store_settings_public_read" ON public.store_settings
      FOR SELECT TO anon, authenticated USING (true);

    -- Política de escrita restrita aos 2 UUIDs autorizados
    CREATE POLICY "store_settings_admin_write" ON public.store_settings
      FOR ALL TO authenticated
      USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid))
      WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid));

    -- Inserir registro padrão se não existir
    INSERT INTO public.store_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

  END IF;
END
$$;

-- Garantir grants de Data API para service_role e authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.store_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.store_settings TO authenticated;