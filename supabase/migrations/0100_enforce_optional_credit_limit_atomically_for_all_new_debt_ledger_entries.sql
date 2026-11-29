CREATE OR REPLACE FUNCTION public.enforce_credit_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_limit numeric; v_balance numeric;
BEGIN
  IF NEW.type = 'debt' THEN
    SELECT credit_limit INTO v_limit FROM public.credit_accounts WHERE id=NEW.account_id AND is_active FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'credit_account_unavailable'; END IF;
    SELECT coalesce(sum(CASE WHEN type='debt' THEN amount ELSE -amount END),0) INTO v_balance FROM public.credit_transactions WHERE account_id=NEW.account_id;
    IF v_limit IS NOT NULL AND v_balance + NEW.amount > v_limit THEN RAISE EXCEPTION 'credit_limit_exceeded'; END IF;
  END IF;
  RETURN NEW;
END;
$function$;