-- Fix: permission denied for table products
-- Run in Supabase SQL Editor

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.packages to anon, authenticated;
grant select, insert, update, delete on public.package_items to anon, authenticated;

-- Ensure open RLS policies exist (safe to re-run)
alter table public.products enable row level security;
alter table public.packages enable row level security;
alter table public.package_items enable row level security;

drop policy if exists "Public read products" on public.products;
drop policy if exists "Public insert products" on public.products;
drop policy if exists "Public update products" on public.products;
drop policy if exists "Public delete products" on public.products;
create policy "Public read products" on public.products for select using (true);
create policy "Public insert products" on public.products for insert with check (true);
create policy "Public update products" on public.products for update using (true) with check (true);
create policy "Public delete products" on public.products for delete using (true);

drop policy if exists "Public read packages" on public.packages;
drop policy if exists "Public insert packages" on public.packages;
drop policy if exists "Public update packages" on public.packages;
drop policy if exists "Public delete packages" on public.packages;
create policy "Public read packages" on public.packages for select using (true);
create policy "Public insert packages" on public.packages for insert with check (true);
create policy "Public update packages" on public.packages for update using (true) with check (true);
create policy "Public delete packages" on public.packages for delete using (true);

drop policy if exists "Public read package items" on public.package_items;
drop policy if exists "Public insert package items" on public.package_items;
drop policy if exists "Public update package items" on public.package_items;
drop policy if exists "Public delete package items" on public.package_items;
create policy "Public read package items" on public.package_items for select using (true);
create policy "Public insert package items" on public.package_items for insert with check (true);
create policy "Public update package items" on public.package_items for update using (true) with check (true);
create policy "Public delete package items" on public.package_items for delete using (true);
