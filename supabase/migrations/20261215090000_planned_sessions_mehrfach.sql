-- Health Coach: mehrere geplante Einheiten je Tag und Sportart (Trainingsseite neu, Wunsch der Nutzerin).
-- Die Eindeutigkeit (Konto, Tag, Sportart, Herkunft) fällt weg. Sonst ändert sich nichts.
-- Zugriffsschutz (Row Level Security) bleibt unverändert.
alter table public.planned_sessions drop constraint if exists planned_sessions_user_id_day_sport_source_key;
