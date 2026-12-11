-- Health Coach · Getränke: Erinnerung mittags
-- Zwei neue Spalten je Gerät: Schalter drink_mid_push (an) und drink_mid_sent_on (Tag der letzten Prüfung, höchstens eine Mitteilung am Tag).
-- Die Funktion "push" prüft ab 13 Uhr Ortszeit, ob weniger als die Hälfte des Tagesziels getrunken ist.
-- Mehrfaches Ausführen schadet nicht.

alter table public.push_subscriptions add column if not exists drink_mid_push boolean not null default true;
alter table public.push_subscriptions add column if not exists drink_mid_sent_on date;
