-- Lemuria Live safety. DRAFT, applied nowhere. Forward only: comes after 20261222030000_lemuria_live and
-- 20261226050000_lemuria_live_skysea_scene. Nothing is dropped, no row is changed, live_switch is not touched.
begin;

do $$ begin
 if to_regclass('playground_private.live_switch') is null or to_regprocedure('playground_private.live_scene(text)') is null then
  raise exception 'Lemuria Live safety needs the lemuria_live and lemuria_live_skysea_scene migrations first';
 end if;
end $$;

alter table playground_private.live_people add column reach text not null default 'friends' check(reach in ('friends','everyone','quiet'));
-- Blocks made in Live. `person` is the only name the blocker's game gets for the other account.
create table playground_private.live_blocked (
 uid uuid not null references auth.users(id) on delete cascade, target uuid not null references auth.users(id) on delete cascade,
 person uuid not null default gen_random_uuid(), name text not null, primary key(uid,target), unique(uid,person)
);
-- Beside social_reports (shared with the rest of Playground and left as it is), which loses a row when either account goes.
create table playground_private.live_report_notes (
 id uuid primary key default gen_random_uuid(),
 reporter uuid references auth.users(id) on delete set null, target uuid references auth.users(id) on delete set null,
 reporter_mark text not null, target_mark text not null,
 room text not null, world_title text not null, target_name text not null, reason text not null, messages jsonb not null,
 created_at timestamptz not null default clock_timestamp()
);
do $$ declare n text; begin
 foreach n in array array['live_blocked','live_report_notes'] loop
  execute format('alter table playground_private.%I enable row level security',n);
  execute format('revoke all on playground_private.%I from public,anon,authenticated',n);
  execute format('grant select,insert,update,delete on playground_private.%I to service_role',n);
 end loop;
end $$;

-- Skysea calls, Lyra looks and dream deeds describe the traveller, not another physical scene.
create or replace function playground_private.live_scene(p text) returns text
language sql immutable strict security invoker set search_path='' as $$
 select case when p ~ '^skysea:(lamps|bell|meadow|gallop|herd|gate|shell|dawn):[0-9a-f]{1,4}$' then 'skysea'
  when p ~ '^(lyra|infinite-dream):[a-z0-9-]+(:|$)' then split_part(p,':',1)||':'||split_part(p,':',2)
  else p end
$$;

-- ---- Names: one alphabet; reserved words also plural and with digits or marks standing in for letters ----
create function playground_private.live_name_ok(p text) returns boolean language sql immutable strict security invoker set search_path='' as $$
 select ((normalize($1,nfkc) ~ '[A-Za-z\u00AA\u00BA\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02AF\u1D00-\u1DBF\u1E00-\u1EFF\u2C60-\u2C7F\uA720-\uA7FF\uAB30-\uAB6F]')::int
  + (normalize($1,nfkc) ~ '[\u0370-\u03FF\u1F00-\u1FFF]')::int
  + (normalize($1,nfkc) ~ '[\u0400-\u052F\u1C80-\u1C8F\u2DE0-\u2DFF\uA640-\uA69F]')::int
  + (normalize($1,nfkc) ~ '[\u0530-\u058F]')::int
  + (normalize($1,nfkc) ~ '[\u0591-\u05FF]')::int
  + (normalize($1,nfkc) ~ '[\u0600-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFE]')::int
  + (normalize($1,nfkc) ~ '[\u0700-\u074F]')::int
  + (normalize($1,nfkc) ~ '[\u0780-\u07BF]')::int
  + (normalize($1,nfkc) ~ '[\u07C0-\u07FF]')::int
  + (normalize($1,nfkc) ~ '[\u0900-\u097F]')::int
  + (normalize($1,nfkc) ~ '[\u0980-\u09FF]')::int
  + (normalize($1,nfkc) ~ '[\u0A00-\u0A7F]')::int
  + (normalize($1,nfkc) ~ '[\u0A80-\u0AFF]')::int
  + (normalize($1,nfkc) ~ '[\u0B00-\u0B7F]')::int
  + (normalize($1,nfkc) ~ '[\u0B80-\u0BFF]')::int
  + (normalize($1,nfkc) ~ '[\u0C00-\u0C7F]')::int
  + (normalize($1,nfkc) ~ '[\u0C80-\u0CFF]')::int
  + (normalize($1,nfkc) ~ '[\u0D00-\u0D7F]')::int
  + (normalize($1,nfkc) ~ '[\u0D80-\u0DFF]')::int
  + (normalize($1,nfkc) ~ '[\u0E00-\u0E7F]')::int
  + (normalize($1,nfkc) ~ '[\u0E80-\u0EFF]')::int
  + (normalize($1,nfkc) ~ '[\u0F00-\u0FFF]')::int
  + (normalize($1,nfkc) ~ '[\u1000-\u109F]')::int
  + (normalize($1,nfkc) ~ '[\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]')::int
  + (normalize($1,nfkc) ~ '[\u1200-\u139F\u2D80-\u2DDF]')::int
  + (normalize($1,nfkc) ~ '[\u13A0-\u13FF\uAB70-\uABBF]')::int
  + (normalize($1,nfkc) ~ '[\u1400-\u167F]')::int
  + (normalize($1,nfkc) ~ '[\u1780-\u17FF]')::int
  + (normalize($1,nfkc) ~ '[\u1800-\u18AF]')::int
  + (normalize($1,nfkc) ~ '[\u2D30-\u2D7F]')::int
  + (normalize($1,nfkc) ~ '[\u1100-\u11FF\u2E80-\u2FDF\u3005-\u3007\u3040-\u30FF\u3100-\u31BF\u31F0-\u31FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7FF\uF900-\uFAFF\U00020000-\U0003FFFF]')::int) <= 1
  -- Accents and invisible characters are taken off before looking for a reserved word.
  and lower(regexp_replace(normalize(normalize($1,nfkc),nfd),'[\u0300-\u036F\u00AD\u200B-\u200F\u2060\uFEFF]','','g'))
   !~ '(^|[^a-z])([a4]d(m|rn)[il1!|]n|(m|rn)[o0]d[e3]r[a4][t7][o0]r|[o0]ff[il1!|]c[il1!|][a4][l1|i]|[s5$]y[s5$][t7][e3](m|rn))[s5$]?([^a-z]|$)'
