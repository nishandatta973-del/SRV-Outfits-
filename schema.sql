-- Run in Supabase SQL Editor. No demo products are inserted.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text,
 role text not null default 'customer' check (role in ('customer','owner','admin')),
 created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 category text not null check (category in ('Men''s Outfits','Women''s Outfits')),
 description text not null default '',
 price numeric(12,2) not null check (price >= 0),
 image_url text,
 colors text[] not null default '{}',
 published boolean not null default true,
 created_at timestamptz not null default now()
);
create or replace function public.current_user_role()
returns text language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() $$;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
create policy "Read own profile" on public.profiles for select to authenticated using(id=auth.uid());
create policy "Owners read profiles" on public.profiles for select to authenticated using(public.current_user_role() in ('owner','admin'));
create policy "Public read published products" on public.products for select to anon,authenticated using(published=true);
create policy "Owners manage products" on public.products for all to authenticated using(public.current_user_role() in ('owner','admin')) with check(public.current_user_role() in ('owner','admin'));
-- After first Google sign-in, promote the chosen owner in SQL Editor:
-- insert into public.profiles(id,email,role)
-- select id,email,'owner' from auth.users where email='YOUR_GOOGLE_EMAIL'
-- on conflict(id) do update set role='owner',email=excluded.email;
-- For co-owner use role 'admin'. Never let public users set their own role.


-- Storefront-wide settings such as the changeable brand logo.
create table if not exists public.site_settings (
 key text primary key,
 value text not null,
 updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy "Public can read store settings" on public.site_settings
for select to anon, authenticated using (true);
create policy "Owners can manage store settings" on public.site_settings
for all to authenticated
using (public.current_user_role() in ('owner','admin'))
with check (public.current_user_role() in ('owner','admin'));

-- Public bucket for storefront logo/product imagery.
insert into storage.buckets (id,name,public)
values ('store-assets','store-assets',true)
on conflict (id) do nothing;

create policy "Public can view store assets" on storage.objects
for select to anon, authenticated using (bucket_id='store-assets');
create policy "Owners can upload store assets" on storage.objects
for insert to authenticated with check (
 bucket_id='store-assets' and public.current_user_role() in ('owner','admin')
);
create policy "Owners can update store assets" on storage.objects
for update to authenticated using (
 bucket_id='store-assets' and public.current_user_role() in ('owner','admin')
) with check (
 bucket_id='store-assets' and public.current_user_role() in ('owner','admin')
);
create policy "Owners can delete store assets" on storage.objects
for delete to authenticated using (
 bucket_id='store-assets' and public.current_user_role() in ('owner','admin')
);

-- Customer order requests. Safe to run again: table/index/policies are guarded.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null check (char_length(product_name) between 1 and 160),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 20),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  customer_phone text not null check (char_length(customer_phone) between 5 and 20),
  delivery_address text not null check (char_length(delivery_address) between 5 and 500),
  status text not null default 'pending'
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
alter table public.orders enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='orders' and policyname='Public can submit pending order requests') then
    create policy "Public can submit pending order requests" on public.orders
      for insert to anon, authenticated
      with check (status='pending');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='orders' and policyname='Owners can read orders') then
    create policy "Owners can read orders" on public.orders
      for select to authenticated
      using (public.current_user_role() in ('owner','admin'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='orders' and policyname='Owners can update orders') then
    create policy "Owners can update orders" on public.orders
      for update to authenticated
      using (public.current_user_role() in ('owner','admin'))
      with check (public.current_user_role() in ('owner','admin'));
  end if;
end $$;

-- Always take the product name and price from the published catalogue,
-- rather than trusting values sent by a customer's browser.
create or replace function public.set_order_product_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_product public.products%rowtype;
begin
  select * into chosen_product
  from public.products
  where id = new.product_id and published = true;

  if not found then
    raise exception 'This product is no longer available.';
  end if;

  new.product_name := chosen_product.name;
  new.unit_price := chosen_product.price;
  new.status := 'pending';
  return new;
end;
$$;

drop trigger if exists set_order_product_snapshot_before_insert on public.orders;
create trigger set_order_product_snapshot_before_insert
before insert on public.orders
for each row execute function public.set_order_product_snapshot();
