-- Multiple images per product
-- Run in Supabase SQL Editor

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists product_images_product_id_idx
  on public.product_images (product_id, sort_order);

alter table public.product_images enable row level security;

drop policy if exists "Public read product_images" on public.product_images;
drop policy if exists "Public insert product_images" on public.product_images;
drop policy if exists "Public update product_images" on public.product_images;
drop policy if exists "Public delete product_images" on public.product_images;

create policy "Public read product_images"
  on public.product_images for select using (true);
create policy "Public insert product_images"
  on public.product_images for insert with check (true);
create policy "Public update product_images"
  on public.product_images for update using (true) with check (true);
create policy "Public delete product_images"
  on public.product_images for delete using (true);

grant select, insert, update, delete on public.product_images to anon, authenticated;

-- Migrate existing single image_url rows into product_images (once)
insert into public.product_images (product_id, url, sort_order)
select p.id, p.image_url, 0
from public.products p
where p.image_url is not null
  and not exists (
    select 1 from public.product_images pi where pi.product_id = p.id
  );
