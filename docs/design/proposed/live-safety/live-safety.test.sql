-- Run on a disposable PostgreSQL stack after all migrations, including 20270102010000. Everything is rolled back.
begin;
do $$ begin
 if coalesce((select open from playground_private.live_switch),true) then raise exception 'the switch must still be closed';end if;
 if exists(select 1 from pg_class c cross join unnest(array['anon','authenticated']) r cross join unnest(array['select','insert','update','delete']) priv
  where c.relnamespace='playground_private'::regnamespace and c.relkind='r' and c.relname like 'live\_%' and has_table_privilege(r,c.oid,priv)) then raise exception 'members have table rights';end if;
 if exists(select 1 from pg_class where relnamespace='playground_private'::regnamespace and relkind='r' and relname like 'live\_%' and not relrowsecurity) then raise exception 'row level security is off';end if;
 if exists(select 1 from pg_proc p where p.pronamespace='playground_private'::regnamespace and p.proname like 'live\_%' and p.proname<>'live_action' and has_function_privilege('authenticated',p.oid,'execute')) then raise exception 'members can run a helper';end if;
 if not has_function_privilege('authenticated','playground_private.live_action(text,jsonb)','execute') or has_function_privilege('anon','public.lemuria_live_v1(text,jsonb)','execute') then raise exception 'grants changed';end if;
end $$;

-- Call the game's function as one account (a, b, c, d), with that account's connection id.
create temp table who(k text primary key, uid uuid not null default gen_random_uuid(), sid uuid not null default gen_random_uuid(), conn text, alias text) on commit drop;
create function pg_temp.act(p_k text,p_action text,p_data jsonb default '{}') returns jsonb language plpgsql as $$
declare w who; r jsonb;
begin
 select * into w from who where k=p_k;
 perform set_config('request.jwt.claims',json_build_object('sub',w.uid,'session_id',w.sid,'role','authenticated')::text,true);
 perform set_config('request.jwt.claim.sub',w.uid::text,true);
 update playground_private.live_people set last_write=null where uid=w.uid;
 r:=public.lemuria_live_v1(p_action,case when w.conn is null then p_data else jsonb_build_object('conn',w.conn)||p_data end);
 if p_action in ('create','enter') then update who set conn=r->>'conn',alias=r->>'id' where k=p_k;end if;
 return r;
end $$;
create function pg_temp.refused(p_k text,p_action text,p_data jsonb,p_like text) returns void language plpgsql as $$
begin
 begin perform pg_temp.act(p_k,p_action,p_data);
 exception when others then if sqlerrm like p_like then return;end if;raise;end;
 raise exception '% by % must be refused (%)',p_action,p_k,p_like;
end $$;
create function pg_temp.id(p_k text) returns uuid language sql as $$select uid from who where k=p_k$$;
create function pg_temp.al(p_k text) returns text language sql as $$select alias from who where k=p_k$$;
create function pg_temp.say(p_k text,p_to text,p_text text,p_id uuid default gen_random_uuid()) returns jsonb language sql as $$
 select pg_temp.act(p_k,'say',jsonb_build_object('id',p_id,'text',p_text,'scope',case when p_to is null then 'world' else 'direct' end,'to',pg_temp.al(p_to)))$$;
create function pg_temp.reach(p_k text,p_reach text) returns void language sql as $$select pg_temp.act(p_k,'prefs',jsonb_build_object('reach',p_reach))$$;
create function pg_temp.signal(p_k text,p_to text) returns jsonb language sql as $$
 select pg_temp.act(p_k,'signal',jsonb_build_object('to',pg_temp.al(p_to),'type','offer','data','{}'::jsonb))$$;
insert into who(k) values('a'),('b'),('c'),('d');
insert into auth.users(id) select uid from who;
insert into auth.sessions(id,user_id) select sid,uid from who;
update playground_private.live_switch set open=true; -- inside this transaction only