$$;
-- Who may call, write privately or talk nearby: the same rule as the room server. Friends always; others only if the person chose everyone.
create function playground_private.live_reaches(a uuid,b uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select playground_private.live_friends($1,$2) or exists(select 1 from playground_private.live_people where uid=$2 and reach='everyone')
$$;
-- The report's own copy. It stays when either account is deleted: the mark is a hash of the account id, not the id.
create function playground_private.live_report_note(p_reporter uuid,p_target uuid,p_world uuid,p_reason text) returns void language sql volatile security invoker set search_path='' as $$
 insert into playground_private.live_report_notes(reporter,target,reporter_mark,target_mark,room,world_title,target_name,reason,messages)
 select p_reporter,p_target,encode(sha256(convert_to(p_reporter::text,'UTF8')),'hex'),encode(sha256(convert_to(p_target::text,'UTF8')),'hex'),'live:'||w.id,w.title,o.name,p_reason,
  (select coalesce(jsonb_agg(jsonb_build_object('at',e.at,'scope',e.body->>'scope','text',e.body->>'text') order by e.id),'[]') from (
    select v.id,v.at,v.body from playground_private.live_events v where v.world=p_world and v.kind='chat' and v.sender=p_target and p_reporter=any(v.recipients) and v.at>clock_timestamp()-interval '10 minutes' order by v.id desc limit 10) e)
 from playground_private.live_worlds w join playground_private.live_members o on o.world=w.id and o.uid=p_target where w.id=p_world
$$;

-- The SKYSEA version of live_action with only the safety lines changed.
create or replace function playground_private.live_action(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp();
 me playground_private.live_people%rowtype; w playground_private.live_worlds%rowtype; m playground_private.live_members%rowtype;
 p playground_private.live_presence%rowtype; q playground_private.live_presence%rowtype; c playground_private.live_calls%rowtype; i playground_private.live_invites%rowtype; k playground_private.live_steps%rowtype; pc record;
 other uuid; txt text; scope text; ids uuid[]; dt double precision; dist double precision; lim double precision; nx double precision; ny double precision; nz double precision;
 since bigint; peers jsonb; events jsonb; cur bigint; call jsonb; ice jsonb; n integer; full_list boolean; travelled boolean; out jsonb; exp text;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if not coalesce((select open from playground_private.live_switch),false) then raise exception 'Playing together is not open yet';end if;
 if p_action is null or p_action not in ('home','prefs','create','enter','sync','leave','close','say','signal','voice','call','answer','hangup','invite','decline','befriend','block','report','remove','tend','step','place','take','guide','unblock')
  or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>(case when p_action='signal' then 20000 else 2048 end) then raise exception 'Invalid request';end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 select * into me from playground_private.live_people where uid=u;
 if not found then
  -- A first name is neutral: a profile name or email is never published without the person choosing it.
  insert into playground_private.live_people(uid,name) values(u,'Traveller '||upper(left(replace(gen_random_uuid()::text,'-',''),4))) on conflict(uid) do nothing;
  select * into me from playground_private.live_people where uid=u;
 end if;

 -- ---- Outside a world ----
 if p_action in ('prefs','create','invite','befriend') then
  update playground_private.live_people set last_write=t where uid=u and (last_write is null or last_write<t-interval '500 milliseconds');
  if not found then raise exception 'Slow down';end if;
 end if;
 if p_action='prefs' then
  if p_data ? 'name' then
   txt:=playground_private.live_name(p_data->>'name');
   if txt is null or txt ~ '@' or not playground_private.live_name_ok(txt) then raise exception 'Choose another name';end if;
   update playground_private.live_people set name=txt where uid=u;
  end if;
  if p_data ? 'reach' and coalesce(p_data->>'reach','') not in ('friends','everyone','quiet') then raise exception 'Invalid request';end if;
  update playground_private.live_people set show_online=coalesce((p_data->>'showOnline')::boolean,show_online),allow_join=coalesce((p_data->>'allowJoin')::boolean,allow_join),allow_invites=coalesce((p_data->>'allowInvites')::boolean,allow_invites),reach=coalesce(p_data->>'reach',reach) where uid=u returning * into me;
  p_action:='home';
 elsif p_action='unblock' then
  delete from playground_private.social_blocks where owner=u and target in(select b.target from playground_private.live_blocked b where b.uid=u and b.person=(p_data->>'person')::uuid);
  delete from playground_private.live_blocked where uid=u and person=(p_data->>'person')::uuid;
  p_action:='home';
 elsif p_action='decline' then
  update playground_private.live_invites set state='declined' where id=(p_data->>'invite')::uuid and target=u and state='open';
  p_action:='home';
 end if;
 if p_action='home' then
  -- Every open game asks this every 15 seconds, so nothing outlives its use while anyone is about; live_purge() covers the rest.
  delete from playground_private.live_events where id in (select e.id from playground_private.live_events e where e.at<t-interval '10 minutes' or (e.kind='signal' and e.at<t-interval '30 seconds') order by e.id limit 500 for update skip locked);
  return jsonb_build_object('me',jsonb_build_object('name',me.name,'showOnline',me.show_online,'allowJoin',me.allow_join,'allowInvites',me.allow_invites,'reach',me.reach),
   'blocked',(select coalesce(jsonb_agg(jsonb_build_object('person',b.person,'name',b.name) order by b.name,b.person),'[]') from playground_private.live_blocked b where b.uid=u and exists(select 1 from playground_private.social_blocks s where s.owner=u and s.target=b.target)),
   'friends',(select coalesce(jsonb_agg(to_jsonb(f) order by f.online desc,f.name),'[]') from (
     select ct.id as contact,coalesce(lp.name,'Traveller') as name,ct.state,ct.requester=u as outgoing,coalesce(o.online,false) as online,o.place,o.title,coalesce(o.joinable,false) as joinable,case when o.joinable then o.world end as world
     from playground_private.connect_contacts ct cross join lateral (select case when ct.a=u then ct.b else ct.a end as id) x left join playground_private.live_people lp on lp.uid=x.id
     left join lateral (select true as online,pr.place,wo.title,wo.id as world,(lp.allow_join and wo.closed_at is null and (wo.kind='public' or (wo.kind='friends' and playground_private.live_friends(u,wo.owner)) or exists(select 1 from playground_private.live_members mm where mm.world=wo.id and mm.uid=u and not mm.removed))) as joinable
       from playground_private.live_presence pr join playground_private.live_worlds wo on wo.id=pr.world where pr.uid=x.id and ct.state='accepted' and lp.show_online and playground_private.live_present(pr,t)) o on true
     where u in(ct.a,ct.b) and not playground_private.social_blocked(ct.a,ct.b) limit 100) f),
   'invites',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'from',lp.name,'title',wo.title,'at',extract(epoch from v.created_at)*1000) order by v.created_at desc),'[]') from playground_private.live_invites v join playground_private.live_worlds wo on wo.id=v.world join playground_private.live_people lp on lp.uid=v.sender
     where v.target=u and v.state='open' and v.created_at>t-interval '15 minutes' and wo.closed_at is null and playground_private.live_friends(u,v.sender)),
   'worlds',(select coalesce(jsonb_agg(to_jsonb(z) order by z.used desc),'[]') from (select wo.id,wo.title,wo.kind,wo.guided,wo.owner is not distinct from u as host,extract(epoch from coalesce(mm.used_at,wo.used_at))*1000 as used,(select count(*) from playground_private.live_presence pr where pr.world=wo.id and playground_private.live_present(pr,t)) as here
     from playground_private.live_worlds wo left join playground_private.live_members mm on mm.world=wo.id and mm.uid=u where wo.closed_at is null and ((mm.uid is not null and not mm.removed) or (wo.kind='public' and mm.uid is null)) order by coalesce(mm.used_at,wo.used_at) desc limit 12) z));
 end if;
 if p_action='create' then
  txt:=nullif(btrim(left(btrim(regexp_replace(coalesce(p_data->>'title',''),'[<>[:cntrl:]]','','g')),40)),'');
  if coalesce(p_data->>'kind','') not in ('invited','friends') then raise exception 'Invalid request';end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,641));
  if (select count(*) from playground_private.live_worlds where owner=u and closed_at is null)>=12 then raise exception 'Close one of your worlds first';end if;
  if (select count(*) from playground_private.live_worlds where owner=u and created_at>t-interval '1 day')>=20 then raise exception 'That is enough new worlds for today';end if;
  -- 32 letters, no look-alikes, 50 random bits from the server's strong generator.
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',(get_byte(b,g) & 31)+1,1),'' order by g) into exp from (select decode(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),'hex') as b) r,unnest(array[0,1,2,3,4,5,9,10,11,12]) g;
  insert into playground_private.live_worlds(kind,guided,title,owner,code) values(p_data->>'kind',coalesce((p_data->>'guided')::boolean,false),coalesce(txt,'Our sanctuary'),u,exp) returning * into w;
  p_data:=(p_data-'code'-'invite')||jsonb_build_object('world',w.id);p_action:='enter';
 end if;
 if p_action='enter' then
  if p_data ? 'invite' then
   select * into i from playground_private.live_invites where id=(p_data->>'invite')::uuid and target=u and state in ('open','accepted') and created_at>t-interval '15 minutes' for update;
   if not found or not playground_private.live_friends(u,i.sender) then raise exception 'That invitation has ended';end if;
   select * into w from playground_private.live_worlds where id=i.world for update;
  elsif p_data ? 'code' then select * into w from playground_private.live_worlds where code=upper(regexp_replace(p_data->>'code','[^A-Za-z0-9]','','g')) for update;
  else select * into w from playground_private.live_worlds where id=(p_data->>'world')::uuid for update;end if;
  if w.id is null or w.closed_at is not null then raise exception 'That world is not available';end if;
  select * into m from playground_private.live_members where world=w.id and uid=u;
  if m.removed or (w.owner is not null and w.owner<>u and playground_private.social_blocked(u,w.owner)) then raise exception 'That world is not available';end if;
  if m.uid is null and not (w.owner is not distinct from u or w.kind='public' or i.id is not null or (p_data ? 'code' and w.kind='invited') or (w.kind='friends' and playground_private.live_friends(u,w.owner))) then raise exception 'That world is not available';end if;
  if m.uid is not null and w.kind='friends' and w.owner<>u and i.id is null and not m.invited and not playground_private.live_friends(u,w.owner) then raise exception 'That world is not available';end if;
  select * into p from playground_private.live_presence where uid=u for update;
  -- One place at a time: another device, or another tab, moves here only when asked to.
  if p.uid is not null and (p.session_id<>sid or p.conn::text is distinct from p_data->>'conn') and playground_private.live_present(p,t) and not coalesce((p_data->>'takeover')::boolean,false) then raise exception 'Already playing in another tab or on another device';end if;
  if (select count(*) from playground_private.live_presence r where r.world=w.id and r.uid<>u and playground_private.live_present(r,t))>=w.cap then raise exception 'This world is full';end if;
  txt:=me.name;n:=1;
  while exists(select 1 from playground_private.live_members o where o.world=w.id and o.uid<>u and lower(o.name)=lower(txt)) loop n:=n+1;txt:=left(me.name,20)||' '||n;end loop;
  insert into playground_private.live_members(world,uid,name,invited) values(w.id,u,txt,i.id is not null) on conflict(world,uid) do update set name=excluded.name,used_at=t,invited=playground_private.live_members.invited or excluded.invited returning * into m;
  if i.id is not null then update playground_private.live_invites set state='accepted' where id=i.id;end if;
  update playground_private.live_calls set state='ended',reason='left',changed_at=t where state<>'ended' and u in(caller,callee) 
   and (world<>w.id or p.session_id is distinct from sid or p.conn::text is distinct from p_data->>'conn' or not coalesce((p_data->>'rejoin')::boolean,false));
  insert into playground_private.live_presence(uid,world,session_id,seen) values(u,w.id,sid,t)
   on conflict(uid) do update set world=excluded.world,session_id=excluded.session_id,conn=case when coalesce((p_data->>'rejoin')::boolean,false) and playground_private.live_presence.session_id=excluded.session_id and playground_private.live_presence.conn::text=p_data->>'conn' then playground_private.live_presence.conn else excluded.conn end,seen=excluded.seen,place='menu',x=0,y=0,z=0,speed=0,away=false,moved_at=null,travelled_at=null,voice='off',muted=false,act='idle',act_at=null returning * into p;
  update playground_private.live_worlds set used_at=t where id=w.id;
  delete from playground_private.live_events where world=w.id and at<t-interval '10 minutes';
  select jsonb_build_object('stun',to_jsonb(e.stun),'turn',case when e.secret is null then '[]'::jsonb else to_jsonb(e.turn) end)||case when e.secret is null or cardinality(e.turn)=0 then '{}'::jsonb else
    (select jsonb_build_object('username',nm,'credential',encode(extensions.hmac(nm,e.secret,'sha1'),'base64')) from (select (extract(epoch from t)::bigint+e.ttl)||':'||m.alias_id as nm) y) end into ice from playground_private.live_ice e;
  return jsonb_build_object('world',w.id,'id',m.alias_id,'conn',p.conn,'name',m.name,'ice',coalesce(ice,'{"stun":[],"turn":[]}'::jsonb),'shared',playground_private.live_shared(w.id,u));
 end if;
 if p_action='invite' and p_data ? 'contact' then
  select case when a=u then b else a end into other from playground_private.connect_contacts where id=(p_data->>'contact')::uuid and u in(a,b) and state='accepted';
 end if;

 -- ---- Inside a world: this account, this session, still a member ----
 select * into p from playground_private.live_presence where uid=u for update;t:=clock_timestamp();
 if p.uid is null then raise exception 'Join a world first';end if;
 if p.session_id<>sid or p.conn::text is distinct from p_data->>'conn' then raise exception 'Moved to another device';end if;
 if p_action='leave' then
  update playground_private.live_calls set state='ended',reason='left',changed_at=t where state<>'ended' and u in(caller,callee);
  delete from playground_private.live_presence where uid=u;return '{}'::jsonb;
 end if;
 select * into w from playground_private.live_worlds where id=p.world;
 select * into m from playground_private.live_members where world=p.world and uid=u;
 if m.uid is null or m.removed or w.closed_at is not null or (w.owner is not null and w.owner<>u and playground_private.social_blocked(u,w.owner)) then raise exception 'That world is not available';end if;
 if p_action<>'sync' and not playground_private.live_present(p,t) then raise exception 'Join a world first';end if;

 if p_action='sync' then
  if p.moved_at is not null and t-p.moved_at<interval '80 milliseconds' then raise exception 'Slow down';end if;
  if exists(select 1 from unnest(array['x','y','z','yaw','speed']) f where jsonb_typeof(p_data->f) is distinct from 'number') or coalesce(p_data->>'place','') !~ '^[a-z0-9:-]{1,64}$'
   or coalesce(p_data->>'act','idle') not in ('idle','walk','run','air','crouch','sit','wave','heart','dance') or coalesce(p_data->>'look','default') not in ('default','feminine','masculine','aarav','ananya') then raise exception 'Invalid position';end if;
  nx:=(p_data->>'x')::double precision;ny:=(p_data->>'y')::double precision;nz:=(p_data->>'z')::double precision;
  if nx not between -8000 and 8000 or nz not between -8000 and 8000 or ny not between -1500 and 1500 or (p_data->>'yaw')::double precision not between -100000 and 100000 or (p_data->>'speed')::double precision not between 0 and 20 then raise exception 'Invalid position';end if;
  -- Nobody outruns a sprint. Map travel and doors say so, at most once in 0.7 s; anything else is pulled back.
  travelled:=p.moved_at is null or playground_private.live_scene(p.place)<>playground_private.live_scene(p_data->>'place') or coalesce((p_data->>'travel')::boolean,false);
  if travelled and p.moved_at is not null and p.travelled_at>t-interval '700 milliseconds' then raise exception 'Slow down';end if;
  if not travelled then
   dt:=extract(epoch from t-p.moved_at);lim:=10*least(dt,75)+4;dist:=sqrt((nx-p.x)^2+(nz-p.z)^2);
   if dist>lim then nx:=p.x+(nx-p.x)*lim/dist;nz:=p.z+(nz-p.z)*lim/dist;end if;
  end if;
  update playground_private.live_presence set x=nx,y=ny,z=nz,yaw=(p_data->>'yaw')::real,speed=(p_data->>'speed')::real,place=p_data->>'place',look=coalesce(p_data->>'look','default'),
   act_at=case when coalesce(p_data->>'act','idle')<>act then t else act_at end,act=coalesce(p_data->>'act','idle'),away=coalesce((p_data->>'away')::boolean,false),seen=t,moved_at=t,travelled_at=case when travelled then t else travelled_at end where uid=u returning * into p;
 elsif p_action='say' then
  scope:=p_data->>'scope';txt:=btrim(p_data->>'text');
  if jsonb_typeof(p_data->'text') is distinct from 'string' or txt !~ '[^[:space:]]' or char_length(txt)>280 or scope is null or scope not in ('near','world','direct') or coalesce(p_data->>'id','') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then raise exception 'Invalid message';end if;
  if exists(select 1 from playground_private.live_events where sender=u and client_id=(p_data->>'id')::uuid) then return jsonb_build_object('sent',exists(select 1 from playground_private.live_events where sender=u and client_id=(p_data->>'id')::uuid and body->>'text'=txt and body->>'scope'=scope and body->>'to' is not distinct from case when scope='direct' then p_data->>'to' end),'repeat',true);end if;
  if (select count(*) from playground_private.live_events where sender=u and kind='chat' and at>t-interval '10 seconds')>=8 then raise exception 'Slow down';end if;
  select array_agg(r.uid) into ids from playground_private.live_presence r join playground_private.live_members o on o.world=r.world and o.uid=r.uid
   where r.world=p.world and r.uid<>u and playground_private.live_present(r,t) and not playground_private.social_blocked(u,r.uid) and (scope='world' or (scope='near' and playground_private.live_near(p,r,30)) or (scope='direct' and o.alias_id=(p_data->>'to')::uuid and playground_private.live_reaches(u,r.uid)));
  if ids is null then return jsonb_build_object('sent',false);end if;
  -- Ids are handed out under this lock, so a reader's cursor can never step over a message still being written.
  perform pg_advisory_xact_lock(hashtextextended(p.world::text,642));
  insert into playground_private.live_events(world,kind,sender,recipients,client_id,body) values(p.world,'chat',u,ids||u,(p_data->>'id')::uuid,jsonb_build_object('text',txt,'scope',scope)||case when scope='direct' then jsonb_build_object('to',p_data->>'to') else '{}'::jsonb end) on conflict(sender,client_id) do nothing;
  return jsonb_build_object('sent',true);
 elsif p_action='voice' then
  if coalesce(p_data->>'mode','') not in ('off','near','party','call') then raise exception 'Invalid request';end if;
  if p_data->>'mode'='party' and p.voice<>'party' then
   perform pg_advisory_xact_lock(hashtextextended(p.world::text,643));
   if (select count(*) from playground_private.live_presence r where r.world=p.world and r.voice='party' and r.uid<>u and playground_private.live_present(r,t))>=6 then raise exception 'Party voice is full';end if;
  end if;
  update playground_private.live_presence set voice=p_data->>'mode',muted=coalesce((p_data->>'muted')::boolean,false) where uid=u;return jsonb_build_object('voice',p_data->>'mode');
 elsif p_action='close' or p_action='guide' or p_action='remove' then
  if p_action='guide' then
   if w.guided and w.owner is distinct from u then raise exception 'Only the host can do that';end if;
   if p_data ? 'waypoint' then
    if p_data->'waypoint'='null'::jsonb then update playground_private.live_worlds set waypoint=null,rev=rev+1 where id=w.id;
    else
     txt:=playground_private.live_name(p_data#>>'{waypoint,label}');
     if txt is null or coalesce(p_data#>>'{waypoint,place}','') !~ '^[a-z0-9:-]{1,64}$' or jsonb_typeof(p_data#>'{waypoint,x}') is distinct from 'number' or jsonb_typeof(p_data#>'{waypoint,z}') is distinct from 'number' or abs((p_data#>>'{waypoint,x}')::double precision)>8000 or abs((p_data#>>'{waypoint,z}')::double precision)>8000 then raise exception 'Invalid request';end if;
     update playground_private.live_worlds set waypoint=jsonb_build_object('label',txt,'place',p_data#>>'{waypoint,place}','x',(p_data#>>'{waypoint,x}')::real,'z',(p_data#>>'{waypoint,z}')::real,'by',m.name),rev=rev+1 where id=w.id;
    end if;
   end if;
   if p_data ? 'note' then
    if w.owner is distinct from u then raise exception 'Only the host can do that';end if;
    txt:=nullif(btrim(regexp_replace(coalesce(p_data->>'note',''),'[<>]','','g')),'');if char_length(txt)>280 then raise exception 'Invalid request';end if;
    update playground_private.live_worlds set note=txt,rev=rev+1 where id=w.id;
   end if;
   return playground_private.live_shared(w.id,u);
  end if;
  if w.owner is distinct from u then raise exception 'Only the host can do that';end if;
  if p_action='close' then
   -- Someone in the middle of a shared act holds their own presence and waits for this world: leave that row, since
   -- every further request of theirs is refused by closed_at. Waiting for it here could lock both out.
   update playground_private.live_worlds set closed_at=t where id=w.id;update playground_private.live_calls set state='ended',reason='closed',changed_at=t where world=w.id and state<>'ended';delete from playground_private.live_presence where uid in (select r.uid from playground_private.live_presence r where r.world=w.id for update skip locked);return '{}'::jsonb;end if;
  select uid into other from playground_private.live_members where world=w.id and alias_id=(p_data->>'to')::uuid and uid<>u;if other is null then raise exception 'Traveller unavailable';end if;
  update playground_private.live_members set removed=true where world=w.id and uid=other;
  update playground_private.live_calls set state='ended',reason='removed',changed_at=t where world=w.id and state<>'ended' and other in(caller,callee);
  delete from playground_private.live_presence where uid=other and world=w.id;return '{}'::jsonb;
 elsif p_action='invite' then
  if other is null or not playground_private.live_friends(u,other) then raise exception 'Traveller unavailable';end if;
  if w.guided and w.owner is distinct from u then raise exception 'Only the host can do that';end if;
  if exists(select 1 from playground_private.live_members where world=w.id and uid=other and removed) then raise exception 'Traveller unavailable';end if;
  -- One open invitation at a time, and a refusal is respected for ten minutes. Quiet either way: no preference is revealed.
  if coalesce((select allow_invites from playground_private.live_people where uid=other),true) and not exists(select 1 from playground_private.live_invites where sender=u and target=other and ((state='open' and created_at>t-interval '1 minute') or (state='declined' and created_at>t-interval '10 minutes'))) then
   update playground_private.live_invites set state='declined' where sender=u and target=other and state='open';
   insert into playground_private.live_invites(world,sender,target) values(w.id,u,other);
  end if;
  return jsonb_build_object('sent',true);
 elsif p_action in ('tend','place','take','step') then
  -- Shared changes: one at a time per world, judged by where this traveller really is.
  select * into w from playground_private.live_worlds where id=p.world for update;
  if p_action='tend' then
   if p.place<>'earth' or not playground_private.valid_int_v1(p_data->'bed',0,7) or (p.x-(26-7+2*(p_data->>'bed')::integer))^2+(p.z-(-46-8.5))^2>9 then raise exception 'Walk to the bed first';end if;
   if exists(select 1 from playground_private.live_beds where world=w.id and by_uid=u and at>t-interval '700 milliseconds') then raise exception 'Slow down';end if;
   insert into playground_private.live_beds(world,bed,crop,by_uid) values(w.id,(p_data->>'bed')::integer,p_data->>'crop',u) on conflict(world,bed) do update set care=least(9,playground_private.live_beds.care+1),by_uid=u,at=t;
   insert into playground_private.live_contributions(world,activity,step,uid) values(w.id,'garden','bed-'||(p_data->>'bed'),u) on conflict do nothing;perform playground_private.live_settle(w.id,'garden');
  elsif p_action='step' then
   select * into k from playground_private.live_steps where activity=p_data->>'activity' and step=p_data->>'step';if not found then raise exception 'Invalid request';end if;
   if p.place<>k.place or (p.x-k.x)^2+(p.z-k.z)^2>k.r^2 then raise exception 'Walk there first';end if;
   if k.together then
    select array_agg(r.uid) into ids from playground_private.live_presence r where r.world=w.id and r.uid<>u and r.place=k.place and (r.x-k.x)^2+(r.z-k.z)^2<=k.r^2 and playground_private.live_present(r,t) and not playground_private.social_blocked(u,r.uid);
    if ids is null then raise exception 'You need another traveller here with you';end if;
   end if;
   if not exists(select 1 from playground_private.live_contributions where world=w.id and activity=k.activity and step=k.step) then
    insert into playground_private.live_contributions(world,activity,step,uid) select w.id,k.activity,k.step,a from unnest(coalesce(ids,'{}')||u) a on conflict do nothing;perform playground_private.live_settle(w.id,k.activity);
   end if;
  elsif p_action='place' then
   select * into pc from playground_private.live_piece(p_data->>'piece');
   if pc.w is null or not playground_private.valid_int_v1(p_data->'x',0,13) or not playground_private.valid_int_v1(p_data->'z',0,13) or not playground_private.valid_int_v1(p_data->'turn',0,3) then raise exception 'Invalid request';end if;
   if p.place<>'earth' or abs(p.x)>9.5 or abs(p.z+85)>9.5 then raise exception 'Walk to the shared ground first';end if;
   if (p_data->>'turn')::integer%2=1 then n:=pc.w;pc.w:=pc.d;pc.d:=n;end if;
   if (p_data->>'x')::integer+pc.w>14 or (p_data->>'z')::integer+pc.d>14 or (pc.solid and (p_data->>'x')::integer<=7 and (p_data->>'x')::integer+pc.w>6 and (p_data->>'z')::integer+pc.d>12)
    or exists(select 1 from playground_private.live_pieces o where o.world=w.id and o.removed_at is null and o.x<(p_data->>'x')::integer+pc.w and o.x+o.w>(p_data->>'x')::integer and o.z<(p_data->>'z')::integer+pc.d and o.z+o.d>(p_data->>'z')::integer) then raise exception 'Something is already there';end if;
   if (select count(*) from playground_private.live_pieces where world=w.id and removed_at is null)>=80 or (select count(*) from playground_private.live_pieces where world=w.id and removed_at is null and piece=p_data->>'piece')>=pc.most or (select count(*) from playground_private.live_pieces where world=w.id)>=2000 then raise exception 'No more of these fit here';end if;
   insert into playground_private.live_pieces(world,owner,piece,x,z,turn,w,d) values(w.id,u,p_data->>'piece',(p_data->>'x')::integer,(p_data->>'z')::integer,(p_data->>'turn')::integer,pc.w,pc.d);
   insert into playground_private.live_contributions(world,activity,step,uid) values(w.id,'gathering','build',u) on conflict do nothing;perform playground_private.live_settle(w.id,'gathering');
  else
   update playground_private.live_pieces set removed_at=t,removed_by=u where id=(p_data->>'id')::uuid and world=w.id and removed_at is null and (owner=u or w.owner=u);
   if not found then raise exception 'Only the traveller who placed it, or the host, can take that back';end if;
  end if;
  update playground_private.live_worlds set rev=rev+1 where id=w.id;return playground_private.live_shared(w.id,u);
 elsif p_action in ('answer','hangup') then
  select * into c from playground_private.live_calls where id=(p_data->>'call')::uuid and u in(caller,callee) and state<>'ended' for update;
  if found then
   if p_action='hangup' or not coalesce((p_data->>'accept')::boolean,false) then update playground_private.live_calls set state='ended',reason=case when c.state='active' then 'ended' when c.caller=u then 'cancelled' else 'declined' end,changed_at=t where id=c.id;
   elsif c.callee=u and c.state='ringing' and c.created_at>t-interval '30 seconds' then update playground_private.live_calls set state='active',changed_at=t where id=c.id;end if;
  end if;
 else
  -- Acts on one other traveller in this world: signal, call, befriend, block, report.
  select uid into other from playground_private.live_members where world=p.world and alias_id=(p_data->>'to')::uuid and uid<>u;
  if p_action='block' and other is not null then
   insert into playground_private.social_blocks(owner,target) values(u,other) on conflict do nothing;
   insert into playground_private.live_blocked(uid,target,name) select u,other,o.name from playground_private.live_members o where o.world=p.world and o.uid=other on conflict(uid,target) do update set name=excluded.name;
   update playground_private.live_calls set state='ended',reason='ended',changed_at=t where state<>'ended' and u in(caller,callee) and other in(caller,callee);return jsonb_build_object('blocked',true);
  elsif p_action='report' and other is not null then
   txt:=btrim(p_data->>'reason');if txt is null or txt !~ '[^[:space:]]' or char_length(txt)>280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
   insert into playground_private.social_reports(reporter,target,room,reason) values(u,other,'live:'||p.world,txt);perform playground_private.live_report_note(u,other,p.world,txt);return jsonb_build_object('reported',true);
  end if;
  select * into q from playground_private.live_presence where uid=other and world=p.world;
  if q.uid is null or not playground_private.live_present(q,t) or playground_private.social_blocked(u,other) then raise exception 'Traveller unavailable';end if;
  if p_action='befriend' then
   perform pg_advisory_xact_lock(hashtextextended(least(u,other)::text||greatest(u,other)::text,951));
   if (select count(*) from playground_private.connect_contacts where u in(a,b))>=100 or (select count(*) from playground_private.connect_contacts where other in(a,b))>=100 then raise exception 'Friend list is full';end if;
   insert into playground_private.connect_contacts(a,b,requester) values(least(u,other),greatest(u,other),u) on conflict(a,b) do update set state='accepted' where playground_private.connect_contacts.requester<>u;
   return jsonb_build_object('sent',true);
  elsif p_action='call' then
   -- Both people locked in one order, so two simultaneous calls become one.
   perform pg_advisory_xact_lock(hashtextextended(least(u,other)::text,644));perform pg_advisory_xact_lock(hashtextextended(greatest(u,other)::text,644));
   update playground_private.live_calls set state='ended',reason='missed',changed_at=t where state='ringing' and created_at<=t-interval '30 seconds' and (u in(caller,callee) or other in(caller,callee));
   select * into c from playground_private.live_calls where state='ringing' and caller=other and callee=u;
   if found then update playground_private.live_calls set state='active',changed_at=t where id=c.id;
   elsif not playground_private.live_reaches(u,other) then raise exception 'They take calls and private messages from friends only';
   elsif exists(select 1 from playground_private.live_calls where state<>'ended' and u in(caller,callee)) then raise exception 'End your current call first';
   elsif exists(select 1 from playground_private.live_calls where state<>'ended' and other in(caller,callee)) then raise exception 'That traveller is busy';
   elsif (select count(*) from playground_private.live_calls where caller=u and callee=other and created_at>t-interval '2 minutes' and coalesce(reason,'')<>'ended')>=3 then raise exception 'Give them a little time before calling again';
   else insert into playground_private.live_calls(world,caller,callee) values(p.world,u,other);end if;
  elsif p_action='signal' then
   -- Set-up messages pass only between two people who both chose to talk to each other.
   if not (exists(select 1 from playground_private.live_calls where state='active' and world=p.world and u in(caller,callee) and other in(caller,callee))
     or (p.voice='party' and q.voice='party') or (p.voice='near' and q.voice='near' and playground_private.live_near(p,q,45) and playground_private.live_reaches(u,other) and playground_private.live_reaches(other,u)))
     or (p.voice in('near','party') and exists(select 1 from playground_private.live_calls where state='active' and (u in(caller,callee) or other in(caller,callee)) and not(u in(caller,callee) and other in(caller,callee)))) then raise exception 'Voice is not open between you';end if;
   if coalesce(p_data->>'type','') not in ('offer','answer','ice','again') or jsonb_typeof(p_data->'data') is distinct from 'object' then raise exception 'Invalid request';end if;
   if (select count(*) from playground_private.live_events where sender=u and kind='signal' and at>t-interval '10 seconds')>=200
    or (select coalesce(sum(octet_length(body::text)),0) from playground_private.live_events where sender=u and kind='signal' and at>t-interval '10 seconds')>262144 then raise exception 'Slow down';end if;
   perform pg_advisory_xact_lock(hashtextextended(p.world::text,642));
   insert into playground_private.live_events(world,kind,sender,recipients,body) values(p.world,'signal',u,array[other],jsonb_build_object('type',p_data->>'type','data',p_data->'data'));
   return jsonb_build_object('sent',true);
  else raise exception 'Invalid request';end if;
 end if;

 -- ---- What this traveller sees now ----
 since:=greatest(0,coalesce((p_data->>'since')::bigint,0));full_list:=coalesce((p_data->>'full')::boolean,true);
 select coalesce(jsonb_agg(jsonb_build_object('id',o.alias_id,'name',o.name,'host',o.uid is not distinct from w.owner,'place',r.place,'x',round(r.x::numeric,2),'y',round(r.y::numeric,2),'z',round(r.z::numeric,2),'yaw',round(r.yaw::numeric,3),'speed',round(r.speed::numeric,1),
   'act',r.act,'look',r.look,'voice',case when bc.id is not null then 'call' else r.voice end,'muted',r.muted,'state',case when r.away then 'away' when r.seen<t-interval '4 seconds' then 'reconnecting' else 'online' end,'at',round(extract(epoch from coalesce(r.moved_at,r.seen))*1000),
   'friend',playground_private.live_friends(u,r.uid)) order by o.alias_id),'[]') into peers
  from playground_private.live_presence r join playground_private.live_members o on o.world=r.world and o.uid=r.uid left join lateral (select lc.id from playground_private.live_calls lc where lc.state='active' and r.uid in(lc.caller,lc.callee) limit 1) bc on true
  where r.world=p.world and r.uid<>u and not o.removed and playground_private.live_present(r,t) and not playground_private.social_blocked(u,r.uid) and (full_list or playground_private.live_near(p,r,250));
 select coalesce(jsonb_agg(jsonb_build_object('n',e.id,'kind',e.kind,'from',o.alias_id,'name',o.name,'mine',e.sender=u,'id',e.client_id,'at',round(extract(epoch from e.at)*1000),'body',e.body) order by e.id),'[]'),coalesce(max(e.id),since) into events,cur
  from (select * from playground_private.live_events v where v.world=p.world and v.id>since and u=any(v.recipients) and v.at>t-(case v.kind when 'signal' then interval '20 seconds' else interval '10 minutes' end) and not playground_private.social_blocked(u,v.sender) order by v.id limit 100) e
  join playground_private.live_members o on o.world=e.world and o.uid=e.sender;
 update playground_private.live_calls set state='ended',reason='missed',changed_at=t where state='ringing' and created_at<=t-interval '30 seconds' and u in(caller,callee);
 update playground_private.live_calls lc set state='ended',reason='lost',changed_at=t where state='active' and u in(caller,callee) and changed_at<t-interval '20 seconds' and not exists(select 1 from playground_private.live_presence r where r.uid=case when lc.caller=u then lc.callee else lc.caller end and r.world=lc.world and r.seen>t-interval '75 seconds');
 select jsonb_build_object('id',lc.id,'state',lc.state,'reason',lc.reason,'outgoing',lc.caller=u,'with',o.alias_id,'name',o.name) into call from playground_private.live_calls lc join playground_private.live_members o on o.world=lc.world and o.uid=case when lc.caller=u then lc.callee else lc.caller end
  where u in(lc.caller,lc.callee) and lc.world=p.world and (lc.state<>'ended' or lc.changed_at>t-interval '5 seconds') order by lc.state='ended',lc.created_at desc limit 1;
 out:=jsonb_build_object('now',round(extract(epoch from t)*1000),'id',m.alias_id,'at',jsonb_build_object('place',p.place,'x',p.x,'z',p.z),'full',full_list,'peers',peers,'events',events,'cursor',cur,'call',call);
 if coalesce((p_data->>'rev')::bigint,0)<>w.rev then out:=out||jsonb_build_object('shared',playground_private.live_shared(w.id,u));end if;
 return out;
end $$;

create or replace function playground_private.live_purge() returns void language sql security invoker set search_path='' as $$
 delete from playground_private.live_events where at<clock_timestamp()-interval '10 minutes' or (kind='signal' and at<clock_timestamp()-interval '30 seconds');
 delete from playground_private.live_calls where state='ended' and changed_at<clock_timestamp()-interval '1 day';
 delete from playground_private.live_invites where created_at<clock_timestamp()-interval '1 day';
 delete from playground_private.live_presence where seen<clock_timestamp()-interval '1 day';
 delete from playground_private.live_worlds where closed_at<clock_timestamp()-interval '30 days';
 delete from playground_private.live_report_notes where created_at<clock_timestamp()-interval '180 days';
 delete from playground_private.social_reports where room like 'live:%' and created_at<clock_timestamp()-interval '180 days';
$$;

do $$ declare f record; begin
 for f in select pr.oid::regprocedure as sig from pg_proc pr where pr.pronamespace='playground_private'::regnamespace and pr.proname like 'live\_%' and pr.proname<>'live_action' loop execute format('revoke all on function %s from public,anon,authenticated',f.sig);end loop;
end $$;
notify pgrst, 'reload schema';
commit;
