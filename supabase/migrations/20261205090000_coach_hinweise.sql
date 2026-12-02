-- Health Coach · Coach-Hinweise speichern
-- Jeder Hinweis, den der Coach per Mitteilung schickt (Training, Sauna, Abend, Koffein, Gesundheit), steht zusätzlich hier.
-- Die App zeigt ihn als Karte auf Heute und, bei Gesundheitsthemen, oben in Gesundheit.
-- Neue Tabelle, bestehende Daten bleiben unberührt. Zugriffsschutz pro Konto. Mehrfaches Ausführen schadet nicht.

create table if not exists public.coach_hinweise (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  schluessel text not null,                      -- z. B. sauna:2026-12-05, verhindert doppelte Hinweise
  art text not null,                             -- training, sauna, abend, koffein, infekt
  bereich text not null default 'heute' check (bereich in ('heute', 'gesundheit')), -- gesundheit = auch oben in Gesundheit
  wichtigkeit integer not null default 3,        -- 1 = am wichtigsten
  titel text not null,
  text text not null,
  ursache jsonb,                                 -- { wert, ueblich, empfehlung, warnung, kurve: [..], link }
  erstellt_am timestamptz not null default now(),
  gueltig_bis timestamptz not null,
  gelesen_am timestamptz,
  erledigt_am timestamptz,
  unique (user_id, schluessel)
);

create index if not exists coach_hinweise_offen on public.coach_hinweise (user_id, erstellt_am desc);

alter table public.coach_hinweise enable row level security;
drop policy if exists "nur eigene Daten" on public.coach_hinweise;
create policy "nur eigene Daten" on public.coach_hinweise for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.coach_hinweise to authenticated;
grant select, insert, update, delete on public.coach_hinweise to service_role;
revoke all on public.coach_hinweise from anon;

notify pgrst, 'reload schema';
