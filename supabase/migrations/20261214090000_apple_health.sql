-- Health Coach · Daten aus Apple Health (Kurzbefehl)
-- Nur zwei NEUE, leere Spalten: Zeitpunkt, an dem ein Wert aus Apple Health kam.
-- Damit erkennt die Funktion health-import, ob eine Zeile von Garmin oder von Apple Health stammt.
alter table public.garmin_daily add column if not exists apple_at timestamptz;
alter table public.garmin_activities add column if not exists apple_at timestamptz;
