-- Keep the existing transaction and idempotency logic behind a single trusted entry point.
alter function public.submit_pickup_order(jsonb) rename to submit_pickup_order_unlimited;
revoke all on function public.submit_pickup_order_unlimited(jsonb) from public, anon, authenticated, service_role;

create function public.submit_pickup_order(p_request jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text;
  v_result jsonb;
begin
  v_phone := regexp_replace(coalesce(p_request->'customer'->>'phone', ''), '[^0-9]', '', 'g');
  if length(v_phone) = 11 and left(v_phone, 1) = '1' then
    v_phone := substring(v_phone from 2);
  end if;
  if length(v_phone) < 7 or length(v_phone) > 15 then
    raise exception using message = 'ORDER_INVALID_INPUT';
  end if;

  -- Serialize submissions for the same normalized number, including retries.
  perform pg_advisory_xact_lock(hashtextextended('order-phone:' || v_phone, 0));
  v_result := public.submit_pickup_order_unlimited(p_request);
  if coalesce((v_result->>'duplicate')::boolean, false) then
    return v_result;
  end if;

  -- The new order is included. Raising rolls back the entire order atomically.
  if (
    select count(*)
    from public.orders
    where submitted_at > clock_timestamp() - interval '10 minutes'
      and case
        when length(regexp_replace(customer_phone, '[^0-9]', '', 'g')) = 11
          and left(regexp_replace(customer_phone, '[^0-9]', '', 'g'), 1) = '1'
        then substring(regexp_replace(customer_phone, '[^0-9]', '', 'g') from 2)
        else regexp_replace(customer_phone, '[^0-9]', '', 'g')
      end = v_phone
  ) > 3 then
    raise exception using message = 'ORDER_PHONE_LIMIT';
  end if;
  return v_result;
end;
$$;

revoke all on function public.submit_pickup_order(jsonb) from public, anon, authenticated;
grant execute on function public.submit_pickup_order(jsonb) to service_role;
