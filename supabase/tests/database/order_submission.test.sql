begin;

select plan(20);

create temporary table submission_test_values (
  idempotency_key uuid not null,
  request jsonb not null,
  scheduled_at timestamptz not null
) on commit drop;

insert into submission_test_values values (
  '70000000-0000-4000-8000-000000000001',
  jsonb_build_object(
    'idempotencyKey', '70000000-0000-4000-8000-000000000001',
    'customer', jsonb_build_object(
      'name', 'Synthetic Pickup Customer',
      'phone', '5550100020',
      'email', 'pickup@example.test',
      'notes', '<script>fixture notes</script>'
    ),
    'pickup', jsonb_build_object('choice', 'asap'),
    'items', jsonb_build_array(jsonb_build_object(
      'menuItemId', 'a1000000-0000-4000-8000-000000000001',
      'quantity', 2,
      'optionIds', jsonb_build_array(
        'a2000000-0000-4000-8000-000000000001',
        'a2000000-0000-4000-8000-000000000003'
      ),
      'price_cents', 1
    ))
  ),
  (
    (
      ((now() at time zone 'America/Los_Angeles')::date + 1 + time '19:00')
      at time zone 'America/Los_Angeles'
    )
  )
);

insert into public.menu_item_options (
  id, menu_item_id, option_kind, label, price_delta_cents, is_active
) values (
  'a2000000-0000-4000-8000-000000000004',
  'a1000000-0000-4000-8000-000000000002',
  'spice',
  'Synthetic foreign-item choice',
  0,
  true
);

grant select on submission_test_values to service_role;

select ok(
  not has_function_privilege('anon', 'public.submit_pickup_order(jsonb)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.submit_pickup_order(jsonb)', 'EXECUTE'),
  'untrusted browser roles cannot invoke the privileged order RPC'
);

select ok(
  has_function_privilege('service_role', 'public.submit_pickup_order(jsonb)', 'EXECUTE'),
  'only the trusted server role can invoke the order RPC'
);

select ok(
  not has_table_privilege('anon', 'private.order_submission_requests', 'SELECT'),
  'anonymous users cannot read idempotency records'
);

set local role service_role;

select is(
  public.submit_pickup_order((select request from submission_test_values))->>'duplicate',
  'false',
  'first valid order is accepted'
);

select ok(
  (
    select (public.submit_pickup_order(request)->>'confirmationNumber') ~ '^[A-F0-9]{12}$'
    from submission_test_values
  ),
  'the server returns a generated confirmation number'
);

select is(
  (
    select count(*)::integer
    from public.orders
    where customer_name = 'Synthetic Pickup Customer'
  ),
  1,
  'one order is persisted for the request'
);

select is(
  (
    select unit_price_cents_snapshot
    from public.order_items
    where order_id = (
      select id from public.orders
      where customer_name = 'Synthetic Pickup Customer'
      order by submitted_at desc limit 1
    )
  ),
  1484,
  'the server calculates item price from the current menu and add-on'
);

select is(
  (
    select selected_options_snapshot->0->>'label'
    from public.order_items
    where order_id = (
      select id from public.orders
      where customer_name = 'Synthetic Pickup Customer'
      order by submitted_at desc limit 1
    )
  ),
  'Synthetic mild option',
  'selected options are snapshotted from the authoritative menu'
);

select is(
  (
    select order_notes
    from public.orders
    where customer_name = 'Synthetic Pickup Customer'
    order by submitted_at desc limit 1
  ),
  '<script>fixture notes</script>',
  'notes are stored as data without server-side interpretation'
);

select is(
  public.submit_pickup_order((select request from submission_test_values))->>'duplicate',
  'true',
  'a repeated idempotency key returns the existing order'
);

