-- SRV. OUTFITS: one-time setup for customer order requests.
-- Run this whole file in Supabase SQL Editor. Safe to run again.

create extension if not exists pgcrypto;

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
      for insert to anon, authenticated with check (status='pending');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='orders' and policyname='Owners can read orders') then
    create policy "Owners can read orders" on public.orders
      for select to authenticated using (public.current_user_role() in ('owner','admin'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='orders' and policyname='Owners can update orders') then
    create policy "Owners can update orders" on public.orders
      for update to authenticated
      using (public.current_user_role() in ('owner','admin'))
      with check (public.current_user_role() in ('owner','admin'));
  end if;
end $$;

create or replace function public.set_order_product_snapshot()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  chosen_product public.products%rowtype;
begin
  select * into chosen_product from public.products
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