-- Names
do $$ declare n text; begin
 foreach n in array array['Admin','Admins','adm1n','@dmin','Moderators','Modérator','M0derat0r','rnoderator','Offic1al','SYSTEMS','$ystem','sys73m','ＡＤＭＩＮ','ad'||chr(8203)||'min','The Admin 2','Pаul','Анна Maria','Ωmega'] loop
  if n<>'@dmin' and playground_private.live_name_ok(n) then raise exception 'name accepted: %',n;end if;
 end loop;
 foreach n in array array['José Núñez','Zoë','Łukasz','Nguyễn Thị','Дмитрий','Ελένη','محمد','דוד','प्रिया','山田はなこ','김민수','王伟','Ecosystem','Badminton','Officially','R2-D2','O''Brien','Mia 🌸','Traveller 0A1B','bMark/b'] loop
  if not playground_private.live_name_ok(n) then raise exception 'ordinary name refused: %',n;end if;
 end loop;
end $$;
select pg_temp.refused('a','prefs','{"name":"Admins"}','Choose another name');
select pg_temp.refused('a','prefs','{"name":"a@b"}','Choose another name');
select pg_temp.act('a','prefs','{"name":"Ada"}');
select pg_temp.act('b','prefs','{"name":"Bo"}');
select pg_temp.act('c','prefs','{"name":"Cy"}');

-- reach: default, set, refused values
do $$ begin
 if pg_temp.act('a','home')#>>'{me,reach}' <> 'friends' then raise exception 'default reach';end if;
 if pg_temp.act('a','home')->'blocked' <> '[]'::jsonb then raise exception 'blocked must start empty';end if;
end $$;
select pg_temp.refused('a','prefs','{"reach":"all"}','Invalid request');

-- Three strangers in one world, side by side
do $$ declare code text; k text; begin
 code:=pg_temp.act('a','create','{"kind":"invited","title":"Test grove"}')#>>'{shared,code}';
 perform pg_temp.act('b','enter',jsonb_build_object('code',code));
 perform pg_temp.act('c','enter',jsonb_build_object('code',code));
 foreach k in array array['a','b','c'] loop perform pg_temp.act(k,'sync','{"place":"earth","x":0,"y":0,"z":0,"yaw":0,"speed":0}');end loop;
 foreach k in array array['a','b','c'] loop perform pg_temp.act(k,'voice','{"mode":"near"}');end loop;
end $$;

-- friends (default) and quiet: a stranger cannot; a friend can; everyone: a stranger can
do $$ begin
 if (pg_temp.say('b','a','hi')->>'sent')::boolean then raise exception 'direct reached a friends-only stranger';end if;
 perform pg_temp.refused('b','call',jsonb_build_object('to',pg_temp.al('a')),'%friends only');
 perform pg_temp.refused('b','signal',jsonb_build_object('to',pg_temp.al('a'),'type','offer','data','{}'::jsonb),'Voice is not open%');
 perform pg_temp.reach('a','quiet');
 if (pg_temp.say('b','a','hi')->>'sent')::boolean then raise exception 'direct reached a quiet stranger';end if;
 perform pg_temp.refused('b','call',jsonb_build_object('to',pg_temp.al('a')),'%friends only');
 perform pg_temp.reach('a','everyone');
 if not (pg_temp.say('b','a','hi')->>'sent')::boolean then raise exception 'everyone: direct';end if;
 -- nearby voice needs both to be reachable by the other
 perform pg_temp.refused('b','signal',jsonb_build_object('to',pg_temp.al('a'),'type','offer','data','{}'::jsonb),'Voice is not open%');
 perform pg_temp.refused('a','signal',jsonb_build_object('to',pg_temp.al('b'),'type','offer','data','{}'::jsonb),'Voice is not open%');
 perform pg_temp.reach('b','everyone');
 perform pg_temp.signal('b','a');perform pg_temp.signal('a','b');
 -- group voice does not ask reach
 perform pg_temp.reach('a','friends');perform pg_temp.reach('b','friends');
 perform pg_temp.act('a','voice','{"mode":"party"}');perform pg_temp.act('b','voice','{"mode":"party"}');
 perform pg_temp.signal('b','a');
 perform pg_temp.act('a','voice','{"mode":"near"}');perform pg_temp.act('b','voice','{"mode":"near"}');
 -- friends are always let through, also in quiet mode (as room.ts `may`)
 insert into playground_private.connect_contacts(a,b,requester,state) values(least(pg_temp.id('a'),pg_temp.id('b')),greatest(pg_temp.id('a'),pg_temp.id('b')),pg_temp.id('a'),'accepted');
 perform pg_temp.reach('a','quiet');
 if not (pg_temp.say('b','a','friend')->>'sent')::boolean then raise exception 'friend in quiet mode';end if;
 perform pg_temp.signal('b','a');
 delete from playground_private.connect_contacts where pg_temp.id('a') in (a,b);
 perform pg_temp.reach('a','friends');
