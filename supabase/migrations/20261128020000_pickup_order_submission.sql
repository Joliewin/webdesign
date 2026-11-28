create table private.order_submission_requests (
  idempotency_key uuid primary key,
  request_fingerprint text not null,
  order_id uuid unique references public.orders (id) on delete cascade,
  created_at timestamptz not null default now()
);

revoke all on private.order_submission_requests from public, anon, authenticated;

create or replace function public.submit_pickup_order(p_request jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key uuid;
  v_fingerprint text;
  v_previous_fingerprint text;
  v_previous_order_id uuid;
  v_confirmation text;
  v_customer jsonb;
  v_pickup jsonb;
  v_items jsonb;
  v_line jsonb;
  v_option_id uuid;
  v_menu_item public.menu_items%rowtype;
  v_option public.menu_item_options%rowtype;
  v_order_id uuid;
  v_scheduled_at timestamptz;
  v_local_pickup timestamp;
  v_line_count integer;
  v_quantity integer;
  v_spice_count integer;
  v_add_on_total integer;
  v_selected_options jsonb;
begin
  if jsonb_typeof(p_request) <> 'object'
     or jsonb_typeof(p_request->'customer') <> 'object'
     or jsonb_typeof(p_request->'pickup') <> 'object'
     or jsonb_typeof(p_request->'items') <> 'array' then
    raise exception using message = 'ORDER_INVALID_INPUT';
  end if;

  v_key := (p_request->>'idempotencyKey')::uuid;
  v_customer := p_request->'customer';
  v_pickup := p_request->'pickup';
  v_items := p_request->'items';
  v_line_count := jsonb_array_length(v_items);

  if v_line_count < 1 or v_line_count > 30
     or length(btrim(coalesce(v_customer->>'name', ''))) not between 1 and 100
     or length(btrim(coalesce(v_customer->>'phone', ''))) not between 7 and 32
     or length(coalesce(v_customer->>'notes', '')) > 1000
     or length(coalesce(v_customer->>'email', '')) > 254
     or (
       coalesce(v_customer->>'email', '') <> ''
       and (v_customer->>'email') !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     ) then
    raise exception using message = 'ORDER_INVALID_INPUT';
  end if;

  if v_pickup->>'choice' not in ('asap', 'scheduled') then
    raise exception using message = 'ORDER_INVALID_INPUT';
  end if;

  if v_pickup->>'choice' = 'scheduled' then
    v_scheduled_at := (v_pickup->>'scheduledAt')::timestamptz;
    v_local_pickup := v_scheduled_at at time zone 'America/Los_Angeles';

    if v_scheduled_at < now() + interval '30 minutes' then
      raise exception using message = 'ORDER_SLOT_NOTICE_INVALID';
    end if;

    if v_local_pickup::time < time '11:00'
       or v_local_pickup::time > time '21:30'
       or mod(extract(minute from v_local_pickup)::integer, 15) <> 0
       or extract(second from v_local_pickup) <> 0 then
      raise exception using message = 'ORDER_SLOT_INVALID';
    end if;
  elsif v_pickup ? 'scheduledAt' and v_pickup->'scheduledAt' <> 'null'::jsonb then
    raise exception using message = 'ORDER_INVALID_INPUT';
  end if;

  v_fingerprint := encode(
    extensions.digest(convert_to(p_request::text, 'UTF8'), 'sha256'),
    'hex'
  );

  insert into private.order_submission_requests (
    idempotency_key, request_fingerprint
  ) values (v_key, v_fingerprint)
  on conflict (idempotency_key) do nothing;

  if not found then
    select request_fingerprint, order_id
      into v_previous_fingerprint, v_previous_order_id
      from private.order_submission_requests
      where idempotency_key = v_key;

    if v_previous_fingerprint <> v_fingerprint then
      raise exception using message = 'ORDER_IDEMPOTENCY_CONFLICT';
    end if;

    return (
      select jsonb_build_object(
        'orderId', id,
        'confirmationNumber', confirmation_number,
        'duplicate', true
      )
      from public.orders
      where id = v_previous_order_id
    );
  end if;

  if v_pickup->>'choice' = 'scheduled' then
    perform pg_advisory_xact_lock(hashtextextended(v_scheduled_at::text, 0));
    if (
      select count(*)
      from public.orders
      where pickup_choice = 'scheduled'
        and scheduled_pickup_at = v_scheduled_at
    ) >= 8 then
      raise exception using message = 'ORDER_SLOT_FULL';
    end if;
  end if;

  v_order_id := extensions.gen_random_uuid();
  v_confirmation := upper(substr(replace(extensions.gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.orders (
    id, confirmation_number, customer_name, customer_phone, customer_email,
    order_notes, pickup_choice, scheduled_pickup_at
  ) values (
    v_order_id,
    v_confirmation,
    btrim(v_customer->>'name'),
    btrim(v_customer->>'phone'),
    nullif(btrim(coalesce(v_customer->>'email', '')), ''),
    nullif(v_customer->>'notes', ''),
    v_pickup->>'choice',
    v_scheduled_at
  );

  for v_line in select value from jsonb_array_elements(v_items)
  loop
    v_quantity := (v_line->>'quantity')::integer;
    if v_quantity not between 1 and 20
       or jsonb_typeof(v_line->'optionIds') <> 'array'
       or jsonb_array_length(v_line->'optionIds') > 10 then
      raise exception using message = 'ORDER_INVALID_INPUT';
    end if;

    select * into v_menu_item
      from public.menu_items
      where id = (v_line->>'menuItemId')::uuid
        and is_active;
    if not found then
      raise exception using message = 'ORDER_ITEM_UNAVAILABLE';
    end if;

    v_spice_count := 0;
    v_add_on_total := 0;
    v_selected_options := '[]'::jsonb;

    for v_option_id in
      select distinct value::uuid
      from jsonb_array_elements_text(v_line->'optionIds')
    loop
      select * into v_option
        from public.menu_item_options
        where id = v_option_id
          and menu_item_id = v_menu_item.id
          and is_active;
      if not found then
        raise exception using message = 'ORDER_OPTION_INVALID';
      end if;

      if v_option.option_kind = 'spice' then
        v_spice_count := v_spice_count + 1;
      else
        v_add_on_total := v_add_on_total + v_option.price_delta_cents;
      end if;

      v_selected_options := v_selected_options || jsonb_build_array(
        jsonb_build_object(
          'kind', v_option.option_kind,
          'label', v_option.label,
          'price_delta_cents', v_option.price_delta_cents
        )
      );
    end loop;

    if v_spice_count > 1 then
      raise exception using message = 'ORDER_OPTION_INVALID';
    end if;

    insert into public.order_items (
      order_id, menu_item_id, item_name_snapshot,
      unit_price_cents_snapshot, quantity, selected_options_snapshot
    ) values (
      v_order_id,
      v_menu_item.id,
      v_menu_item.name,
      v_menu_item.price_cents + v_add_on_total,
      v_quantity,
      v_selected_options
    );
  end loop;

  update private.order_submission_requests
    set order_id = v_order_id
    where idempotency_key = v_key;

  return jsonb_build_object(
    'orderId', v_order_id,
    'confirmationNumber', v_confirmation,
    'duplicate', false
  );
exception
  when invalid_text_representation
    or invalid_datetime_format
    or datetime_field_overflow
    or numeric_value_out_of_range
    or not_null_violation then
    raise exception using message = 'ORDER_INVALID_INPUT';
end;
$$;

revoke all on function public.submit_pickup_order(jsonb) from public, anon, authenticated;
grant execute on function public.submit_pickup_order(jsonb) to service_role;
