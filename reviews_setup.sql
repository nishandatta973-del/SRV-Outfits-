-- Customer reviews for SRV. OUTFITS.
-- Run this file in Supabase SQL Editor. New reviews stay hidden until approved by the store owner.
create table if not exists public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  reviewer_name text not null check (char_length(trim(reviewer_name)) between 2 and 80),
  rating integer not null check (rating between 1 and 5),
  review_text text not null check (char_length(trim(review_text)) between 5 and 1000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists customer_reviews_product_created_idx
  on public.customer_reviews(product_id, created_at desc);

alter table public.customer_reviews enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_reviews'
      and policyname='Public can read approved reviews'
  ) then
    create policy "Public can read approved reviews"
      on public.customer_reviews for select to anon, authenticated
      using (is_approved = true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_reviews'
      and policyname='Public can submit reviews for moderation'
  ) then
    create policy "Public can submit reviews for moderation"
      on public.customer_reviews for insert to anon, authenticated
      with check (is_approved = false);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_reviews'
      and policyname='Owners can manage all reviews'
  ) then
    create policy "Owners can manage all reviews"
      on public.customer_reviews for all to authenticated
      using (public.current_user_role() in ('owner','admin'))
      with check (public.current_user_role() in ('owner','admin'));
  end if;
end $$;
