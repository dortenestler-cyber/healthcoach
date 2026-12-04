-- Health Coach · Satztypen im Krafttraining (Aufwärmen, Versagen, Drop), freigegeben von der Nutzerin am 4.12.
-- Rückwärtskompatibel: nur eine neue Spalte mit Standard „normal“. Bestehende Sätze bleiben Arbeitssätze.
-- Aufwärmsätze zählen nicht in Volumen und Muskelbelastung, Drop-Sätze starten keine Pause.
alter table public.workout_sets add column if not exists set_type text not null default 'normal';
alter table public.workout_sets drop constraint if exists workout_sets_set_type_check;
alter table public.workout_sets add constraint workout_sets_set_type_check check (set_type in ('normal', 'warm', 'versagen', 'drop'));
