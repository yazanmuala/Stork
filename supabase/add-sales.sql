-- Sales log: how many packages sold
-- Run in Supabase SQL Editor

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  sold_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists sales_package_id_idx on public.sales (package_id);
create index if not exists sales_sold_at_idx on public.sales (sold_at desc);

alter table public.sales enable row level security;

drop policy if exists "Public read sales" on public.sales;
drop policy if exists "Public insert sales" on public.sales;
drop policy if exists "Public update sales" on public.sales;
drop policy if exists "Public delete sales" on public.sales;

create policy "Public read sales" on public.sales for select using (true);
create policy "Public insert sales" on public.sales for insert with check (true);
create policy "Public update sales" on public.sales for update using (true) with check (true);
create policy "Public delete sales" on public.sales for delete using (true);

grant select, insert, update, delete on public.sales to anon, authenticated;
