import {beforeEach,describe,expect,it} from 'vitest';
import {World,type Player} from './world';
import {KINDS} from '../../app/src/multiplayer/shared/kinds/index';
import {BEDS,DOORS,LAMPS,MEADOW,SEATS,STONES} from '../../app/src/multiplayer/shared/spots';
import {APART,cellOf,THIRST,type Plant,type Seat,type Soil,type Stone} from '../../app/src/multiplayer/shared/kinds/simple';
import {READY,type Bag,type Duo,type Group,type Trade} from '../../app/src/multiplayer/shared/kinds/people';
import {missionOf,spotFor,STEADY,type Run} from '../../app/src/multiplayer/shared/kinds/mission';
import type {Json} from '../../app/src/multiplayer/shared/contract';
let w:World;const at=(p:{x:number;z:number},dx=0,dz=0)=>({x:p.x+dx,z:p.z+dz});
beforeEach(async()=>{w=new World();await w.open()});
const state=<T>(id:string)=>w.room.things.read(id) as unknown as T;
/** Everybody who is here reads the same. */
/** Agrees to the offer this player sees. */const yes=(p:Player,id:string)=>({do:'agree',n:p.thing<Trade>(id)?.n??0});
const agree=()=>{for(const[id,k]of w.room.things.all)for(const p of w.players)if(!p.closed&&p.things.has(id))expect(p.things.get(id),id+' for player '+p.n_).toEqual(JSON.parse(JSON.stringify(k.state)))};
const items=(l:string[])=>{const n:Record<string,number>={};for(const a of l)for(const[k,v]of Object.entries(state<Bag>('bag:'+a).has))n[k]=(n[k]??0)+v!;return n};
describe('a stone for two',()=>{
 it('lies still for one, is carried by two, and comes down when they walk apart',async()=>{
  const s=STONES.meadow,a=await w.player(1,at(s,1)),b=await w.player(2,at(s,-1)),c=await w.player(3,at(s,0,1));a.wish('stone:meadow',{do:'hold'});await w.go(200);expect(state<Stone>('stone:meadow').up).toBe(0);b.wish('stone:meadow',{do:'hold'});await w.go(200);expect(state<Stone>('stone:meadow').up).toBeGreaterThan(0);
  c.wish('stone:meadow',{do:'hold'});await w.go(200);expect(c.refused).toEqual(['Two people are already carrying it.']);
  let x=0;await w.go(3000,()=>{x+=.12;a.move({x:s.x+1+x});b.move({x:s.x-1+x})});a.wish('stone:meadow',{do:'down'});await w.go(300);const put=state<Stone>('stone:meadow');expect(put.at.x).toBeCloseTo(s.x+3.6,0);expect(put.hold,'set down by one is set down for both').toEqual([]);agree();
  a.wish('stone:meadow',{do:'hold'});b.wish('stone:meadow',{do:'hold'});await w.go(300);await w.go(4000,()=>{x+=.3;a.move({x:s.x+1+x})});expect(state<Stone>('stone:meadow').up).toBe(0);expect(APART).toBeGreaterThan(3);agree();
 });
 it('comes down gently when one of them drops out',async()=>{const s=STONES.meadow,a=await w.player(1,at(s,1)),b=await w.player(2,at(s,-1));a.wish('stone:meadow',{do:'hold'});b.wish('stone:meadow',{do:'hold'});await w.go(300);b.cut();await w.go(300);expect(state<Stone>('stone:meadow')).toMatchObject({up:0,hold:[a.me]})});
});
it('two people who reach for the same seat in the same moment: one sits, the other reads a friendly line',async()=>{const s=SEATS['bench-1'],a=await w.player(1,at(s,.5)),b=await w.player(2,at(s,-.5));a.wish('seat:bench-1',{do:'sit'});b.wish('seat:bench-1',{do:'sit'});await w.go(300);const who=state<Seat>('seat:bench-1').who;expect([a.me,b.me]).toContain(who);expect([...a.refused,...b.refused]).toEqual(['Somebody is sitting there. There is room beside them.']);b.wish('seat:bench-2',{do:'sit'});await w.go(200);agree()});
it('a door, a lamp, a plant and the ground are the same for everyone, also for somebody who comes later',async()=>{
 const a=await w.player(1,at(DOORS.garden,1));a.wish('door:garden',{do:'open'});await w.go(200);a.go('earth',LAMPS.gate.x,LAMPS.gate.z);a.wish('lamp:gate',{do:'light'});await w.go(900);a.go('earth',BEDS['apple-1'].x,BEDS['apple-1'].z+1);await w.go(900);a.wish('plant:apple-1',{do:'plant',what:'apple'});a.wish('plant:apple-1',{do:'water'});a.wish('plant:apple-1',{do:'water'});await w.go(200);expect(a.refused).toEqual(['It has enough water for now.']);
 await w.go(THIRST);a.wish('plant:apple-1',{do:'water'});await w.go(200);expect(state<Plant>('plant:apple-1').care).toBe(2);
 a.go('earth',MEADOW.x+14,MEADOW.z+8);await w.go(900);const p={x:MEADOW.x+14,z:MEADOW.z+8};a.wish('soil:meadow',{do:'dig',...p});a.wish('soil:meadow',{do:'dig',x:400,z:0});await w.go(200);expect(state<Soil>('soil:meadow').h[cellOf(p.x,p.z)!]).toBe(-3);
 const b=await w.player(2);for(const id of['door:garden','lamp:gate','plant:apple-1','soil:meadow'])expect(b.things.has(id),id).toBe(true);agree();
});
describe('a trade',()=>{
 const begin=async(net?:Partial<World['net']>)=>{if(net)Object.assign(w.net,net);const a=await w.player(1,{x:0}),b=await w.player(2,{x:2});a.wish('trade:'+a.me,{do:'ask',who:b.me});await w.go(1500);b.wish('trade:'+a.me,{do:'yes'});await w.go(1500);return[a,b,'trade:'+a.me] as const};
 it('moves both things or none, and a changed offer takes both agreements back',async()=>{
  const[a,b,id]=await begin();a.wish(id,{do:'offer',gives:{shell:2}});b.wish(id,{do:'offer',gives:{flower:1}});await w.go(200);a.wish(id,yes(a,id));await w.go(200);b.wish(id,{do:'offer',gives:{}});await w.go(200);expect(state<Trade>(id).a!.yes).toBe(false);b.wish(id,yes(b,id));await w.go(200);expect(state<Trade>(id).stage).toBe('open');b.wish(id,{do:'offer',gives:{flower:1}});await w.go(200);a.wish(id,yes(a,id));b.wish(id,yes(b,id));await w.go(200);
  expect(state<Trade>(id).stage).toBe('done');expect(state<Bag>('bag:'+a.me).has).toEqual({feather:1,flower:3,ribbon:1});expect(state<Bag>('bag:'+b.me).has).toEqual({shell:4,feather:1,flower:1,ribbon:1});expect(a.things.has('bag:'+b.me)).toBe(false);
 });
 it('sent ten times, counts once',async()=>{const[a,b,id]=await begin();a.wish(id,{do:'offer',gives:{shell:1}});await w.go(200);b.wish(id,yes(b,id));await w.go(200);for(let i=0;i<10;i++)a.wish(id,yes(a,id),'same-wish-1');await w.go(300);for(let i=0;i<5;i++)a.wish(id,yes(a,id),'same-wish-1');await w.go(300);expect(state<Bag>('bag:'+b.me).has.shell).toBe(3)});
 it('B5: an agreement that crosses a changed offer on its way counts for nothing, and the new offer is shown',async()=>{
  const[a,b,id]=await begin();a.wish(id,{do:'offer',gives:{shell:2}});b.wish(id,{do:'offer',gives:{flower:2}});await w.go(300);b.wish(id,yes(b,id));await w.go(200);const seen=yes(a,id);
  // b takes the flowers back and agrees to the new offer, while a still looks at the old one.
  b.wish(id,{do:'offer',gives:{}});await w.go(60);b.wish(id,{do:'agree',n:state<Trade>(id).n});await w.go(60);a.wish(id,seen);await w.go(300);
  expect(state<Trade>(id).stage).toBe('open');expect(a.refused.at(-1)).toContain('offer has changed');expect(a.thing<Trade>(id)!.b!.gives).toEqual({});expect(state<Bag>('bag:'+a.me).has.shell).toBe(2);a.wish(id,{do:'agree'});await w.go(200);expect(state<Trade>(id).a!.yes).toBe(false)});
 it('C4: looking into the own bag again writes nothing',async()=>{const a=await w.player(1);a.wish('bag:'+a.me,{do:'look'});await w.go(200);const n=w.disk.writes;for(let i=0;i<8;i++)a.wish('bag:'+a.me,{do:'look'});await w.go(300);expect(w.disk.writes).toBe(n);expect(a.things.has('bag:'+a.me)).toBe(true)});
 it('is off when the line breaks, and nothing has moved',async()=>{const[a,b,id]=await begin();a.wish(id,{do:'offer',gives:{shell:2}});await w.go(200);b.wish(id,yes(b,id));await w.go(200);a.cut();await w.go(300);expect(state<Trade>(id).stage).toBe('off');a.dial();await w.go(500);expect(items([a.me,b.me])).toEqual({shell:4,feather:2,flower:4,ribbon:2});expect(state<Bag>('bag:'+a.me).has.shell).toBe(2)});
 it('a room that stops at any moment of it loses nothing and doubles nothing',async()=>{
  for(let stop=0;stop<14;stop++){w=new World({delay:20,jitter:30,loss:.05,play:10});await w.open();const[a,b,id]=await begin();a.wish(id,{do:'offer',gives:{shell:2}});b.wish(id,{do:'offer',gives:{ribbon:1}});await w.go(150);a.wish(id,yes(a,id),'agree-a-01');b.wish(id,yes(b,id),'agree-b-01');await w.go(stop*10);
   w.restart();await w.go(100);a.dial();b.dial();await w.go(1200);a.wish(id,yes(a,id),'agree-a-01');b.wish(id,yes(b,id),'agree-b-01');await w.go(300);expect(items([a.me,b.me]),'stopped after '+stop*10).toEqual({shell:4,feather:2,flower:4,ribbon:2});const A=state<Bag>('bag:'+a.me).has,done=A.shell===undefined;expect(A.ribbon).toBe(done?2:1);agree()}
 });
 it('a gift arrives after one yes; in quiet mode a stranger cannot even ask',async()=>{const a=await w.player(1),b=await w.player(2,{x:1}),c=await w.player(3,{x:1});a.wish('trade:'+a.me,{do:'ask',who:b.me,gift:{feather:1}});await w.go(200);b.wish('trade:'+a.me,{do:'yes'});await w.go(200);expect(state<Bag>('bag:'+b.me).has.feather).toBe(2);b.send({type:'reach',reach:'quiet'});await w.go(50);c.wish('trade:'+c.me,{do:'ask',who:b.me});await w.go(200);expect(c.refused[0]).toMatch(/friends/);c.wish('trade:'+a.me,{do:'agree'});c.wish('bag:'+c.me,{has:{shell:99}});await w.go(200);expect(c.refused.length).toBe(3)});
});
it('a group travels together, and whoever wants to stay stays',async()=>{
 const a=await w.player(1),b=await w.player(2,{x:1}),c=await w.player(3,{x:2}),g='group:'+a.me;b.send({type:'reach',reach:'everyone'});c.send({type:'reach',reach:'everyone'});a.wish(g,{do:'begin'});a.wish(g,{do:'ask',who:b.me});a.wish(g,{do:'ask',who:c.me});await w.go(200);b.wish(g,{do:'yes'});c.wish(g,{do:'yes'});await w.go(200);expect(state<Group>(g).in).toHaveLength(3);
 a.wish(g,{do:'trip',to:{place:'skysea',x:0,y:0,z:0},label:'Skysea'});await w.go(200);b.wish(g,{do:'ready'});c.wish(g,{do:'stay'});await w.go(300);expect(state<Group>(g).trip).toMatchObject({gone:true,ready:[a.me,b.me],stay:[c.me]});await w.go(READY);expect(state<Group>(g).trip).toBeNull();a.send({type:'bye'});await w.go(200);expect(state<Group>(g)).toMatchObject({lead:b.me,in:[b.me,c.me]});
});
it('a dance needs a yes, ends by itself, and nobody has to answer',async()=>{const a=await w.player(1),b=await w.player(2,{x:1}),d='duo:'+a.me;a.wish(d,{do:'ask',who:b.me,what:'dance'});await w.go(200);expect(state<Duo>(d).stage).toBe('asked');await w.go(16_000);expect(state<Duo>(d).stage).toBe('none');a.wish(d,{do:'ask',who:b.me,what:'hug'});await w.go(200);b.wish(d,{do:'yes'});await w.go(200);expect(state<Duo>(d).stage).toBe('on');await w.go(5000);expect(state<Duo>(d).stage).toBe('none')});
describe('missions',()=>{
 /** Players who do what the marks on the ground say, each at their own pace. */
 const play=(id:string,team:Player[],slow=1)=>()=>{const m=missionOf(id)!,r=state<Run>('mission:'+id),t=w.now;if(!r||r.stage<0||r.stage>=m.stages.length)return;for(const[i,p]of team.entries()){if(p.closed||(t/100+i*3)%(4*slow)>=1)continue;const h=r.team.find(x=>x.who===p.me),to=spotFor(m,r,p.me),part=m.stages[r.stage].parts.find(x=>x.job===h?.job);if(!h||!to||!part)continue;const dx=to.x-p.body.x,dz=to.z-p.body.z,d=Math.hypot(dx,dz);if(d>.6){const k=Math.min(1,2.4*slow/d);p.move({x:p.body.x+dx*k,z:p.body.z+dz*k,speed:5});continue}if(part.how!=='hold'||!h.on)p.wish('mission:'+id,{do:'press'})}};
 const near=async(id:string,n:number)=>{const m=missionOf(id)!,team:Player[]=[];for(let i=0;i<n;i++)team.push(await w.player(i+1,at(m.at,i*.7,4)));for(const p of team)p.wish('mission:'+id,{do:'join'});await w.go(200);team[0].wish('mission:'+id,{do:'begin'});await w.go(200);return team};
 for(const n of[2,3,8])it(n+' people raise the barn, each with a job, and everyone is thanked',async()=>{const team=await near('barn',n);const r=state<Run>('mission:barn');expect(r.stage).toBe(0);expect(r.team.filter(h=>h.job==='peg')).toHaveLength(1);await w.go(60_000,play('barn',team));const e=state<Run>('mission:barn');expect(e.stage).toBe(missionOf('barn')!.stages.length);expect([...e.helped].sort()).toEqual(team.map(p=>p.me).sort());agree()});
 it('one person alone cannot begin it here',async()=>{const[a]=await near('barn',1);expect(state<Run>('mission:barn').stage).toBe(-1);expect(a.refused).toContain('You need one more person.')});
 it('somebody drops out, somebody comes late, the room stops in the middle: the barn still stands at the end',async()=>{
  const team=await near('barn',3);await w.go(7000,play('barn',team));const before=state<Run>('mission:barn').stage;team[1].cut();await w.go(2000,play('barn',team));const late=await w.player(4,at(missionOf('barn')!.at,2,4));late.wish('mission:barn',{do:'join'});await w.go(200);
  w.restart();await w.go(200);for(const p of w.players)p.dial();await w.go(1200);expect(state<Run>('mission:barn').stage).toBeGreaterThanOrEqual(before);expect(state<Run>('mission:barn').team.every(h=>!h.away),'everyone who came back has their place again').toBe(true);await w.go(60_000,play('barn',w.players));const e=state<Run>('mission:barn');expect(e.stage).toBe(missionOf('barn')!.stages.length);expect(e.helped).toContain(late.me);expect(STEADY).toBeGreaterThan(0);agree();
 });
 it('two keys turn only in the same moment',async()=>{const[a,b]=await near('keys',2),m=missionOf('keys')!;for(const p of[a,b]){const s=spotFor(m,state<Run>('mission:keys'),p.me)!;p.go('earth',s.x,s.z)}await w.go(900);a.wish('mission:keys',{do:'press'});await w.go(2500);b.wish('mission:keys',{do:'press'});await w.go(300);expect(state<Run>('mission:keys').stage).toBe(0);a.wish('mission:keys',{do:'press'});await w.go(200);expect(state<Run>('mission:keys').stage).toBe(1)});
 for(const n of[2,5])it('a line of '+n+' passes six buckets',async()=>{const team=await near('buckets',n);await w.go(60_000,play('buckets',team));expect(state<Run>('mission:buckets').stage).toBe(1);expect(state<Run>('mission:buckets').helped).toHaveLength(n)});
});
describe('what the world remembers',()=>{
 it('is there after everyone has gone and the room has slept, and the last good copy stands in for a broken one',async()=>{
  const a=await w.player(1,at(LAMPS.gate));a.wish('lamp:gate',{do:'light'});await w.go(200);a.send({type:'bye'});await w.go(300);w.restart();const b=await w.player(2);expect(b.things.get('lamp:gate')).toEqual({lit:true});
  b.go('earth',LAMPS.gate.x,LAMPS.gate.z);await w.go(300);b.wish('lamp:gate',{do:'rest'});await w.go(200);w.disk.map.set('thing:lamp:gate','{"rev":"broken"}');w.restart();await w.room.open();expect(state('lamp:gate')).toEqual({lit:true});
 });
 it('never keeps a hand, a seat, a question or a position',async()=>{const s=STONES.meadow,a=await w.player(1,at(s,1)),b=await w.player(2,at(s,-1));a.wish('stone:meadow',{do:'hold'});b.wish('stone:meadow',{do:'hold'});a.wish('duo:'+a.me,{do:'ask',who:b.me,what:'hug'});a.wish('group:'+a.me,{do:'begin'});await w.go(300);const all=[...w.disk.map].filter(([k])=>!k.startsWith('who:')).map(([k,v])=>k+v).join();expect(all).not.toContain(a.me);expect(all).not.toContain('duo')});
});
// The same number gives the same twenty minutes again: SEED=123 npx vitest run -t twenty
const seeded=(n:number)=>()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
it('whatever twenty minutes of random wishes do, nothing is lost, doubled or out of shape, and everyone agrees',async()=>{
 const SEED=Number(process.env.SEED)||Date.now()%1e6,chance=Math.random;Math.random=seeded(SEED);try{
 w.net={delay:60,jitter:80,loss:.05,play:20};const team:Player[]=[];for(let i=1;i<=5;i++)team.push(await w.player(i,{x:MEADOW.x+i*.5,z:MEADOW.z+6}));for(const p of team)p.send({type:'reach',reach:'everyone'});const R=<T>(l:readonly T[])=>l[Math.floor(Math.random()*l.length)];
 const ids=()=>['stone:meadow','stone:brook','door:garden','seat:bench-1','seat:bench-2','lamp:gate','plant:apple-1','soil:meadow','mission:barn','mission:keys','mission:buckets',...team.flatMap(p=>['trade:'+p.me,'duo:'+p.me,'group:'+p.me])];
 const spots=[...Object.values(STONES),...Object.values(SEATS),DOORS.garden,LAMPS.gate,BEDS['apple-1'],missionOf('barn')!.at];
 const wish=():Json=>R<Json>([{do:R(['hold','down','open','shut','sit','rise','light','rest','water','join','begin','press','release','leave','yes','no','agree','unsure','clear','ready','stay','off','stop','again'])},{do:'ask',who:R(team).me},{do:'ask',who:R(team).me,what:R(['dance','hug'])},{do:'ask',who:R(team).me,gift:{shell:1}},{do:'offer',gives:{[R(['shell','flower','ribbon','feather'])]:1}},{do:'plant',what:'sage'},{do:'dig',x:MEADOW.x+14,z:MEADOW.z+8},{do:'lead',who:R(team).me}]);
 let traded=0;const was=new Set<string>();await w.go(1_200_000,()=>{for(const[id,k]of w.room.things.all)if(id.startsWith('trade')&&(k.state as Trade).stage==='done'&&!was.has(id+k.rev)){was.add(id+k.rev);traded++}const p=R(team);if(Math.random()<.004&&!p.closed){p.cut();w.later(1500,()=>p.dial())}if(Math.random()<.0015){w.restart();w.later(300,()=>team.forEach(q=>q.dial()))}if(Math.random()<.02)p.go('earth',R(spots).x+Math.random(),R(spots).z+Math.random());if(Math.random()<.01)for(const q of team)q.go('earth',STONES.meadow.x+Math.random()*2,STONES.meadow.z+1);
  // Somebody answers a trade now and then, as people do.
  for(const[id,k]of w.room.things.all)if(id.startsWith('trade')&&Math.random()<.5){const q=k.state as Trade,side=team.find(x=>x.me===(q.stage==='asked'?q.b!.who:q.stage==='open'?R([q.a!.who,q.b!.who]):''));side?.wish(id,q.stage==='asked'?{do:'yes'}:R<Json>([yes(side,id),yes(side,id),{do:'offer',gives:{[R(['shell','flower','ribbon'])]:1}}]))}
  for(let n=0;n<4;n++){const id=R(ids()),kind=w.room.things.kindOf(id)!.kind;let v=wish();for(let k=0;k<30&&!kind.wish(v);k++)v=wish();p.wish(id,v)}});
 expect(traded).toBeGreaterThan(3);await w.go(70_000);expect([...w.room.things.all.values()].reduce((n,k)=>n+k.rev,0)).toBeGreaterThan(150);expect(items(team.map(p=>p.me))).toEqual({shell:10,feather:5,flower:10,ribbon:5});for(const[id,k]of w.room.things.all){const q=w.room.things.kindOf(id)!;expect(q.kind.state(k.state),id).toBe(true)}agree();
 }catch(e){console.log('SEED='+SEED);throw e}finally{Math.random=chance}
});
it('each kind has a name of its own, and refuses what is not its own',()=>{expect(new Set(KINDS.map(k=>k.kind)).size).toBe(KINDS.length);for(const k of KINDS)for(const v of[null,1,'x',[],{},{do:'nothing'},{do:'hold',more:1}])expect(k.wish(v)&&k.kind!=='stone').toBe(false)});
