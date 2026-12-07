-- Stoks: core products & packages (fresh project baseline)
-- WARNING: drops and recreates products/packages/package_items.
-- After this, run add-dropshipping.sql then lock-down-rls.sql.
-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query)

create extension if not exists "pgcrypto";

-- Reset if you previously ran the auth-based schema
drop table if exists public.package_items cascade;
drop table if exists public.packages cascade;
drop table if exists public.products cascade;

-- Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  cost numeric(12, 3) not null check (cost >= 0),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Packages
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Package line items
create table public.package_items (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric(12, 3) not null check (quantity > 0),
  unique (package_id, product_id)
);

create index package_items_package_id_idx on public.package_items (package_id);
create index package_items_product_id_idx on public.package_items (product_id);

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger packages_set_updated_at
before update on public.packages
for each row execute function public.set_updated_at();

-- Open RLS for anon (no login)
alter table public.products enable row level security;
alter table public.packages enable row level security;
alter table public.package_items enable row level security;

create policy "Public read products" on public.products for select using (true);
create policy "Public insert products" on public.products for insert with check (true);
create policy "Public update products" on public.products for update using (true) with check (true);
create policy "Public delete products" on public.products for delete using (true);

create policy "Public read packages" on public.packages for select using (true);
create policy "Public insert packages" on public.packages for insert with check (true);
create policy "Public update packages" on public.packages for update using (true) with check (true);
create policy "Public delete packages" on public.packages for delete using (true);

create policy "Public read package items" on public.package_items for select using (true);
create policy "Public insert package items" on public.package_items for insert with check (true);
create policy "Public update package items" on public.package_items for update using (true) with check (true);
create policy "Public delete package items" on public.package_items for delete using (true);

-- Sales
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  sold_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);

create index sales_package_id_idx on public.sales (package_id);
create index sales_sold_at_idx on public.sales (sold_at desc);

alter table public.sales enable row level security;

create policy "Public read sales" on public.sales for select using (true);
create policy "Public insert sales" on public.sales for insert with check (true);
create policy "Public update sales" on public.sales for update using (true) with check (true);
create policy "Public delete sales" on public.sales for delete using (true);

-- Allow anon role to use the tables
grant usage on schema public to anon, authenticated;
grant all on public.products to anon, authenticated;
grant all on public.packages to anon, authenticated;
grant all on public.package_items to anon, authenticated;
grant all on public.sales to anon, authenticated;

-- Product images storage bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read product images" on storage.objects;
drop policy if exists "Public upload product images" on storage.objects;
drop policy if exists "Public update product images" on storage.objects;
drop policy if exists "Public delete product images" on storage.objects;

create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Public upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images');

create policy "Public update product images"
  on storage.objects for update
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

create policy "Public delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images');
