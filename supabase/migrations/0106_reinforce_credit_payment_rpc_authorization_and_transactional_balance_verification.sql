CREATE OR REPLACE FUNCTION public.register_credit_payment(p_account_id uuid, p_amount numeric, p_payment_method text, p_description text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_uid uuid := auth.uid(); v_balance numeric; v_id uuid;
BEGIN
  IF v_uid IS NULL OR v_uid NOT IN ('622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid, '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid) THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_payment_method NOT IN ('pix','credit_card','debit_card','cash') THEN RAISE EXCEPTION 'invalid_payment'; END IF;
  PERFORM id FROM public.credit_accounts WHERE id=p_account_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'credit_account_unavailable'; END IF;
  SELECT coalesce(sum(CASE WHEN type='debt' THEN amount ELSE -amount END),0) INTO v_balance FROM public.credit_transactions WHERE account_id=p_account_id;
  IF p_amount > v_balance THEN RAISE EXCEPTION 'payment_exceeds_balance'; END IF;
  INSERT INTO public.credit_transactions(account_id,type,amount,payment_method,description) VALUES(p_account_id,'payment',p_amount,p_payment_method,nullif(trim(coalesce(p_description,'')),'')) RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;