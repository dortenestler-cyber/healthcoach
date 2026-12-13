-- Health Coach · Gedächtnis des Coachs (Konzept coach-gedaechtnis, 13.12.2026)
-- Was sich der Coach merkt: Muster aus deinen Daten, deine Reaktionen auf Hinweise, Versuche und Sätze von dir.
-- Neue Tabelle, dazu eine Spalte in coach_hinweise. Bestehende Daten bleiben unberührt. Zugriffsschutz pro Konto.
-- Mehrfaches Ausführen schadet nicht.

create table if not exists public.coach_gedaechtnis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  art text not null check (art in ('muster', 'reaktion', 'versuch', 'von_dir')),
  schluessel text not null,                          -- z. B. alkohol:hrv (Muster), Zeitstempel (von_dir)
  text text not null,
  grundlage text,                                    -- z. B. „Grundlage 7 Nächte mit, 22 ohne“
  status text not null default 'aktiv' check (status in ('aktiv', 'ruhend', 'abgelehnt')),
  ruhe_bis date,                                     -- bei „Stimmt nicht“: bis dahin kommt der Zusammenhang nicht mehr vor
  seit date not null default current_date,
  bestaetigt_am timestamptz,
  aktualisiert_am timestamptz not null default now(),
  unique (user_id, art, schluessel)
);

create index if not exists coach_gedaechtnis_user on public.coach_gedaechtnis (user_id, art, aktualisiert_am desc);

alter table public.coach_gedaechtnis enable row level security;
drop policy if exists "nur eigene Daten" on public.coach_gedaechtnis;
create policy "nur eigene Daten" on public.coach_gedaechtnis for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.coach_gedaechtnis to authenticated;
grant select, insert, update, delete on public.coach_gedaechtnis to service_role;
revoke all on public.coach_gedaechtnis from anon;

-- Rückmeldung zu einem Hinweis (Ok, Stimmt nicht, Später)
alter table public.coach_hinweise add column if not exists reaktion text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'coach_hinweise_reaktion_check') then
    alter table public.coach_hinweise add constraint coach_hinweise_reaktion_check check (reaktion is null or reaktion in ('ok', 'stimmt_nicht', 'spaeter'));
  end if;
end $$;

notify pgrst, 'reload schema';
