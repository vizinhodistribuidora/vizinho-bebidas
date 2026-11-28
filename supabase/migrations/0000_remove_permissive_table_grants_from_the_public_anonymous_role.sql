REVOKE ALL PRIVILEGES ON TABLE public.categories, public.products FROM anon;
GRANT SELECT ON TABLE public.categories, public.products TO anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.categories, public.products FROM anon;
