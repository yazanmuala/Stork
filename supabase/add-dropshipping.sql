-- Dropshipping: suppliers, selling prices, customer orders
-- Run in Supabase SQL Editor

-- Suppliers
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  contact_phone text,
  contact_email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Product sell / supplier fields
alter table public.products
  add column if not exists selling_price numeric(12, 3) check (selling_price is null or selling_price >= 0);

alter table public.products
  add column if not exists supplier_id uuid references public.suppliers (id) on delete set null;

alter table public.products
  add column if not exists supplier_url text;

-- Package optional sell price (null = sum of product selling prices)
alter table public.packages
  add column if not exists selling_price numeric(12, 3) check (selling_price is null or selling_price >= 0);

alter table public.packages
  add column if not exists description text;

-- Customer orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(trim(customer_name)) > 0),
  customer_phone text not null check (char_length(trim(customer_phone)) > 0),
  customer_address text,
  -- Day you ship to the customer (calendar)
  send_on date,
  -- Short area / city for calendar (separate from full address)
  location text,
  source text not null default 'admin'
    check (source in ('shop', 'admin')),
  is_preview boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'ordered', 'shipped', 'delivered', 'cancelled')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  -- Package line (shop / package shipments)
  package_id uuid references public.packages (id) on delete restrict,
  -- Product line (admin calendar can schedule individual products)
  product_id uuid references public.products (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 3) not null check (unit_price >= 0),
  unit_cost numeric(12, 3) not null check (unit_cost >= 0),
  constraint order_items_package_or_product_chk check (
    (package_id is not null and product_id is null)
    or (package_id is null and product_id is not null)
  )
);

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_send_on_idx on public.orders (send_on);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists products_supplier_id_idx on public.products (supplier_id);

drop trigger if exists suppliers_set_updated_at on public.suppliers;
create trigger suppliers_set_updated_at
before update on public.suppliers
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- RLS + grants
alter table public.suppliers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Public read suppliers" on public.suppliers;
drop policy if exists "Public insert suppliers" on public.suppliers;
drop policy if exists "Public update suppliers" on public.suppliers;
drop policy if exists "Public delete suppliers" on public.suppliers;
create policy "Public read suppliers" on public.suppliers for select using (true);
create policy "Public insert suppliers" on public.suppliers for insert with check (true);
create policy "Public update suppliers" on public.suppliers for update using (true) with check (true);
create policy "Public delete suppliers" on public.suppliers for delete using (true);

drop policy if exists "Public read orders" on public.orders;
drop policy if exists "Public insert orders" on public.orders;
drop policy if exists "Public update orders" on public.orders;
drop policy if exists "Public delete orders" on public.orders;
create policy "Public read orders" on public.orders for select using (true);
create policy "Public insert orders" on public.orders for insert with check (true);
create policy "Public update orders" on public.orders for update using (true) with check (true);
create policy "Public delete orders" on public.orders for delete using (true);

drop policy if exists "Public read order items" on public.order_items;
drop policy if exists "Public insert order items" on public.order_items;
drop policy if exists "Public update order items" on public.order_items;
drop policy if exists "Public delete order items" on public.order_items;
create policy "Public read order items" on public.order_items for select using (true);
create policy "Public insert order items" on public.order_items for insert with check (true);
create policy "Public update order items" on public.order_items for update using (true) with check (true);
create policy "Public delete order items" on public.order_items for delete using (true);

grant select, insert, update, delete on public.suppliers to anon, authenticated;
grant select, insert, update, delete on public.orders to anon, authenticated;
grant select, insert, update, delete on public.order_items to anon, authenticated;
