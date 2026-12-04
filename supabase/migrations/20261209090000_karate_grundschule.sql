-- Health Coach · Karate-Grundschule (Entwurf, wartet auf Freigabe der Nutzerin)
-- Nur eine NEUE Tabelle, keine bestehende Tabelle wird geändert oder gelöscht (rückwärtskompatibel).
-- Geübte Wiederholungen je Technik und Tag. Technik-Kennung gs.<name> aus lib/karate/grundschule.ts,
-- die Stufe (offen · übe ich · sitzt) liegt weiter in karate_progress.
-- Mehrfaches Ausführen schadet nicht.

create table if not exists public.karate_uebung (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_key text not null,
  day date not null,
  reps integer not null default 0 check (reps >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_key, day)
);

alter table public.karate_uebung enable row level security;
drop policy if exists "nur eigene Daten" on public.karate_uebung;
create policy "nur eigene Daten" on public.karate_uebung for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.karate_uebung to authenticated;
revoke all on public.karate_uebung from anon;
