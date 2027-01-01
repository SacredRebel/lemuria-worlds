-- PROPOSAL, NOT APPLIED ANYWHERE. Public squares for the Sanctuary, on top of lemuria-live.v1 (Playground migration 20261222030000).
-- It only adds: one table, one private function, one public function. Nothing that exists is changed.
-- What it does: says which square somebody should enter. Friends land together; otherwise the fullest square with space, so that
-- nobody stands alone in an empty one; when all are full the next one opens. Entering itself stays lemuria_live_v1('enter').
-- Tested only on the throwaway database: app/scripts/live/squares-sql-check.mjs.
-- Closed after applying: the operator opens it with  update playground_private.live_squares_switch set open=true;
begin;
create table playground_private.live_squares (
 world uuid primary key references playground_private.live_worlds(id) on delete cascade,
 n integer not null unique check(n between 1 and 40)
);
create table playground_private.live_squares_switch(one boolean primary key default true check(one), open boolean not null default false);
insert into playground_private.live_squares_switch default values;
alter table playground_private.live_squares enable row level security;
alter table playground_private.live_squares_switch enable row level security;
revoke all on playground_private.live_squares,playground_private.live_squares_switch from public,anon,authenticated;
grant select,insert,update,delete on playground_private.live_squares,playground_private.live_squares_switch to service_role;

create function playground_private.live_square() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); found_world uuid; nr integer;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if not coalesce((select open from playground_private.live_switch),false) or not coalesce((select open from playground_private.live_squares_switch),false) then raise exception 'The squares are not open yet';end if;
 -- One at a time, so that two people never open the same square. It is held for a few milliseconds.
 perform pg_advisory_xact_lock(hashtextextended('lemuria live squares',0));
 select s.world,s.n into found_world,nr from playground_private.live_squares s join playground_private.live_worlds w on w.id=s.world and w.closed_at is null
  left join playground_private.live_members m on m.world=s.world and m.uid=u
  cross join lateral (select count(*) filter(where r.uid<>u) as here,
    -- A friend who does not want to be seen or joined is not given away by where somebody lands.
    count(*) filter(where r.uid<>u and playground_private.live_friends(u,r.uid) and exists(select 1 from playground_private.live_people f where f.uid=r.uid and f.show_online and f.allow_join)) as friends
   from playground_private.live_presence r where r.world=s.world and playground_private.live_present(r,t)) c
  where c.here<w.cap and not coalesce(m.removed,false) order by c.friends desc,c.here desc,s.n limit 1;
 if found_world is null then
  select min(k) into nr from generate_series(1,40) k where not exists(select 1 from playground_private.live_squares s where s.n=k);
  if nr is null then raise exception 'Every square is full. Try again in a moment';end if;
  insert into playground_private.live_worlds(kind,title,owner,code,cap) values('public','Sanctuary square '||nr,null,
   -- Never used: a square is open to everyone signed in. The column asks for one.
   (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+get_byte(extensions.gen_random_bytes(1),0)%32,1),'') from generate_series(1,10)),50) returning id into found_world;
  insert into playground_private.live_squares(world,n) values(found_world,nr);
 end if;
 return jsonb_build_object('world',found_world,'square',nr);
end $$;
revoke all on function playground_private.live_square() from public,anon,authenticated;
grant execute on function playground_private.live_square() to authenticated;
create function public.lemuria_square_v1() returns jsonb language sql volatile security invoker set search_path='' as $$ select playground_private.live_square() $$;
revoke all on function public.lemuria_square_v1() from public,anon,authenticated;
grant execute on function public.lemuria_square_v1() to authenticated;
notify pgrst,'reload schema';
commit;
-- To take it away again: drop function public.lemuria_square_v1(); drop function playground_private.live_square();
--  drop table playground_private.live_squares, playground_private.live_squares_switch;
