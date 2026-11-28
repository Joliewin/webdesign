-- Synthetic local test fixtures only. These are not verified restaurant menu items.
insert into public.menu_items (
  id,
  category_name,
  name,
  description,
  price_cents,
  is_active
) values
  (
    'a1000000-0000-4000-8000-000000000001',
    '[SYNTHETIC TEST DATA — NOT VERIFIED]',
    '[TEST ONLY] Example Noodle Bowl',
    'Synthetic local test fixture; not a verified restaurant menu item.',
    1234,
    true
  ),
  (
    'a1000000-0000-4000-8000-000000000002',
    '[SYNTHETIC TEST DATA — NOT VERIFIED]',
    '[TEST ONLY] Example Plain Rice',
    'Synthetic local test fixture with no configured options.',
    800,
    true
  ),
  (
    'a1000000-0000-4000-8000-000000000003',
    '[SYNTHETIC TEST DATA — NOT VERIFIED]',
    '[TEST ONLY] Unavailable Example Dish',
    'Synthetic inactive fixture used to verify unavailable menu items stay hidden.',
    900,
    false
  )
on conflict (id) do update set
  category_name = excluded.category_name,
  name = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  is_active = excluded.is_active;

insert into public.menu_item_options (
  id,
  menu_item_id,
  option_kind,
  label,
  price_delta_cents,
  is_active
) values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'spice', 'Synthetic mild option', 0, true),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'spice', 'Synthetic medium option', 0, true),
  ('a2000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 'add_on', 'Synthetic test add-on', 250, true)
on conflict (id) do update set
  menu_item_id = excluded.menu_item_id,
  option_kind = excluded.option_kind,
  label = excluded.label,
  price_delta_cents = excluded.price_delta_cents,
  is_active = excluded.is_active;
