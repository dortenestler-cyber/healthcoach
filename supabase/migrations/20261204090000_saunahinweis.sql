-- Health Coach · Saunahinweis am Samstag
-- Schalter je Gerät: sauna_push (an) und sauna_sent_on (einmal am Tag). Die Funktion "push" schickt samstags ab 10 Uhr Ortszeit.
-- Zugriffsschutz gilt wie für die Tabelle. Mehrfaches Ausführen schadet nicht.

alter table public.push_subscriptions add column if not exists sauna_push boolean not null default true;
alter table public.push_subscriptions add column if not exists sauna_sent_on date;

notify pgrst, 'reload schema';