end $$;

-- An answer and a call that already exists keep working
do $$ declare call uuid; begin
 perform pg_temp.reach('b','everyone');
 perform pg_temp.act('a','call',jsonb_build_object('to',pg_temp.al('b')));        -- a (friends only) calls b
 perform pg_temp.act('b','call',jsonb_build_object('to',pg_temp.al('a')));        -- b calling back is the answer
 select id into call from playground_private.live_calls where caller=pg_temp.id('a') and state='active';
 if call is null then raise exception 'calling back did not answer';end if;
 perform pg_temp.signal('b','a');
 perform pg_temp.act('b','hangup',jsonb_build_object('call',call));
 perform pg_temp.act('a','call',jsonb_build_object('to',pg_temp.al('b')));
 perform pg_temp.reach('b','friends');
 select id into call from playground_private.live_calls where caller=pg_temp.id('a') and state='ringing';
 perform pg_temp.act('b','answer',jsonb_build_object('call',call,'accept',true));
 if (select state from playground_private.live_calls where id=call)<>'active' then raise exception 'answer';end if;
 perform pg_temp.signal('a','b');
 perform pg_temp.act('a','hangup',jsonb_build_object('call',call));
end $$;

-- A used message id: nothing new is recorded
do $$ declare i uuid:=gen_random_uuid(); r jsonb; begin
 delete from playground_private.live_events;
 perform pg_temp.say('b',null,'first words',i);
 r:=pg_temp.say('b',null,'first words',i);
 if r is distinct from '{"sent":true,"repeat":true}'::jsonb then raise exception 'honest retry: %',r;end if;
 r:=pg_temp.say('b',null,'REPLACED',i);
 if r is distinct from '{"sent":false,"repeat":true}'::jsonb then raise exception 'new text on a used id: %',r;end if;
 r:=pg_temp.say('b','a','first words',i);
 if r is distinct from '{"sent":false,"repeat":true}'::jsonb then raise exception 'new scope on a used id: %',r;end if;
 if (select count(*) from playground_private.live_events where sender=pg_temp.id('b'))<>1 or (select body->>'text' from playground_private.live_events where sender=pg_temp.id('b'))<>'first words' then raise exception 'repeat recorded';end if;
end $$;

-- Reports carry their own copy and outlive the accounts
do $$ declare n playground_private.live_report_notes; world uuid; i integer; begin
 select pr.world into world from playground_private.live_presence pr where pr.uid=pg_temp.id('a');
 delete from playground_private.live_events;
 for i in 1..12 loop insert into playground_private.live_events(world,kind,sender,recipients,body) values(world,'chat',pg_temp.id('b'),array[pg_temp.id('a'),pg_temp.id('b')],jsonb_build_object('text','m'||i,'scope','world'));end loop;
 insert into playground_private.live_events(world,kind,sender,recipients,body) values(world,'chat',pg_temp.id('b'),array[pg_temp.id('c')],'{"text":"not for a","scope":"direct"}'),(world,'chat',pg_temp.id('c'),array[pg_temp.id('a')],'{"text":"from c","scope":"world"}');
 perform pg_temp.act('a','report',jsonb_build_object('to',pg_temp.al('b'),'reason','rude'));
 select * into n from playground_private.live_report_notes;
 if jsonb_array_length(n.messages)<>10 or n.messages#>>'{0,text}'<>'m3' or n.messages#>>'{9,text}'<>'m12' then raise exception 'wrong messages: %',n.messages;end if;
 if n.target_name<>'Bo' or n.world_title<>'Test grove' or n.reason<>'rude' or n.target<>pg_temp.id('b') then raise exception 'wrong report';end if;
 if not exists(select 1 from playground_private.social_reports where reporter=pg_temp.id('a') and room='live:'||world) then raise exception 'social report missing';end if;
end $$;

