-- Lock all admin data to authenticated users only.
-- Public anon key can no longer read/write business data via PostgREST.
-- Keep product-images publicly readable (URLs in the app); writes require auth.
-- Run in Supabase SQL Editor after your existing schema migrations.

-- ---------- Table grants ----------
revoke all on public.products from anon;
revoke all on public.packages from anon;
revoke all on public.package_items from anon;
revoke all on public.sales from anon;
revoke all on public.suppliers from anon;
revoke all on public.orders from anon;
revoke all on public.order_items from anon;
revoke all on public.product_images from anon;

grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.packages to authenticated;
grant select, insert, update, delete on public.package_items to authenticated;
grant select, insert, update, delete on public.sales to authenticated;
grant select, insert, update, delete on public.suppliers to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;
grant select, insert, update, delete on public.product_images to authenticated;

-- ---------- Drop open policies ----------
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'products', 'packages', 'package_items', 'sales',
        'suppliers', 'orders', 'order_items', 'product_images'
      )
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      r.policyname, r.schemaname, r.tablename
    );
  end loop;
end $$;

-- ---------- Authenticated-only policies ----------
create policy "Auth read products" on public.products
  for select to authenticated using (true);
create policy "Auth insert products" on public.products
  for insert to authenticated with check (true);
create policy "Auth update products" on public.products
  for update to authenticated using (true) with check (true);
create policy "Auth delete products" on public.products
  for delete to authenticated using (true);

create policy "Auth read packages" on public.packages
  for select to authenticated using (true);
create policy "Auth insert packages" on public.packages
  for insert to authenticated with check (true);
create policy "Auth update packages" on public.packages
  for update to authenticated using (true) with check (true);
create policy "Auth delete packages" on public.packages
  for delete to authenticated using (true);

create policy "Auth read package items" on public.package_items
  for select to authenticated using (true);
create policy "Auth insert package items" on public.package_items
  for insert to authenticated with check (true);
create policy "Auth update package items" on public.package_items
  for update to authenticated using (true) with check (true);
create policy "Auth delete package items" on public.package_items
  for delete to authenticated using (true);

create policy "Auth read sales" on public.sales
  for select to authenticated using (true);
create policy "Auth insert sales" on public.sales
  for insert to authenticated with check (true);
create policy "Auth update sales" on public.sales
  for update to authenticated using (true) with check (true);
create policy "Auth delete sales" on public.sales
  for delete to authenticated using (true);

create policy "Auth read suppliers" on public.suppliers
  for select to authenticated using (true);
create policy "Auth insert suppliers" on public.suppliers
  for insert to authenticated with check (true);
create policy "Auth update suppliers" on public.suppliers
  for update to authenticated using (true) with check (true);
create policy "Auth delete suppliers" on public.suppliers
  for delete to authenticated using (true);

create policy "Auth read orders" on public.orders
  for select to authenticated using (true);
create policy "Auth insert orders" on public.orders
  for insert to authenticated with check (true);
create policy "Auth update orders" on public.orders
  for update to authenticated using (true) with check (true);
create policy "Auth delete orders" on public.orders
  for delete to authenticated using (true);

create policy "Auth read order items" on public.order_items
  for select to authenticated using (true);
create policy "Auth insert order items" on public.order_items
  for insert to authenticated with check (true);
create policy "Auth update order items" on public.order_items
  for update to authenticated using (true) with check (true);
create policy "Auth delete order items" on public.order_items
  for delete to authenticated using (true);

create policy "Auth read product_images" on public.product_images
  for select to authenticated using (true);
create policy "Auth insert product_images" on public.product_images
  for insert to authenticated with check (true);
create policy "Auth update product_images" on public.product_images
  for update to authenticated using (true) with check (true);
create policy "Auth delete product_images" on public.product_images
  for delete to authenticated using (true);

-- ---------- Storage: public read, authenticated write ----------
drop policy if exists "Public read product images" on storage.objects;
drop policy if exists "Public upload product images" on storage.objects;
drop policy if exists "Public update product images" on storage.objects;
drop policy if exists "Public delete product images" on storage.objects;
drop policy if exists "Auth upload product images" on storage.objects;
drop policy if exists "Auth update product images" on storage.objects;
drop policy if exists "Auth delete product images" on storage.objects;

create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Auth upload product images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images');

create policy "Auth update product images"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

create policy "Auth delete product images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images');
