-- Health Coach · Journal: „Nein“ speichern (Konzept journal-bevel, 22.12.2026)
-- Neue Spalte, nichts Bestehendes ändert sich: {"sauna": true, "alkohol": false}.
-- true = Ja, false = ausdrückliches Nein, fehlender Schlüssel = nicht beantwortet.
-- `influences` bleibt als Ja-Liste. Alte Tage haben {} und gelten wie bisher. Mehrfaches Ausführen schadet nicht.

alter table public.diary_entries
  add column if not exists habit_answers jsonb not null default '{}'::jsonb;
