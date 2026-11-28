-- The two authorized sellers are restricted by their Supabase Auth UUIDs.
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, slug text NOT NULL UNIQUE,
  temperature_mode text NOT NULL DEFAULT 'none' CHECK (temperature_mode IN ('dual','always_cold','none')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL, description text, price numeric(10,2) NOT NULL CHECK (price >= 0),
  promo_price numeric(10,2) CHECK (promo_price IS NULL OR (promo_price >= 0 AND promo_price <= price)), image_url text,
  temperature_mode text NOT NULL CHECK (temperature_mode IN ('dual','always_cold','none')),
  stock_general integer NOT NULL DEFAULT 0 CHECK (stock_general >= 0), stock_cold integer NOT NULL DEFAULT 0 CHECK (stock_cold >= 0),
  low_stock_alert integer NOT NULL DEFAULT 5 CHECK (low_stock_alert >= 0), is_returnable boolean NOT NULL DEFAULT false,
  deposit_price numeric(10,2) CHECK (deposit_price IS NULL OR deposit_price >= 0), is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_id_idx ON public.products(category_id);
CREATE INDEX IF NOT EXISTS products_name_search_idx ON public.products USING gin (to_tsvector('simple', name));
CREATE INDEX IF NOT EXISTS products_is_active_idx ON public.products(is_active);
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS products_set_updated_at ON public.products;
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
INSERT INTO public.categories (name,slug,temperature_mode) VALUES ('Cervejas','cervejas','dual'),('Energéticos','energeticos','always_cold'),('Destilados','destilados','none'),('Conveniência','conveniencia','none') ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.categories, public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories, public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.categories, public.products FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.categories, public.products FROM authenticated;
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories FOR SELECT TO anon,authenticated USING (true);
DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories FOR ALL TO authenticated USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641')) WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS products_public_read ON public.products;
CREATE POLICY products_public_read ON public.products FOR SELECT TO anon USING (is_active = true);
DROP POLICY IF EXISTS products_authenticated_read ON public.products;
CREATE POLICY products_authenticated_read ON public.products FOR SELECT TO authenticated USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS products_admin_write ON public.products;
CREATE POLICY products_admin_write ON public.products FOR ALL TO authenticated USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641')) WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types) VALUES ('product-images','product-images',true,5242880,ARRAY['image/jpeg','image/png','image/webp']::text[]) ON CONFLICT (id) DO UPDATE SET public=true,file_size_limit=5242880,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp']::text[];
DROP POLICY IF EXISTS product_images_public_read ON storage.objects;
CREATE POLICY product_images_public_read ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='product-images');
DROP POLICY IF EXISTS product_images_admin_insert ON storage.objects;
CREATE POLICY product_images_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS product_images_admin_update ON storage.objects;
CREATE POLICY product_images_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641')) WITH CHECK (bucket_id='product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS product_images_admin_delete ON storage.objects;
CREATE POLICY product_images_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
