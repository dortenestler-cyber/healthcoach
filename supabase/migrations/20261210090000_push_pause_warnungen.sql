-- Health Coach · Push: Pausenende, Warnungen, Periode verschoben
-- 1. Drei neue Schalter je Gerät (alle an): pause_push, warn_push, periode_push
-- 2. Tabelle push_geplant: Mitteilungen, die zu einer bestimmten Uhrzeit rausgehen sollen (Pausenende beim Krafttraining).
--    Die App legt beim Abhaken eines Satzes einen Eintrag an, die Funktion "push" verschickt ihn zur Endzeit.
-- 3. Zeitplan alle 10 Sekunden: reines SQL, ruft die Funktion "push" nur auf, wenn ein Eintrag fällig ist.
--    Braucht den Tresor-Eintrag push_cron_secret (ist schon da). Fehlt er, schickt der Zeitplan nichts.
-- Zugriffsschutz pro Konto wie bei den anderen Tabellen. Mehrfaches Ausführen schadet nicht.

alter table public.push_subscriptions add column if not exists pause_push boolean not null default true;
alter table public.push_subscriptions add column if not exists warn_push boolean not null default true;
alter table public.push_subscriptions add column if not exists periode_push boolean not null default true;

create table if not exists public.push_geplant (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  art text not null default 'pause',
  send_at timestamptz not null,
  title text not null default 'Health Coach',
  body text not null default '',
  url text not null default '/',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists push_geplant_faellig on public.push_geplant (send_at) where sent_at is null;

alter table public.push_geplant enable row level security;
drop policy if exists "nur eigene Daten" on public.push_geplant;
create policy "nur eigene Daten" on public.push_geplant for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.push_geplant to authenticated;
grant select, insert, update, delete on public.push_geplant to service_role;
revoke all on public.push_geplant from anon;

select cron.unschedule(jobid) from cron.job where jobname = 'health-coach-push-geplant';
select cron.schedule('health-coach-push-geplant', '10 seconds', $job$
  select net.http_post(
    url := 'https://fkvhuxjsdvssmupewwgl.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s.decrypted_secret),
    body := '{"action":"geplant"}'::jsonb,
    timeout_milliseconds := 30000
  )
  from vault.decrypted_secrets s
  where s.name = 'push_cron_secret'
    and exists (select 1 from public.push_geplant g where g.sent_at is null and g.send_at <= now());
$job$);

notify pgrst, 'reload schema';
