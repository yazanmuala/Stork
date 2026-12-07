-- Ship-to-customer date + short location for calendar planning
-- Run in Supabase SQL Editor

alter table public.orders
  add column if not exists send_on date;

alter table public.orders
  add column if not exists location text;

create index if not exists orders_send_on_idx on public.orders (send_on);
