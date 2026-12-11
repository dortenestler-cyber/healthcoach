-- Health Coach · Kombi-Übungen (Entwurf, wartet auf Freigabe der Nutzerin)
-- Rückwärtskompatibel: nur eine neue, leere Spalte. Bestehende Übungen bleiben unberührt.
-- technik = Kennung einer Technik der Karate-Grundschule (z. B. gs.gyaku-zuki), null = normale Übung.
alter table public.exercises add column if not exists technik text;
