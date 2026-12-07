-- Allow 3 decimal places for Jordanian Dinar (fils)
alter table public.products
  alter column cost type numeric(12, 3);
