begin;

select plan(16);

insert into public.menu_items (
  id,
  category_name,
  name,
  description,
  price_cents,
  is_active
) values
  ('10000000-0000-4000-8000-000000000001', 'Synthetic category', 'Synthetic active dish', 'Test-only description', 1250, true),
  ('10000000-0000-4000-8000-000000000002', 'Synthetic category', 'Synthetic inactive dish', 'Test-only description', 1500, false);

insert into public.menu_item_options (
  id,
  menu_item_id,
  option_kind,
  label,
  price_delta_cents,
  is_active
) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'spice', 'Synthetic mild choice', 0, true),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'add_on', 'Synthetic unavailable add-on', 200, true);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values (
  '30000000-0000-4000-8000-000000000001',
  'authenticated',
  'authenticated',
  'synthetic-staff@example.test',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

insert into public.staff_members (user_id)
values ('30000000-0000-4000-8000-000000000001');

insert into public.orders (
  id,
  confirmation_number,
  customer_name,
  customer_phone,
  pickup_choice
) values (
  '40000000-0000-4000-8000-000000000001',
  'SYNTHETIC-TEST-001',
  'Synthetic Customer',
  '5550100000',
  'asap'
);

insert into public.order_items (
  id,
  order_id,
  menu_item_id,
  item_name_snapshot,
  unit_price_cents_snapshot,
  quantity,
  selected_options_snapshot
) values (
  '50000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Synthetic dish at order time',
  1250,
  1,
  '[{"kind":"spice","label":"Synthetic mild choice","price_delta_cents":0}]'::jsonb
);

set local role anon;

select is(
  (
    select count(*)::integer
    from public.menu_items
    where id = '10000000-0000-4000-8000-000000000001'
  ),
  1,
  'anonymous visitors can read only active menu items'
);

select is(
  (
    select count(*)::integer
    from public.menu_item_options
    where menu_item_id = '10000000-0000-4000-8000-000000000001'
  ),
  1,
  'anonymous visitors can read options only for active menu items'
);

reset role;

select ok(
  not has_table_privilege('anon', 'public.orders', 'SELECT'),
  'anonymous users have no order-read grant'
);

select ok(
  not has_table_privilege('anon', 'public.orders', 'INSERT'),
  'anonymous users cannot write orders directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.orders', 'INSERT'),
  'authenticated staff cannot write orders directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.menu_items', 'INSERT'),
  'authenticated staff cannot write menu data'
);

select ok(
  not has_column_privilege('authenticated', 'public.orders', 'customer_phone', 'UPDATE'),
  'staff cannot update customer contact fields'
);

select ok(
  has_column_privilege('authenticated', 'public.orders', 'status', 'UPDATE'),
  'authenticated staff can update only the granted order status column'
);

select set_config(
  'request.jwt.claim.sub',
  '30000000-0000-4000-8000-000000000002',
  true
);
set local role authenticated;

select is(
  (select count(*)::integer from public.orders),
  0,
  'authenticated users without staff membership cannot read orders'
);

select is(
  (select count(*)::integer from public.order_items),
  0,
  'authenticated users without staff membership cannot read order details'
);

update public.orders
set status = 'ready'
where id = '40000000-0000-4000-8000-000000000001';

reset role;

select is(
  (
    select status
    from public.orders
    where id = '40000000-0000-4000-8000-000000000001'
  ),
  'new',
  'authenticated users without staff membership cannot change order status'
);

select set_config(
  'request.jwt.claim.sub',
  '30000000-0000-4000-8000-000000000001',
  true
);
set local role authenticated;

select is(
  (select count(*)::integer from public.staff_members),
  1,
  'staff can read only their own membership'
);

select is(
  (select count(*)::integer from public.orders where id = '40000000-0000-4000-8000-000000000001'),
  1,
  'authenticated staff can read submitted orders'
);

select is(
  (select count(*)::integer from public.order_items where id = '50000000-0000-4000-8000-000000000001'),
  1,
  'authenticated staff can read order contents'
);

update public.orders
set status = 'preparing'
where id = '40000000-0000-4000-8000-000000000001';

select is(
  (
    select status
    from public.orders
    where id = '40000000-0000-4000-8000-000000000001'
  ),
  'preparing',
  'authorized staff can persist an order status change'
);

reset role;

update public.menu_items
set name = 'Synthetic renamed dish', price_cents = 1400
where id = '10000000-0000-4000-8000-000000000001';

update public.menu_item_options
set label = 'Synthetic renamed option'
where id = '20000000-0000-4000-8000-000000000001';

select is(
  (
    select jsonb_build_array(
      item_name_snapshot,
      unit_price_cents_snapshot,
      selected_options_snapshot
    )
    from public.order_items
    where id = '50000000-0000-4000-8000-000000000001'
  ),
  '["Synthetic dish at order time",1250,[{"kind":"spice","label":"Synthetic mild choice","price_delta_cents":0}]]'::jsonb,
  'order item snapshots remain unchanged after menu edits'
);

select * from finish();
rollback;
