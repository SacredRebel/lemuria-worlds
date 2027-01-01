-- Run on a disposable PostgreSQL stack after migrations. No writes.
begin;
do $$
declare a playground_private.live_presence; b playground_private.live_presence;
begin
 a.world := '00000000-0000-4000-8000-000000000001'; b.world:=a.world;
 a.x:=0; a.y:=0; a.z:=0; b.x:=3; b.y:=0; b.z:=4;
 a.place:='skysea:bell:0'; b.place:='skysea:bell:1';
 if playground_private.live_near(a,b,6) is distinct from true then raise exception 'different progress must remain nearby'; end if;
 b.place:='skysea:lamps:3';
 if playground_private.live_near(a,b,6) is distinct from true then raise exception 'different calls share physical scene'; end if;
 b.place:='skysea';
 if playground_private.live_near(a,b,6) is distinct from true then raise exception 'untagged traveller shares scene'; end if;
 if playground_private.live_near(a,b,4) is distinct from false then raise exception 'range must remain enforced'; end if;
 b.place:='earth';
 if playground_private.live_near(a,b,6) is distinct from false then raise exception 'world scene isolation'; end if;
 b.place:='house:masterwork-temple-of-resonance';
 if playground_private.live_near(a,b,6) is distinct from false then raise exception 'house isolation'; end if;
 b.place:='skysea:bell:1'; b.world:='00000000-0000-4000-8000-000000000002';
 if playground_private.live_near(a,b,6) is distinct from false then raise exception 'room isolation'; end if;
 if playground_private.live_scene('skysea:unknown:1') <> 'skysea:unknown:1' then raise exception 'invalid tag canonicalized'; end if;
 if position('playground_private.live_scene(p.place)<>playground_private.live_scene(p_data->>''place'')' in pg_get_functiondef('playground_private.live_action(text,jsonb)'::regprocedure))=0 then raise exception 'movement predicate missing';end if;
end $$;
rollback;
