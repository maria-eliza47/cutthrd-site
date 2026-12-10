-- ============================================================================
-- CUTTHRD® — Activare secțiune Events în Supabase (târguri, pop-ups, video/foto)
-- Rulează acest script o singură dată în Supabase -> SQL Editor -> Run.
-- ============================================================================

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date text not null,
  location text not null default '',
  status text not null default 'upcoming' check (status in ('upcoming', 'past')),
  description text not null default '',
  media jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.events to anon, authenticated;
grant select, insert, update, delete on public.events to authenticated;

drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events for select using (true);

drop policy if exists "Admin write events" on public.events;
create policy "Admin write events" on public.events for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

notify pgrst, 'reload schema';
