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
