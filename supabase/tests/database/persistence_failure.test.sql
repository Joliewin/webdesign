begin;

select plan(3);

-- The trigger and function exist only inside this rolled-back test transaction.
create function pg_temp.reject_synthetic_line()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1 from public.orders
    where id = new.order_id and customer_name = 'Synthetic persistence failure'
  ) then
    raise exception using message = 'SYNTHETIC_PERSISTENCE_FAILURE';
  end if;
  return new;
end;
$$;

create trigger synthetic_persistence_failure
before insert on public.order_items
for each row execute function pg_temp.reject_synthetic_line();

set local role service_role;
select throws_ok(
  $$select public.submit_pickup_order(jsonb_build_object(
    'idempotencyKey', '90000000-0000-4000-8000-000000000001',
    'customer', jsonb_build_object('name', 'Synthetic persistence failure', 'phone', '5550123456'),
    'pickup', jsonb_build_object('choice', 'asap'),
    'items', jsonb_build_array(jsonb_build_object(
      'menuItemId', 'a1000000-0000-4000-8000-000000000002',
      'quantity', 1,
      'optionIds', '[]'::jsonb
    ))
  ))$$,
  'P0001',
  'SYNTHETIC_PERSISTENCE_FAILURE',
  'a persistence error prevents a successful confirmation response'
);
reset role;

select is(
  (select count(*)::integer from public.orders where customer_name = 'Synthetic persistence failure'),
  0,
  'failed order persistence rolls back the order'
);
select is(
  (select count(*)::integer from private.order_submission_requests
   where idempotency_key = '90000000-0000-4000-8000-000000000001'),
  0,
  'failed order persistence rolls back the idempotency record'
);

select * from finish();
rollback;
