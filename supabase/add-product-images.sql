-- Add product images (Supabase Storage + image_url column)
-- Run in Supabase SQL Editor

alter table public.products
  add column if not exists image_url text;

-- Public bucket for product photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies (anon-friendly, matches no-login app)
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
