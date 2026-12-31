begin;
create table public.food_log (
 user_id uuid default auth.uid() references auth.users on delete cascade,
 id uuid default gen_random_uuid(), day date not null,
 kcal integer not null check(kcal between 1 and 9999),
 protein integer not null check(protein between 0 and 999),
 source text check(source in ('tabelle','foto','manuell')),
 portion text check(char_length(portion)<=60),
 primary key(user_id,id)
);
create index on public.food_log(user_id,day);
create table public.food_goals (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 kcal integer not null check(kcal between 1200 and 6000),
 protein integer not null check(protein between 40 and 300)
);
alter table public.food_log enable row level security;
alter table public.food_goals enable row level security;
create policy own on public.food_log to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own on public.food_goals to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on public.food_log,public.food_goals from public,anon,authenticated;
grant select,insert,update,delete on public.food_log,public.food_goals to authenticated;
commit;
