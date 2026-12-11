-- Training nachbearbeiten: abgehakte Karate-Einträge der Vorlage werden mit der Einheit gespeichert,
-- damit sie nachträglich korrigiert werden können. Liste von { ref, name, reps } (Wiederholungen insgesamt).
alter table public.workouts add column if not exists karate jsonb;