-- Block, list, unblock
do $$ declare h jsonb; begin
 perform pg_temp.act('a','block',jsonb_build_object('to',pg_temp.al('c')));
 h:=pg_temp.act('a','home')->'blocked';
 if jsonb_array_length(h)<>1 or h#>>'{0,name}'<>'Cy' or h::text like '%'||pg_temp.id('c')||'%' then raise exception 'blocked list: %',h;end if;
 if pg_temp.act('b','home')->'blocked'<>'[]'::jsonb then raise exception 'somebody else sees the list';end if;
 perform pg_temp.act('b','unblock',jsonb_build_object('person',h#>>'{0,person}'));
 if not playground_private.social_blocked(pg_temp.id('a'),pg_temp.id('c')) then raise exception 'somebody else lifted the block';end if;
 h:=pg_temp.act('a','unblock',jsonb_build_object('person',h#>>'{0,person}'));
 if h->'blocked'<>'[]'::jsonb or playground_private.social_blocked(pg_temp.id('a'),pg_temp.id('c')) then raise exception 'unblock';end if;
end $$;

-- Scene
do $$ declare r record; begin
 for r in select * from (values ('skysea:bell:1','skysea'),('skysea:unknown:1','skysea:unknown:1'),('lyra:aurelia:avian:3','lyra:aurelia'),('lyra:aurelia:feline:0:sun','lyra:aurelia'),('lyra:moon:avian:1','lyra:moon'),
  ('infinite-dream:hub','infinite-dream:hub'),('infinite-dream:hub:m4:3:1','infinite-dream:hub'),('lyra','lyra'),('earth','earth'),('house:masterwork-x','house:masterwork-x'),('world:abc','world:abc')) v(i,o) loop
  if playground_private.live_scene(r.i) is distinct from r.o then raise exception 'scene % -> %',r.i,playground_private.live_scene(r.i);end if;
 end loop;
 if position('playground_private.live_scene(p.place)<>playground_private.live_scene(p_data->>''place'')' in pg_get_functiondef('playground_private.live_action(text,jsonb)'::regprocedure))=0 then raise exception 'movement predicate missing';end if;
end $$;

-- 20 new worlds a day; closed worlds go after 30 days
do $$ declare i integer; begin
 for i in 1..20 loop insert into playground_private.live_worlds(kind,title,owner,code,closed_at) values('invited','old '||i,pg_temp.id('d'),'AAAAAAAA'||substr('ABCDEFGHJKLMNPQRSTUV',i,1)||'A',clock_timestamp());end loop;
 perform pg_temp.refused('d','create','{"kind":"invited"}','That is enough new worlds%');
 update playground_private.live_worlds set created_at=clock_timestamp()-interval '25 hours' where title='old 1';
 perform pg_temp.act('d','create','{"kind":"invited"}');
 update playground_private.live_worlds set closed_at=clock_timestamp()-interval '31 days' where title='old 2';
 update playground_private.live_worlds set closed_at=clock_timestamp()-interval '29 days' where title='old 3';
 perform playground_private.live_purge();
 if exists(select 1 from playground_private.live_worlds where title='old 2') or not exists(select 1 from playground_private.live_worlds where title='old 3') then raise exception 'world purge';end if;
end $$;

-- Deleting either account keeps the note; 180 days removes it, and only live reports
do $$ declare n playground_private.live_report_notes; a uuid:=pg_temp.id('a'); begin
 delete from auth.users where id=pg_temp.id('b');
 select * into n from playground_private.live_report_notes;
 if n.id is null or n.target is not null or n.target_mark<>encode(sha256(convert_to(pg_temp.id('b')::text,'UTF8')),'hex') then raise exception 'note lost with the reported account';end if;
 delete from auth.users where id=a;
 select * into n from playground_private.live_report_notes;
 if n.id is null or n.reporter is not null or jsonb_array_length(n.messages)<>10 then raise exception 'note lost with the reporter';end if;
 insert into playground_private.social_reports(reporter,target,room,reason,created_at) values(pg_temp.id('c'),pg_temp.id('d'),'live:purge-test','old',clock_timestamp()-interval '181 days'),(pg_temp.id('c'),pg_temp.id('d'),'other-purge-test','old',clock_timestamp()-interval '181 days');
 update playground_private.live_report_notes set created_at=clock_timestamp()-interval '181 days';
 perform playground_private.live_purge();
 if exists(select 1 from playground_private.live_report_notes) or exists(select 1 from playground_private.social_reports where room='live:purge-test') or not exists(select 1 from playground_private.social_reports where room='other-purge-test') then raise exception 'report purge';end if;
end $$;

update playground_private.live_switch set open=false;
select pg_temp.refused('c','home','{}','Playing together is not open yet');
rollback;
