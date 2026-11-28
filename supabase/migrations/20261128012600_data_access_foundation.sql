create extension if not exists "pgcrypto" with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.menu_items (
  id uuid primary key default extensions.gen_random_uuid(),
  category_name text not null,
  name text not null,
  description text not null default '',
  price_cents integer not null check (price_cents >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index menu_items_active_category_idx
  on public.menu_items (category_name, name)
  where is_active;

create table public.menu_item_options (
  id uuid primary key default extensions.gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  option_kind text not null check (option_kind in ('spice', 'add_on')),
  label text not null,
  price_delta_cents integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint menu_item_options_price_nonnegative_check
    check (price_delta_cents >= 0),
  constraint menu_item_options_price_delta_check
    check (option_kind = 'add_on' or price_delta_cents = 0)
);

create index menu_item_options_item_idx
  on public.menu_item_options (menu_item_id, option_kind, label)
  where is_active;

create table public.orders (
  id uuid primary key default extensions.gen_random_uuid(),
  confirmation_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  order_notes text,
  pickup_choice text not null check (pickup_choice in ('asap', 'scheduled')),
  scheduled_pickup_at timestamptz,
  status text not null default 'new'
    check (status in ('new', 'preparing', 'ready', 'completed', 'cancelled')),
  submitted_at timestamptz not null default now(),
  constraint orders_pickup_time_check check (
    (pickup_choice = 'asap' and scheduled_pickup_at is null)
    or (pickup_choice = 'scheduled' and scheduled_pickup_at is not null)
  )
);

create index orders_submitted_at_idx on public.orders (submitted_at desc);
create index orders_scheduled_pickup_at_idx
  on public.orders (scheduled_pickup_at)
  where pickup_choice = 'scheduled';

create table public.order_items (
  id uuid primary key default extensions.gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  item_name_snapshot text not null,
  unit_price_cents_snapshot integer not null
    check (unit_price_cents_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  selected_options_snapshot jsonb not null default '[]'::jsonb
    check (jsonb_typeof(selected_options_snapshot) = 'array')
);

create index order_items_order_idx on public.order_items (order_id);

create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

comment on table public.staff_members is
  'Locally or operationally provisioned staff allowlist. Admin/menu permissions are deferred to Story 7.';
comment on column public.order_items.item_name_snapshot is
  'Name captured when the trusted order-submission operation accepts the order.';
comment on column public.order_items.unit_price_cents_snapshot is
  'Authoritative unit price captured when the trusted order-submission operation accepts the order.';
comment on column public.order_items.selected_options_snapshot is
  'Applicable options captured when the trusted order-submission operation accepts the order.';

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_members
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

alter table public.menu_items enable row level security;
alter table public.menu_item_options enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.staff_members enable row level security;

create policy "Anyone can read active menu items"
  on public.menu_items for select to anon, authenticated
  using (is_active);

create policy "Anyone can read options for active menu items"
  on public.menu_item_options for select to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.menu_items
      where menu_items.id = menu_item_options.menu_item_id
        and menu_items.is_active
    )
  );

create policy "Staff can read their own membership"
  on public.staff_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Staff can read orders"
  on public.orders for select to authenticated
  using ((select private.is_staff()));

create policy "Staff can update order status"
  on public.orders for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

create policy "Staff can read order items"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1
      from public.orders
      where orders.id = order_items.order_id
        and (select private.is_staff())
    )
  );

revoke all on public.menu_items, public.menu_item_options, public.orders,
  public.order_items, public.staff_members from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on public.menu_items, public.menu_item_options
  to anon, authenticated;
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;
grant select on public.staff_members to authenticated;
grant all on public.menu_items, public.menu_item_options, public.orders,
  public.order_items, public.staff_members to service_role;
