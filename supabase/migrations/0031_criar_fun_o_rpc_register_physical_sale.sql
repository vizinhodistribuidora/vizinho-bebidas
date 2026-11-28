create or replace function public.register_physical_sale(
  p_items jsonb,
  p_discount numeric default 0,
  p_payment_method text default 'pix',
  p_note text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_quantity int;
  v_temperature text;
  v_unit_price numeric(10,2);
  v_product_name text;
  v_total numeric(10,2) := 0;
  v_uid uuid := auth.uid();
begin
  if v_uid is null or v_uid not in (
    '622d44a0-701b-4918-9e89-8b682b25ce9d'::uuid,
    '9d468f20-bf5e-4d3c-9dd9-04ba399d1641'::uuid
  ) then
    raise exception 'not_authorized';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;

  insert into public.orders (user_id, status, total, channel, delivery_fee, payment_method, note)
  values (v_uid, 'completed', 0, 'physical_store', 0, p_payment_method, p_note)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::int;
    v_temperature := coalesce(v_item->>'temperature', 'none');
    v_unit_price := (v_item->>'unit_price')::numeric(10,2);

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'invalid_quantity';
    end if;

    select name into v_product_name from public.products where id = v_product_id;
    if v_product_name is null then
      raise exception 'product_not_found';
    end if;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
    values (v_order_id, v_product_id, v_product_name, v_quantity, v_unit_price);

    if v_temperature = 'cold' then
      update public.products
        set stock_cold = greatest(0, stock_cold - v_quantity)
        where id = v_product_id;
    else
      update public.products
        set stock_ambient = greatest(0, stock_ambient - v_quantity)
        where id = v_product_id;
    end if;

    v_total := v_total + (v_unit_price * v_quantity);
  end loop;

  v_total := greatest(0, v_total - coalesce(p_discount, 0));

  update public.orders set total = v_total where id = v_order_id;

  return v_order_id;
end;
$$;