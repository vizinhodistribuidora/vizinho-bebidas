-- Only these two Supabase Auth UUIDs may access seller data or the admin UI.
-- This migration is safe to reapply and avoids depending on client-side checks.

DO $orders$
BEGIN
  IF to_regclass('public.orders') IS NULL THEN
    CREATE TABLE public.orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
      status text NOT NULL DEFAULT 'pending',
      total numeric(10,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  END IF;
  IF to_regclass('public.order_items') IS NULL THEN
    CREATE TABLE public.order_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
      product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
      product_name text NOT NULL,
      quantity integer NOT NULL CHECK (quantity > 0),
      unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0),
      created_at timestamptz NOT NULL DEFAULT now()
    );
  END IF;
END
$orders$;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.categories, public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories, public.products, public.orders, public.order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories, public.products, public.orders, public.order_items TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.categories, public.products, public.orders, public.order_items FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.categories, public.products, public.orders, public.order_items FROM authenticated;

DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories FOR ALL TO authenticated
  USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'))
  WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));

DROP POLICY IF EXISTS products_public_read ON public.products;
CREATE POLICY products_public_read ON public.products FOR SELECT TO anon USING (is_active = true);
DROP POLICY IF EXISTS products_authenticated_read ON public.products;
CREATE POLICY products_authenticated_read ON public.products FOR SELECT TO authenticated
  USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS products_admin_write ON public.products;
CREATE POLICY products_admin_write ON public.products FOR ALL TO authenticated
  USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'))
  WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));

DROP POLICY IF EXISTS orders_seller_access ON public.orders;
CREATE POLICY orders_seller_access ON public.orders FOR ALL TO authenticated
  USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'))
  WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS order_items_seller_access ON public.order_items;
CREATE POLICY order_items_seller_access ON public.order_items FOR ALL TO authenticated
  USING (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'))
  WITH CHECK (auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']::text[])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']::text[];
DROP POLICY IF EXISTS product_images_public_read ON storage.objects;
CREATE POLICY product_images_public_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');
DROP POLICY IF EXISTS product_images_admin_insert ON storage.objects;
CREATE POLICY product_images_admin_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS product_images_admin_update ON storage.objects;
CREATE POLICY product_images_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'))
  WITH CHECK (bucket_id = 'product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
DROP POLICY IF EXISTS product_images_admin_delete ON storage.objects;
CREATE POLICY product_images_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND auth.uid() IN ('622d44a0-701b-4918-9e89-8b682b25ce9d', '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'));
