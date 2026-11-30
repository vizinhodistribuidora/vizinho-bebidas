DO $patch$
DECLARE
  d text;
  old text;
  new text;
BEGIN
  d := pg_get_functiondef('public.submit_checkout_order(text,text,text,text,text,numeric,numeric,text,jsonb)'::regprocedure);
  old := 'SELECT name INTO pname FROM public.products WHERE id=pid AND is_active; IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; flavor:=NULL; END IF; INSERT INTO public.order_items';
  new := 'SELECT name INTO pname FROM public.products WHERE id=pid AND is_active; IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; flavor:=NULL; END IF; INSERT INTO public.order_items';
  IF position(old IN d) = 0 THEN
    old := 'SELECT name INTO pname FROM public.products WHERE id=pid AND is_active; IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; END IF; INSERT INTO public.order_items';
    new := 'SELECT name INTO pname FROM public.products WHERE id=pid AND is_active; IF NOT FOUND THEN SELECT name INTO pname FROM public.combos WHERE id=pid AND is_active; pid:=NULL; flavor:=NULL; END IF; INSERT INTO public.order_items';
  END IF;
  IF position(old IN d) = 0 THEN RAISE EXCEPTION 'Could not locate checkout item persistence loop'; END IF;
  d := replace(d, old, new);
  EXECUTE d;
END
$patch$;
