-- Health Coach · Supersätze im Krafttraining (Entwurf, wartet auf Freigabe der Nutzerin)
-- Rückwärtskompatibel: nur eine neue, leere Spalte. Bestehende Zeilen und Garmin-Verknüpfung bleiben unberührt.
-- grp = Nummer des Supersatzes in dieser Einheit (null = einzelne Übung). Die Reihenfolge steht schon in `pos`.
-- In Vorlagen steht die Gruppe als Feld `group` in `items` (jsonb), dafür ist keine Änderung nötig.
alter table public.workout_sets add column if not exists grp smallint;
