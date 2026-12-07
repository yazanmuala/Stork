-- Track where an order came from and whether it is a shop preview/test order.
-- Run after add-dropshipping.sql / add-order-shipping-calendar.sql

alter table public.orders
  add column if not exists source text not null default 'admin'
    check (source in ('shop', 'admin'));

alter table public.orders
  add column if not exists is_preview boolean not null default false;

-- Existing rows stay source=admin, is_preview=false via defaults.
create index if not exists orders_source_idx on public.orders (source);
create index if not exists orders_is_preview_idx on public.orders (is_preview)
  where is_preview = true;
