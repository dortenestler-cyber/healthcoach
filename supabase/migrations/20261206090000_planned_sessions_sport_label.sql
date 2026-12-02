-- Health Coach · Eigener Sportname bei erfassten Einheiten (Einträge schlanker, Paket C, freigegeben am 2.12.)
--   planned_sessions.sport_label  eigener Name, z. B. Yoga oder Tennis; die Sportart bleibt „sonstiges“ (Katalog lib/sportKatalog.ts)
-- Nur eine neue, leere Spalte. Bestehende Zeilen und der Zugriffsschutz bleiben unberührt.
-- Mehrfaches Ausführen schadet nicht.

alter table public.planned_sessions add column if not exists sport_label text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'planned_sessions_sport_label_check') then
    alter table public.planned_sessions add constraint planned_sessions_sport_label_check
      check (sport_label is null or char_length(sport_label) <= 40);
  end if;
end $$;

-- PostgREST lädt das Schema neu, damit die App die Spalte sofort findet
notify pgrst, 'reload schema';
