-- Gerät „Kabel“ für Übungen erlauben (neben Maschine, Kettlebell usw.). Ändert nur die Prüfregel, keine Daten.
alter table public.exercises drop constraint if exists exercises_equipment_check;
alter table public.exercises add constraint exercises_equipment_check
  check (equipment in ('kettlebell', 'langhantel', 'kurzhantel', 'maschine', 'kabel', 'koerper', 'sonstiges'));
