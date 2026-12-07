-- Allow order lines to be a package OR a product (for admin calendar entries)
-- Run in Supabase SQL Editor after add-dropshipping.sql

alter table public.order_items
  alter column package_id drop not null;

alter table public.order_items
  add column if not exists product_id uuid references public.products (id) on delete restrict;

-- Exactly one of package_id / product_id
alter table public.order_items
  drop constraint if exists order_items_package_or_product_chk;

alter table public.order_items
  add constraint order_items_package_or_product_chk
  check (
    (package_id is not null and product_id is null)
    or (package_id is null and product_id is not null)
  );

create index if not exists order_items_product_id_idx on public.order_items (product_id);
