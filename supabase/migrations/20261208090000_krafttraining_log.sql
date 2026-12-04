-- Health Coach · Krafttraining loggen (Entwurf, wartet auf Freigabe der Nutzerin)
-- Nur NEUE Tabellen, keine bestehende Tabelle wird geändert oder gelöscht (rückwärtskompatibel, kein Datenverlust).
-- Bestehende kb_plans, kb_sets und garmin_activities bleiben unverändert.
-- Mehrfaches Ausführen schadet nicht.

-- Übungsbibliothek: Startauswahl liegt im Code (Schlüssel `key`), hier stehen nur DEINE Übungen und deine Änderungen
-- an der Startauswahl (Favorit, ausgeblendet, eigene Notiz). So kann die Startauswahl später wachsen, ohne deine Daten anzufassen.
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text,                                      -- Schlüssel der Startauswahl; null = eigene Übung
  name text not null,
  aliases text[] not null default '{}',
  equipment text not null default 'sonstiges' check (equipment in ('kettlebell', 'langhantel', 'kurzhantel', 'maschine', 'koerper', 'sonstiges')),
  muscles text[] not null default '{}',          -- Muskelgruppen (Schlüssel aus dem Code)
  muscle text,                                   -- frei, älterer Weg
  pair_default boolean not null default false,   -- zwei Kettlebells
  favorite boolean not null default false,
  hidden boolean not null default false,
  note text,
  photo_path text,                               -- optional, späterer Schritt (Speicher)
  created_at timestamptz not null default now()
);
create unique index if not exists exercises_user_name on public.exercises (user_id, lower(name), equipment);
create unique index if not exists exercises_user_key on public.exercises (user_id, key) where key is not null;

-- Vorlagen (Übungen mit Zielsätzen), auch Ziel für den Import
create table if not exists public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  items jsonb not null default '[]',             -- [{ exercise, sets, reps, kg, pair, rest_s }]
  created_at timestamptz not null default now()
);

-- Eine geloggte Einheit. Verknüpfung zu Garmin über garmin_activity_id (kein Fremdschlüssel, Garmin-Daten bleiben unberührt)
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  name text,
  template_id uuid references public.workout_templates (id) on delete set null,
  effort smallint check (effort between 1 and 10),     -- Anstrengung der Einheit
  note text,
  garmin_activity_id bigint,
  link_state text not null default 'keine' check (link_state in ('keine', 'auto', 'vorschlag', 'manuell', 'getrennt')),
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_day on public.workouts (user_id, day desc);
create index if not exists workouts_garmin on public.workouts (user_id, garmin_activity_id);

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise text not null,
  pos smallint not null default 0,               -- Reihenfolge der Übung in der Einheit
  set_no smallint not null,
  weight_kg numeric(5, 1) not null default 0,    -- bei Paar: Gewicht einer Kettlebell
  reps smallint not null default 0,
  pair boolean not null default false,
  rpe smallint check (rpe between 1 and 10),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists workout_sets_workout on public.workout_sets (workout_id, pos, set_no);
create index if not exists workout_sets_user_ex on public.workout_sets (user_id, exercise, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['exercises', 'workout_templates', 'workouts', 'workout_sets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "nur eigene Daten" on public.%I', t);
    execute format(
      'create policy "nur eigene Daten" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
