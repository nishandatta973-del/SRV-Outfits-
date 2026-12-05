-- Newsletter email signups for SRV. OUTFITS
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254),
  created_at timestamptz not null default now()
);
alter table public.newsletter_subscribers enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='newsletter_subscribers' and policyname='Public can subscribe to newsletter') then
    create policy "Public can subscribe to newsletter" on public.newsletter_subscribers
      for insert to anon, authenticated with check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='newsletter_subscribers' and policyname='Owners can read newsletter subscribers') then
    create policy "Owners can read newsletter subscribers" on public.newsletter_subscribers
      for select to authenticated using (public.current_user_role() in ('owner','admin'));
  end if;
end $$;
