-- Drop old auth policies, then remove user_id, then open public access
-- Run all of this in Supabase SQL Editor

-- Products policies (auth-era)
drop policy if exists "Users can view own products" on public.products;
drop policy if exists "Users can insert own products" on public.products;
drop policy if exists "Users can update own products" on public.products;
drop policy if exists "Users can delete own products" on public.products;

-- Packages policies (auth-era)
drop policy if exists "Users can view own packages" on public.packages;
drop policy if exists "Users can insert own packages" on public.packages;
drop policy if exists "Users can update own packages" on public.packages;
drop policy if exists "Users can delete own packages" on public.packages;

-- Package items policies (auth-era)
drop policy if exists "Users can view own package items" on public.package_items;
drop policy if exists "Users can insert own package items" on public.package_items;
drop policy if exists "Users can update own package items" on public.package_items;
drop policy if exists "Users can delete own package items" on public.package_items;

-- Also drop public policies if they already exist (so re-run is safe)
drop policy if exists "Public read products" on public.products;
drop policy if exists "Public insert products" on public.products;
drop policy if exists "Public update products" on public.products;
drop policy if exists "Public delete products" on public.products;
drop policy if exists "Public read packages" on public.packages;
drop policy if exists "Public insert packages" on public.packages;
drop policy if exists "Public update packages" on public.packages;
drop policy if exists "Public delete packages" on public.packages;
drop policy if exists "Public read package items" on public.package_items;
drop policy if exists "Public insert package items" on public.package_items;
drop policy if exists "Public update package items" on public.package_items;
drop policy if exists "Public delete package items" on public.package_items;

-- Now drop the columns
alter table public.products drop column if exists user_id;
alter table public.packages drop column if exists user_id;

-- Recreate open policies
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

-- Ensure grants
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.packages to anon, authenticated;
grant select, insert, update, delete on public.package_items to anon, authenticated;
