-- Product information, promotions and tracking helpers for SRV. OUTFITS.
-- Run once in Supabase SQL Editor.
alter table public.products
  add column if not exists size_chart text not null default '',
  add column if not exists fit_notes text not null default '',
  add column if not exists fabric_details text not null default '',
  add column if not exists care_instructions text not null default '',
  add column if not exists model_info text not null default '',
  add column if not exists video_url text,
  add column if not exists sale_price numeric(12,2),
  add column if not exists sale_ends_at timestamptz;

alter table public.products add column if not exists image_urls text[] not null default '{}';

-- Promo codes are configured by the owner. Public users can only read currently active codes.
create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and char_length(code) between 3 and 30),
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 90)
);
alter table public.promo_codes enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='promo_codes' and policyname='Public can read active promo codes') then
    create policy "Public can read active promo codes" on public.promo_codes
      for select to anon, authenticated using (
        active = true and starts_at <= now() and (ends_at is null or ends_at > now())
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='promo_codes' and policyname='Owners manage promo codes') then
    create policy "Owners manage promo codes" on public.promo_codes
      for all to authenticated
      using (public.current_user_role() in ('owner','admin'))
      with check (public.current_user_role() in ('owner','admin'));
  end if;
end $$;

-- Optional order tracking code; customers can use this with their phone number.
alter table public.orders add column if not exists tracking_code text;
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount_amount numeric(12,2) not null default 0;
alter table public.orders add column if not exists total_amount numeric(12,2);
update public.orders set tracking_code = upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))
where tracking_code is null;
alter table public.orders alter column tracking_code set default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
create unique index if not exists orders_tracking_code_idx on public.orders(tracking_code);

create or replace function public.track_store_order(p_tracking_code text, p_phone text)
returns table(product_name text, quantity integer, status text, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select o.product_name, o.quantity, o.status, o.created_at
  from public.orders o
  where upper(o.tracking_code) = upper(trim(p_tracking_code))
    and regexp_replace(o.customer_phone, '[^0-9]', '', 'g') = regexp_replace(trim(p_phone), '[^0-9]', '', 'g')
  limit 1;
$$;
revoke all on function public.track_store_order(text,text) from public;
grant execute on function public.track_store_order(text,text) to anon, authenticated;


-- Use the current flash-sale price and validate promo codes on the database,
-- so a browser cannot choose its own product price or discount.
create or replace function public.set_order_product_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_product public.products%rowtype;
  promo public.promo_codes%rowtype;
  base_price numeric(12,2);
begin
  select * into chosen_product from public.products
  where id = new.product_id and published = true;
  if not found then raise exception 'This product is no longer available.'; end if;

  base_price := chosen_product.price;
  if chosen_product.sale_price is not null
     and chosen_product.sale_price > 0
     and chosen_product.sale_price < chosen_product.price
     and (chosen_product.sale_ends_at is null or chosen_product.sale_ends_at > now()) then
    base_price := chosen_product.sale_price;
  end if;

  new.product_name := chosen_product.name;
  new.unit_price := base_price;
  new.status := 'pending';
  new.discount_amount := 0;

  if new.coupon_code is not null and trim(new.coupon_code) <> '' then
    select * into promo from public.promo_codes
    where code = upper(trim(new.coupon_code))
      and active = true and starts_at <= now()
      and (ends_at is null or ends_at > now());
    if not found then raise exception 'This promo code is invalid or expired.'; end if;
    if promo.discount_type = 'percent' then
      new.discount_amount := round((base_price * new.quantity) * promo.discount_value / 100, 2);
    else
      new.discount_amount := least(base_price * new.quantity, promo.discount_value);
    end if;
  end if;

  new.total_amount := greatest(0, (base_price * new.quantity) - new.discount_amount);
  return new;
end;
$$;

-- Ensure the order trigger exists and uses the current pricing/promo validation.
drop trigger if exists set_order_product_snapshot_before_insert on public.orders;
create trigger set_order_product_snapshot_before_insert
before insert on public.orders
for each row execute function public.set_order_product_snapshot();

-- Public order submission returns only the new tracking code. This avoids
-- granting customers broad SELECT access to the private orders table.
create or replace function public.submit_store_order(
  p_product_id uuid,
  p_quantity integer,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_coupon_code text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  new_tracking_code text;
begin
  if char_length(trim(p_customer_name)) not between 2 and 80
     or char_length(trim(p_customer_phone)) not between 5 and 20
     or char_length(trim(p_delivery_address)) not between 5 and 500
     or p_quantity not between 1 and 20 then
    raise exception 'Please check the order details and try again.';
  end if;

  insert into public.orders (
    product_id, product_name, unit_price, quantity,
    customer_name, customer_phone, delivery_address, status, coupon_code
  ) values (
    p_product_id, 'Pending product', 0, p_quantity,
    trim(p_customer_name), trim(p_customer_phone), trim(p_delivery_address),
    'pending', nullif(upper(trim(coalesce(p_coupon_code, ''))), '')
  )
  returning tracking_code into new_tracking_code;

  return new_tracking_code;
end;
$$;
revoke all on function public.submit_store_order(uuid,integer,text,text,text,text) from public;
grant execute on function public.submit_store_order(uuid,integer,text,text,text,text) to anon, authenticated;


-- Multi-item cart checkout. Each cart line becomes a normal order row, keeping
-- the existing owner dashboard and order-status workflow compatible.
create or replace function public.submit_store_cart(
  p_items jsonb,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_coupon_code text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  item_product_id uuid;
  item_quantity integer;
  new_tracking_code text;
  tracking_codes text[] := '{}';
  item_count integer := 0;
  coupon_for_line text;
begin
  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30
     or char_length(trim(p_customer_name)) not between 2 and 80
     or char_length(trim(p_customer_phone)) not between 5 and 20
     or char_length(trim(p_delivery_address)) not between 5 and 500 then
    raise exception 'Please check your cart and delivery details.';
  end if;

  for item in select value from jsonb_array_elements(p_items)
  loop
    item_product_id := (item->>'product_id')::uuid;
    item_quantity := (item->>'quantity')::integer;
    if item_quantity not between 1 and 20 then
      raise exception 'Invalid item quantity.';
    end if;
    item_count := item_count + 1;
    if item_count > 30 then raise exception 'Too many different cart items.'; end if;

    coupon_for_line := null;
    if item_count = 1 then
      coupon_for_line := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
    elsif exists (
      select 1 from public.promo_codes
      where code = upper(trim(coalesce(p_coupon_code, '')))
        and discount_type = 'percent' and active = true
        and starts_at <= now() and (ends_at is null or ends_at > now())
    ) then
      coupon_for_line := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
    end if;

    insert into public.orders (
      product_id, product_name, unit_price, quantity,
      customer_name, customer_phone, delivery_address, status, coupon_code
    ) values (
      item_product_id, 'Pending product', 0, item_quantity,
      trim(p_customer_name), trim(p_customer_phone), trim(p_delivery_address),
      'pending', coupon_for_line
    )
    returning tracking_code into new_tracking_code;
    tracking_codes := array_append(tracking_codes, new_tracking_code);
  end loop;

  return array_to_string(tracking_codes, ', ');
end;
$$;
revoke all on function public.submit_store_cart(jsonb,text,text,text,text) from public;
grant execute on function public.submit_store_cart(jsonb,text,text,text,text) to anon, authenticated;
