begin;

select plan(9);

select is(
  (select count(*)::integer from public.menu_items where category_name like '% / %'),
  189,
  'all workbook menu entries are imported'
);

select is(
  (select count(distinct category_name)::integer from public.menu_items where category_name like '% / %'),
  16,
  'workbook categories are preserved'
);

select is(
  (select price_cents from public.menu_items where name = 'Rice / 米饭'),
  150,
  'rice price is preserved in cents'
);

select is(
  (select price_cents from public.menu_items where name = '火爆腰片'),
  2399,
  'Chinese-only workbook item is preserved'
);

select is(
  (
    select count(*)::integer
    from public.menu_items
    where name in ('Tomato Soup w.Egg / 番茄煎蛋汤', 'Tomato Soup w.egg / 番茄蛋花汤')
      and price_cents = 1599
  ),
  2,
  'distinct tomato soup items are retained at their workbook prices'
);

select is(
  (
    select count(*)::integer
    from public.menu_item_options o
    join public.menu_items m on m.id = o.menu_item_id
    where m.category_name like '% / %'
  ),
  10,
  'all workbook-listed choices are imported'
);

select is(
  (
    select count(*)::integer
    from public.menu_item_options o
    join public.menu_items m on m.id = o.menu_item_id
    where m.category_name like '% / %'
      and (o.option_kind <> 'add_on' or o.price_delta_cents <> 0)
  ),
  0,
  'choices remain optional zero-cost add-ons with no selection count rules'
);

select is(
  (
    select count(*)::integer
    from public.menu_items m
    join public.menu_item_options o on o.menu_item_id = m.id
    where m.name = 'Boiled Two Style / 水煮两样'
      and o.label in ('Beef / 牛肉', 'Lamb / 羊肉', 'Fish Fillet / 鱼片', 'Pork Intestine / 肥肠')
  ),
  4,
  'all Boiled Two Style choices are imported'
);

select is(
  (select count(*)::integer from public.menu_items where category_name like '% / %' and is_active),
  189,
  'all approved workbook items are active'
);

select * from finish();
rollback;
