begin;
create schema pilot_private;
revoke all on schema pilot_private from public,anon,authenticated;
create table pilot_private.access (
 owner_id uuid primary key references auth.users on delete cascade,
 fingerprint bytea unique not null, permissions text[] not null,
 expires timestamptz not null, bucket timestamptz, hits int default 0
);
create table pilot_private.receipts (
 owner_id uuid references auth.users on delete cascade,
 request_id uuid, payload_hash bytea not null, created_at timestamptz not null default now(), primary key(owner_id,request_id)
);

-- Client generates 32 random bytes, sends only SHA-256 hex. Empty array revokes.
create function public.pilot_access(scopes text[], verifier text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or scopes is null then raise exception 'denied'; end if;
 if cardinality(scopes)=0 then
   delete from pilot_private.access where owner_id=auth.uid();
   return;
 end if;
 if verifier is null or verifier !~ '^[a-f0-9]{64}$' or
    not scopes <@ array['food.read','food.write','training.read','training.write','weight.read','weight.write']
 then raise exception 'invalid'; end if;
 insert into pilot_private.access(owner_id,fingerprint,permissions,expires)
 values(auth.uid(),decode(verifier,'hex'),scopes,now()+interval '24 hours')
 on conflict(owner_id) do update set fingerprint=excluded.fingerprint,
 permissions=excluded.permissions,expires=excluded.expires;
end $$;
revoke all on function public.pilot_access from public,anon;
grant execute on function public.pilot_access to authenticated;

-- Only the isolated gateway role can submit commands.
create role pilot_gateway nologin;
create function public.pilot_command(verifier text, command jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a pilot_private.access%rowtype;
 op text:=command->>'op';
 rid uuid;
 d date;
 signature bytea:=sha256(convert_to(command::text,'UTF8'));
 prior bytea;
 changed int;
 result jsonb;
 denied constant jsonb:='{"status":"denied"}';
begin
 if verifier is null or verifier !~ '^[a-f0-9]{64}$' then return denied; end if;
 select * into a from pilot_private.access where fingerprint=decode(verifier,'hex') for update;
 if not found or a.expires<=clock_timestamp() then return denied; end if;
 update pilot_private.access set bucket=date_trunc('minute',now()),
 hits=case when bucket=date_trunc('minute',now()) then hits+1 else 1 end
 where owner_id=a.owner_id returning hits into a.hits;
 if a.hits>30 or op is null or not(op=any(a.permissions)) then return denied; end if;
 begin
 if jsonb_typeof(command)<>'object' or length(command::text)>512 or
 not command ?& array['op','id','day'] or jsonb_typeof(command->'day')<>'string'
 then return denied; end if;
 rid:=(command->>'id')::uuid;
 d:=(command->>'day')::date;
 if rid is null or d is null or d::text<>command->>'day' or d not between current_date-14 and current_date+1 then return denied; end if;
 delete from pilot_private.receipts where created_at<now()-interval '30 days';
 select payload_hash into prior from pilot_private.receipts where owner_id=a.owner_id and request_id=rid;
 if found then
   if prior=signature then return '{"status":"received"}'; end if;
   return denied;
 end if;
 if command-array['op','id','day']::text[]='{}' then
 case op
 when 'food.read' then select jsonb_build_object('kcal',sum(kcal),'protein',sum(protein)) into result from public.food_log where user_id=a.owner_id and day=d;
 when 'training.read' then select jsonb_agg(jsonb_build_object('sport',sport,'status',status)) into result from public.planned_sessions where user_id=a.owner_id and day=d;
 when 'weight.read' then select jsonb_agg(jsonb_build_object('day',day,'kg',weight_kg) order by day) into result from public.body_measurements where user_id=a.owner_id and day between greatest(current_date-13,d-13) and d and weight_kg is not null;
 else return denied;
 end case;
 elsif op='food.write' and command-array['op','id','day','kcal','protein']::text[]='{}'
 and jsonb_typeof(command->'kcal')='number' and jsonb_typeof(command->'protein')='number' then
 insert into public.food_log(user_id,day,kcal,protein) values(a.owner_id,d,(command->>'kcal')::int,(command->>'protein')::int);
 elsif op='weight.write' and command-array['op','id','day','kg']::text[]='{}'
 and jsonb_typeof(command->'kg')='number' and (command->>'kg')::numeric between 1 and 999 then
 insert into public.body_measurements(user_id,day,weight_kg) values(a.owner_id,d,(command->>'kg')::numeric)
 on conflict(user_id,day) do update set weight_kg=excluded.weight_kg where public.body_measurements.weight_kg is null;
 get diagnostics changed=row_count;
 if changed=0 then return denied; end if; -- a weight already exists for that day: never overwritten by Carlo
 elsif op='training.write' and command-array['op','id','day','sport']::text[]='{}'
 and command->>'sport' in ('karate','kettlebell','klettern','ausdauer','sonstiges') then
 insert into public.planned_sessions(user_id,day,sport) values(a.owner_id,d,command->>'sport');
 else return denied;
 end if;
 insert into pilot_private.receipts(owner_id,request_id,payload_hash) values(a.owner_id,rid,signature);
 return jsonb_build_object('status','received','data',result);
 exception when others then return denied;
 end;
end $$;
revoke all on function public.pilot_command from public,anon,authenticated;
grant usage on schema public to pilot_gateway;
grant execute on function public.pilot_command to pilot_gateway;

-- Photo opt-in (separate from Carlo access) and atomic daily quota. Owner always auth.uid().
create table pilot_private.photo_optin (owner_id uuid primary key references auth.users on delete cascade, enabled boolean not null);
create table pilot_private.photo_quota (owner_id uuid references auth.users on delete cascade, day date, n int not null default 0, primary key(owner_id,day));
create function public.pilot_photo_optin(allow boolean) returns void language plpgsql security definer set search_path='' as $f$
begin
 if auth.uid() is null or allow is null then raise exception 'denied'; end if;
 insert into pilot_private.photo_optin values(auth.uid(),allow) on conflict(owner_id) do update set enabled=excluded.enabled;
end $f$;
create function public.pilot_photo_charge() returns boolean language plpgsql security definer set search_path='' as $f$
declare used int;
begin
 if auth.uid() is null or not coalesce((select enabled from pilot_private.photo_optin where owner_id=auth.uid()),false) then return false; end if;
 insert into pilot_private.photo_quota values(auth.uid(),current_date,1) on conflict(owner_id,day) do update set n=pilot_private.photo_quota.n+1 returning n into used;
 delete from pilot_private.photo_quota where day<current_date-7;
 return used<=20;
end $f$;
-- Status for the owner's UI after reload: scopes and expiry only, never the verifier.
create function public.pilot_status() returns jsonb language sql security definer set search_path='' as $f$
 select jsonb_build_object(
  'photo',coalesce((select enabled from pilot_private.photo_optin where owner_id=auth.uid()),false),
  'scopes',(select to_jsonb(permissions) from pilot_private.access where owner_id=auth.uid() and expires>now()),
  'expires',(select expires from pilot_private.access where owner_id=auth.uid() and expires>now()))
 where auth.uid() is not null
$f$;
revoke all on function public.pilot_photo_optin, public.pilot_photo_charge, public.pilot_status from public,anon;
grant execute on function public.pilot_photo_optin, public.pilot_photo_charge, public.pilot_status to authenticated;

-- After any restore or incident: invalidate every token and every photo consent (a backup must never revive a
-- consent withdrawn later), keep data and receipts. New consent is required afterwards.
create function pilot_private.after_restore() returns void language sql security definer set search_path='' as $f$
 delete from pilot_private.access;
 delete from pilot_private.photo_optin;
 delete from pilot_private.photo_quota;
$f$;
revoke all on function pilot_private.after_restore from public,anon,authenticated;
commit;