select throws_ok(
  $$select public.submit_pickup_order(
    (select jsonb_set(request, '{customer,name}', '"Different Name"')
     from submission_test_values)
  )$$,
  'P0001',
  'ORDER_IDEMPOTENCY_CONFLICT',
  'reusing an idempotency key for different input is rejected'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000003"'
    ),
    '{items,0,menuItemId}',
    '"a1000000-0000-4000-8000-000000000003"'
  ))$$,
  'P0001',
  'ORDER_ITEM_UNAVAILABLE',
  'inactive items cannot be ordered'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000004"'
    ),
    '{items,0,optionIds,0}',
    '"a2000000-0000-4000-8000-000000000004"'
  ))$$,
  'P0001',
  'ORDER_OPTION_INVALID',
  'options belonging to another item cannot be forged'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000005"'
    ),
    '{customer,name}',
    '""'
  ))$$,
  'P0001',
  'ORDER_INVALID_INPUT',
  'required customer fields are validated'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    (select request from submission_test_values),
    '{idempotencyKey}',
    '"not-a-uuid"'
  ))$$,
  'P0001',
  'ORDER_INVALID_INPUT',
  'malformed idempotency keys are rejected as invalid input'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000006"'
    ),
    '{pickup}',
    jsonb_build_object(
      'choice', 'scheduled',
      'scheduledAt', (
        (((now() at time zone 'America/Los_Angeles')::date + 1 + time '10:00')
         at time zone 'America/Los_Angeles')::text
      )
    )
  ))$$,
  'P0001',
  'ORDER_SLOT_INVALID',
  'pickup times outside restaurant hours are rejected'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000007"'
    ),
    '{pickup}',
    jsonb_build_object(
      'choice', 'scheduled',
      'scheduledAt', (now() + interval '20 minutes')::text
    )
  ))$$,
  'P0001',
  'ORDER_SLOT_NOTICE_INVALID',
  'scheduled pickups require at least thirty minutes notice'
);

select is(
  public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000008"'
    ),
    '{pickup}',
    jsonb_build_object(
      'choice', 'scheduled',
      'scheduledAt', (
        (((now() at time zone 'America/Los_Angeles')::date + 1 + time '21:30')
         at time zone 'America/Los_Angeles')::text
      )
    )
  ))->>'duplicate',
  'false',
  '9:30 p.m. is the latest accepted scheduled pickup time'
);

select throws_ok(
  $$select public.submit_pickup_order(jsonb_set(
    jsonb_set(
      (select request from submission_test_values),
      '{idempotencyKey}',
      '"70000000-0000-4000-8000-000000000009"'
    ),
    '{pickup}',
    jsonb_build_object(
      'choice', 'scheduled',
      'scheduledAt', (
        (((now() at time zone 'America/Los_Angeles')::date + 1 + time '21:45')
         at time zone 'America/Los_Angeles')::text
      )
    )
  ))$$,
  'P0001',
  'ORDER_SLOT_INVALID',
  'scheduled pickup after closing is rejected'
);

do $$
declare
  i integer;
  v_request jsonb;
  v_slot timestamptz;
begin
  select scheduled_at into v_slot from submission_test_values;
  for i in 1..8 loop
    v_request := jsonb_build_object(
      'idempotencyKey',
      format('80000000-0000-4000-8000-%s', lpad(to_hex(i), 12, '0')),
      'customer',
      jsonb_build_object('name', 'Capacity Test', 'phone', '555011' || lpad(i::text, 4, '0')),
      'pickup',
      jsonb_build_object('choice', 'scheduled', 'scheduledAt', v_slot::text),
      'items',
      jsonb_build_array(jsonb_build_object(
        'menuItemId', 'a1000000-0000-4000-8000-000000000002',
        'quantity', 1,
        'optionIds', '[]'::jsonb
      ))
    );
    perform public.submit_pickup_order(v_request);
  end loop;
end;
$$;

select throws_ok(
  $$select public.submit_pickup_order(jsonb_build_object(
    'idempotencyKey', '80000000-0000-4000-8000-000000000009',
    'customer', jsonb_build_object('name','Capacity Test','phone','5550110009'),
    'pickup', jsonb_build_object(
      'choice','scheduled',
      'scheduledAt', (select scheduled_at::text from submission_test_values)
    ),
    'items', jsonb_build_array(jsonb_build_object(
      'menuItemId','a1000000-0000-4000-8000-000000000002',
      'quantity',1,
      'optionIds','[]'::jsonb
    ))
  ))$$,
  'P0001',
  'ORDER_SLOT_FULL',
  'scheduled pickup slot capacity is limited to eight orders'
);

reset role;

select * from finish();
rollback;
