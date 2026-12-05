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
    and regexp_replace(o.customer_phone, '\\D', '', 'g') = regexp_replace(trim(p_phone), '\\D', '', 'g')
  limit 1;
$$;
revoke all on function public.track_store_order(text,text) from public;
grant execute on function public.track_store_order(text,text) to anon, authenticated;
