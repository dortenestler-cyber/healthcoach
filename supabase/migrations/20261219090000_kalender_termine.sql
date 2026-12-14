-- Health Coach · Eigene Termine im Kalender (Konzept kalender-neu, 14.12.2026)
-- Arzt, Reise, Blutabnahme usw.: ein Tag, ein Titel, optional Uhrzeit und Notiz.
-- Neue Tabelle, nichts Bestehendes ändert sich. Zugriffsschutz pro Konto. Mehrfaches Ausführen schadet nicht.

create table if not exists public.kalender_termine (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  titel text not null check (char_length(titel) between 1 and 80),
  time time,
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists kalender_termine_user_day on public.kalender_termine (user_id, day);

alter table public.kalender_termine enable row level security;
drop policy if exists "nur eigene Daten" on public.kalender_termine;
create policy "nur eigene Daten" on public.kalender_termine for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.kalender_termine to authenticated;
grant select, insert, update, delete on public.kalender_termine to service_role;
revoke all on public.kalender_termine from anon;

notify pgrst, 'reload schema';
