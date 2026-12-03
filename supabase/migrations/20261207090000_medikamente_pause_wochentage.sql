-- Health Coach · Medikamente und Supplements in den Einstellungen (freigegeben am 3.12.)
--   medications.weekdays      Wochentage der regelmäßigen Einnahme, 1 = Montag … 7 = Sonntag, leer = täglich
--   medications.paused_until  pausiert bis zu diesem Tag, ab dann wieder aktiv; leer = nicht pausiert
-- Nur zwei neue Spalten mit Voreinstellung. Bestehende Zeilen und der Zugriffsschutz bleiben unberührt.
-- Mehrfaches Ausführen schadet nicht.

alter table public.medications add column if not exists weekdays smallint[] not null default '{}';
alter table public.medications add column if not exists paused_until date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'medications_weekdays_check') then
    alter table public.medications add constraint medications_weekdays_check
      check (weekdays <@ array[1,2,3,4,5,6,7]::smallint[]);
  end if;
end $$;

notify pgrst, 'reload schema';
