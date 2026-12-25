import {existsSync,readFileSync} from 'node:fs';
import {describe,expect,it,vi} from 'vitest';
import {bitsOf,CALLS,callOf,FLAME_OUT,fullMask,isOpen,readRun,Run,runOf,runTag,withoutRun,withRun,type Actor,type Event,type View} from '../src/worlds/skysea/calls';
import {CALL_IDS,EDGE,freshSave,Land,readSave} from '../src/worlds/skysea/plan';
import {buildPlaces} from '../src/worlds/skysea/places';
import {plantTrees} from '../src/worlds/skysea/plan';
import {POSTS,HOME_DOOR} from '../src/worlds/skysea/callscene';
import {Day,readDay,TASKS,tasksFor,today,type Now,type TaskId} from '../src/worlds/skysea/days';
import {readMessage,tabsCompany,type MatePose,type Wire} from '../src/worlds/skysea/company';
import {backFrom,CALLING,DOORS,doorNear,doorState,fromDoor,nextDoor,outOf} from '../src/worlds/skysea/tide-doors';
import {readPeer,readPose,readSync,wirePlace} from '../src/multiplayer/live/protocol';
import {placeName,placeRoute} from '../src/multiplayer/live/places';

const TOP=41,actor=(x:number,z:number,o:Partial<Actor>={}):Actor=>({id:'me',x,y:0,z,speed:0,riding:false,...o});
const view=(me:Actor,o:Partial<View>={}):View=>({me,stag:null,others:[],top:TOP,...o});
/** Someone who does exactly what each step asks, by the same rules the game uses. */
function answer(r:Run,o:Partial<View>={}){
 let t=0;const seen:Event[]=[];
 while(!r.done&&t++<4000){const s=r.step!,p=r.targets()[0];let me=actor(p.x,p.z,{y:p.top?TOP:0,riding:s.kind==='ride'}),v=view(me,o);
  if(s.kind==='pair')v=view(actor(s.spots[0].x,s.spots[0].z),{stag:s.spots[1],...o});
  if(s.kind==='lead'){const q=r.strays.find(q=>q.by==='me');if(q){const d=Math.hypot(s.home.x-q.x,s.home.z-q.z)||1,k=Math.min(d,5);me=actor(q.x+(s.home.x-q.x)/d*k,q.z+(s.home.z-q.z)/d*k,{speed:4});v=view(me,o)}}
  const use=r.offer(v);if(use)seen.push(...use.use());seen.push(...r.tick(.1,v))}
 return seen;
}
describe('The calls',()=>{
 it('can each be answered alone, from start to finish',()=>{for(const c of CALLS){const r=new Run(c),e=answer(r);expect(r.done,c.id).toBe(true);expect(r.mask).toBe(fullMask(c));expect(e.filter(x=>x==='done')).toHaveLength(1)}});
 it('keep the order of the save, and two wait for others',()=>{
  expect(CALLS.map(c=>c.id)).toEqual([...CALL_IDS]);const gate=callOf('gate')!;expect(isOpen(gate,['lamps','bell'])).toBe(false);expect(isOpen(gate,['lamps','bell','herd'])).toBe(true);expect(CALLS.filter(c=>isOpen(c,[]))).toHaveLength(6);expect(isOpen(callOf('dawn')!,['lamps','bell','meadow','gallop','herd'])).toBe(false);expect(isOpen(callOf('dawn')!,['lamps','bell','meadow','gallop','herd','shell'])).toBe(true);
 });
 it('goes on after a reload where it stopped, each call by itself, until it is answered',()=>{const lamps=callOf('lamps')!,bell=callOf('bell')!;let runs=withRun([],{call:lamps,mask:3});runs=withRun(runs,{call:bell,mask:1});runs=withRun(runs,{call:lamps,mask:7});
  const back=readSave(JSON.stringify({...freshSave(),runs})).runs;expect(readRun(back.at(-1))?.call.id).toBe('lamps');expect(new Run(lamps,runOf(back,'lamps')).count).toEqual({done:3,of:5});expect(runOf(back,'bell')).toBe(1);expect(runOf(withoutRun(back,'lamps'),'lamps')).toBe(0);
  expect(readSave(JSON.stringify({runs:['x','lamps:zz',4,'lamps:3']})).runs).toEqual(['lamps:3']);expect(readSave('{}').runs).toEqual([])});
 it('fit the number that is sent to others',()=>{for(const c of CALLS){expect(c.steps.reduce((n,s)=>n+bitsOf(s),0)).toBeLessThanOrEqual(16);const tag=runTag(c.id,fullMask(c));expect(readRun(tag)).toEqual({call:c,mask:fullMask(c)});expect('skysea:'+tag).toMatch(/^[a-z0-9:-]{1,64}$/)}});
 it('refuse a tag that is not a call',()=>{for(const t of[null,3,'','lamps','lamps:','lamps:fffff','nobody:1','lamps:ffff','LAMPS:1'])expect(readRun(t)).toBeNull()});
 it('stand on open ground: nothing asked for is inside a tree, a wall or the mist',()=>{
  // The stone's lettering is drawn on a canvas, which does not matter here.
  const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true});vi.stubGlobal('document',{createElement:()=>({width:0,height:0,getContext:()=>ctx})});
  const land=new Land(),world=buildPlaces(land,plantTrees());vi.unstubAllGlobals();
  for(const c of CALLS)for(const s of c.steps){const at=s.kind==='tend'?s.spots:s.kind==='light'?[s.source,...s.spots]:s.kind==='pair'?s.spots:s.kind==='ride'?s.rings:s.kind==='lead'?[...s.strays,s.home]:[s.at];
   for(const p of at){expect(Math.hypot(p.x,p.z),c.id).toBeLessThan(EDGE-8);if(s.kind==='lead'&&p===s.home)continue;expect(c.steps.length).toBeGreaterThan(1);const reach='r'in s?s.r:5.5;
    let free=0;for(let a=0;a<12;a++)for(const k of[.3,.7]){const x=p.x+Math.sin(a/2)*reach*k,z=p.z+Math.cos(a/2)*reach*k;if(!world.posts.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+.4))free++}
    expect(free,`${c.id}/${s.id} ${p.x.toFixed(0)},${p.z.toFixed(0)}`).toBeGreaterThan(8)}}
  for(const p of[...POSTS,HOME_DOOR])expect(world.posts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+1),JSON.stringify(p)).toBe(false);
 });
 it('never promise a reward, a price, a ceremony or a real place',()=>expect(JSON.stringify(CALLS)).not.toMatch(/\bXP\b|token|reward|\bearn\b|\$\d|ceremon|sacred|Black Mountain/i));
});
describe('Answering together',()=>{
 const lamps=callOf('lamps')!;
 it('two people split the bowls and both see all five lit',()=>{
  const a=new Run(lamps),b=new Run(lamps),s=lamps.steps[0];if(s.kind!=='light')throw Error();const at=(p:{x:number;z:number})=>view(actor(p.x,p.z));
  a.offer(at(s.source))!.use();b.offer(at(s.source))!.use();for(const i of[0,1,2])a.offer(at(s.spots[i]))!.use();for(const i of[3,4])b.offer(at(s.spots[i]))!.use();
  expect(a.index).toBe(0);const ea=a.join(b.mask),eb=b.join(a.mask);expect(ea).toContain('step');expect(eb).toContain('step');expect(a.mask).toBe(b.mask);expect(a.index).toBe(1);
 });
 it('joining is safe in any order and never undoes anything',()=>{const r=new Run(lamps);r.join(5);r.join(1);r.join(5);expect(r.mask).toBe(5);r.join(2);expect(r.mask).toBe(7)});
 it('a run that is already over does not finish for someone who has not begun',()=>{const r=new Run(lamps);expect(r.join(fullMask(lamps))).toEqual([]);expect(r.mask).toBe(0);r.join(1);expect(r.join(fullMask(lamps))).toContain('done')});
 it('two chimes need two: a friend, or the stag, never one person',()=>{
  const bell=callOf('bell')!,s=bell.steps[2];if(s.kind!=='pair')throw Error();const [p,q]=s.spots,run=()=>new Run(bell,3),go=(r:Run,v:View)=>{for(let i=0;i<40;i++)r.tick(.1,v)};
  const alone=run();go(alone,view(actor(p.x,p.z)));expect(alone.index).toBe(2);const mate=run();go(mate,view(actor(p.x,p.z),{others:[actor(q.x,q.z,{id:'b'})]}));expect(mate.index).toBe(3);const stag=run();go(stag,view(actor(p.x,p.z),{stag:q}));expect(stag.index).toBe(3);
 });
 it('a friend can take the next ring',()=>{const g=callOf('gallop')!,s=g.steps[0];if(s.kind!=='ride')throw Error();const r=new Run(g);r.tick(.1,view(actor(s.rings[0].x,s.rings[0].z,{riding:true})));r.tick(.1,view(actor(0,0,{riding:true}),{others:[actor(s.rings[1].x,s.rings[1].z,{id:'b',riding:true})]}));expect(r.ring).toBe(2)});
 it('a stray a friend has called walks with the friend here too',()=>{const h=callOf('herd')!,s=h.steps[0];if(s.kind!=='lead')throw Error();const r=new Run(h),p=s.strays[0],b=(o:Partial<Actor>)=>view(actor(0,0),{others:[actor(p.x,p.z,{id:'b',...o})]});r.tick(.1,b({}));expect(r.strays[0].by).toBeNull();r.tick(.1,b({act:'heart'}));expect(r.strays[0].by).toBe('b')});
});
describe('What can go wrong in a call',()=>{
 it('the flame dies at a gallop and can be taken again from a lit bowl',()=>{const c=callOf('lamps')!,s=c.steps[0];if(s.kind!=='light')throw Error();const r=new Run(c),at=(p:{x:number;z:number},speed=0)=>view(actor(p.x,p.z,{speed}));r.offer(at(s.source))!.use();r.offer(at(s.spots[0]))!.use();expect(r.tick(.1,at(s.spots[0],FLAME_OUT+1))).toContain('out');expect(r.flame).toBe(false);expect(r.offer(at(s.spots[1]))).toBeNull();expect(r.offer(at(s.spots[0]))!.label).toBe('Take the flame')});
 it('strays are lost to a gallop, not to a walk',()=>{const c=callOf('herd')!,s=c.steps[0];if(s.kind!=='lead')throw Error();const p=s.strays[0],r=new Run(c),v=(speed:number)=>view(actor(p.x,p.z,{speed}));r.tick(.1,v(0));r.offer(v(0))!.use();for(let i=0;i<20;i++)r.tick(.1,v(5));expect(r.strays[0].by).toBe('me');const e:Event[]=[];for(let i=0;i<20;i++)e.push(...r.tick(.1,v(12)));expect(e).toContain('scatter');expect(r.strays[0].by).toBeNull()});
 it('the rings fade and begin again',()=>{const c=callOf('gallop')!,s=c.steps[0];if(s.kind!=='ride')throw Error();const r=new Run(c);r.tick(.1,view(actor(s.rings[0].x,s.rings[0].z,{riding:true})));expect(r.ring).toBe(1);let late=false;for(let t=0;t<s.secs+1;t++)late||=r.tick(1,view(actor(0,0))).includes('late');expect(late).toBe(true);expect(r.ring).toBe(0)});
 it('the ring ride leaves time to spare at the slower gallop of a shared world',()=>{const s=callOf('gallop')!.steps[0];if(s.kind!=='ride')throw Error();let d=0;for(let i=1;i<s.rings.length;i++)d+=Math.hypot(s.rings[i].x-s.rings[i-1].x,s.rings[i].z-s.rings[i-1].z);expect(d/9.5).toBeLessThan(s.secs*.7);expect(d/12.8).toBeGreaterThan(s.secs*.3)});
});
describe('Company in this browser',()=>{
 const room=()=>{const ears=new Set<(m:unknown)=>void>();return():Wire=>({post:m=>{const c=JSON.parse(JSON.stringify(m));ears.forEach(f=>f(c))},listen:f=>{ears.add(f);return()=>ears.delete(f)},close:()=>{}})};
 const pose:MatePose={x:1,y:2,z:3,yaw:0,speed:4,act:'sit',run:'lamps:3'};
 it('sees the other, hears the call they answer, and forgets them when they leave or fall silent',()=>{
  let t=1000;const wire=room(),a=tabsCompany('aaaaaaaa',wire(),()=>t),b=tabsCompany('bbbbbbbb',wire(),()=>t);a.move(pose);expect(b.mates()).toMatchObject([{id:'aaaaaaaa',x:1,act:'sit',run:'lamps:3'}]);expect(a.mates()).toEqual([]);
  b.move({...pose,run:null});expect(a.mates()).toHaveLength(1);b.close();expect(a.mates()).toEqual([]);t+=6000;expect(b.mates()).toEqual([]);
 });
 it('drops anything that is not an exact message',()=>{const ok={v:'lemuria.skysea.company.v1',id:'aaaaaaaa',seq:1,pose};expect(readMessage(ok)).toEqual(ok);for(const bad of[null,'x',{...ok,extra:1},{...ok,v:'x'},{...ok,id:'<b>'},{...ok,seq:0},{...ok,pose:{...pose,x:NaN}},{...ok,pose:{...pose,x:9e9}},{...ok,pose:{...pose,act:'fly'}},{...ok,pose:{...pose,run:'<img>'}},{...ok,pose:{...pose,name:'x'}}])expect(readMessage(bad)).toBeNull()});
});
describe('Company in a shared world',()=>{
 const id='11111111-1111-4111-8111-111111111111',raw={place:'skysea:bell:3',x:1,y:0,z:2,yaw:0,speed:1,act:'sit'};
 it('keeps everyone in one place, whatever call they answer',()=>{const p=readPose(raw)!;expect(p.place).toBe('skysea');expect(p.run).toBe('bell:3');expect(wirePlace(p)).toBe('skysea:bell:3');expect(readPose({...raw,place:'earth'})).toMatchObject({place:'earth'});expect(readPeer({...raw,id,name:'Ada',voice:'off',state:'online',at:1})).toMatchObject({place:'skysea',run:'bell:3'});
  expect(readSync({now:1,id,at:{place:'skysea:bell:3',x:0,z:0},cursor:0,events:[],peers:[]})!.at.place).toBe('skysea')});
 it('has a name and a way there, so friends can follow each other in',()=>{expect(placeName('skysea')).toBe('Skysea');expect(placeRoute('skysea')).toBe('/worlds/skysea');expect(placeRoute('skysea:x')).toBeNull()});
});
describe('Tide doors in Living Earth',()=>{
 it('one door for each call, apart from each other',()=>{expect(DOORS.map(d=>d.id)).toEqual([...CALL_IDS]);for(const a of DOORS)for(const b of DOORS)if(a!==b)expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeGreaterThan(40)});
 it('sets a traveller down by the same door, not asked again at once, facing the land',()=>{for(const d of DOORS){const o=outOf(d);expect(doorNear(o)).toBeNull();expect(doorNear(o,CALLING)).toBe(d);expect(Math.hypot(o.to.x-d.x,o.to.z-d.z)).toBeGreaterThan(Math.hypot(o.x-d.x,o.z-d.z))}});
 it('knows what is open, waiting and answered',()=>{expect(nextDoor([])!.id).toBe('lamps');expect(doorState(DOORS[5],[])).toBe('waiting');expect(doorState(DOORS[5],['lamps','bell','herd'])).toBe('open');expect(nextDoor([...CALL_IDS])).toBeNull()});
 it('believes only what a door really carries',()=>{expect(fromDoor({through:{door:'bell',tabs:true}})).toEqual({door:'bell',tabs:true});expect(backFrom({tide:{door:'bell',answered:'bell',tabs:'yes'}})).toEqual({door:'bell',answered:'bell',tabs:false});for(const s of[null,'x',{through:{door:'nowhere'}},{tide:{}},{usr:1}]){expect(fromDoor(s)).toBeNull();expect(backFrom(s)).toBeNull()}});
 const file=new URL('../../assets/export/worlds/living-earth/world.json',import.meta.url);
 it.runIf(existsSync(file))('stand clear of every building, garden and work site',()=>{
  const w=JSON.parse(readFileSync(file,'utf8')) as {buildings:{id:string;x:number;z:number;w:number;d:number;yaw:number}[];civic:{x:number;z:number;r:number}[];grounds:{garden:{x:number;z:number;r:number};sanctuary:{x:number;z:number;r:number}}};
  for(const d of DOORS)for(const p of[d,outOf(d)]){for(const b of w.buildings){const dx=p.x-b.x,dz=p.z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw),u=dx*c-dz*s,v=dx*s+dz*c;expect(Math.abs(u)<b.w/2+2&&Math.abs(v)<b.d/2+2,d.id+' '+b.id).toBe(false)}
   for(const q of w.civic)expect(Math.hypot(p.x-q.x,p.z-q.z),d.id).toBeGreaterThan(q.r+3);for(const g of[w.grounds.garden,w.grounds.sanctuary])expect(Math.max(Math.abs(p.x-g.x),Math.abs(p.z-g.z)),d.id).toBeGreaterThan(g.r+1)}
 });
});
describe('Skysea save',()=>{
 it('keeps answered calls, and reads a save from before there were any',()=>{const s=freshSave();s.calls=['bell'];expect(readSave(JSON.stringify(s)).calls).toEqual(['bell']);expect(readSave('{"found":["stone"],"ended":false}')).toMatchObject({found:['stone'],calls:[]});expect(readSave('{"calls":["bell","bell","x",3]}').calls).toEqual(['bell'])});
});
describe('Today’s small tasks',()=>{
 const now=(o:Partial<Now>={}):Now=>({x:0,z:46,riding:false,speed:0,ground:true,high:false,resting:false,top:false,names:false,mates:[],...o}),withTask=(id:TaskId)=>{for(let i=1;i<29;i++){const d='2026-06-'+String(i).padStart(2,'0');if(tasksFor(d).some(t=>t.id===id))return d}throw Error(id)};
 it('are three different ones, the same for everyone that day, and never yesterday’s',()=>{for(let i=0;i<60;i++){const at=(k:number)=>tasksFor(today(new Date(2026,0,1+k))).map(t=>t.id),a=at(i),b=at(i+1);expect(new Set(a).size).toBe(3);expect(a.filter(x=>b.includes(x))).toEqual([]);expect(at(i)).toEqual(a)}for(const t of TASKS)expect(withTask(t.id)).toBeTruthy()});
 it('count what was really done, and travel is not walking',()=>{const d=withTask('walk'),q=new Day(null,()=>d);q.tick(.1,now());for(let i=1;i<=10;i++)q.tick(.1,now({z:46+i}));expect(q.list(false).find(t=>t.id==='walk')!.got).toBe(10);q.tick(.1,now({z:-150}));expect(q.list(false).find(t=>t.id==='walk')!.got).toBe(10);let done=0;for(let i=0;i<400;i++)done+=q.tick(.1,now({z:-150+i})).filter(t=>t.id==='walk').length;expect(done).toBe(1)});
 it('a leap counts once, and only from the saddle',()=>{const d=withTask('leap'),q=new Day(null,()=>d);for(let i=0;i<5;i++){q.tick(.1,now({riding:true}));q.tick(.1,now({riding:true,ground:false}));q.tick(.1,now({riding:true,ground:false}))}expect(q.log.done).toContain('leap')});
 it('riding together is asked only when someone is here',()=>{const q=new Day(null,()=>'2026-06-01'),m={x:4,z:0,act:'sit',speed:8};expect(q.list(false)).toHaveLength(3);expect(q.list(true)).toHaveLength(4);for(let i=0;i<120;i++)q.tick(.1,now({x:i,z:0,riding:true,speed:8,mates:[{...m,x:i+4}]}));expect(q.log.done).toContain('beside')});
 it('start again with a new date, and read back only what is real',()=>{let d='2026-06-01';const q=new Day({on:'2026-06-01',done:['tide']},()=>d);expect(q.log.done).toEqual(['tide']);d='2026-06-02';q.tick(.1,now());expect(q.log).toEqual({on:d,done:[]});expect(readDay({on:'2026-06-01',done:['tide','x']})).toEqual({on:'2026-06-01',done:['tide']});for(const bad of[null,3,{on:'x',done:[]},{on:'2026-06-01'}])expect(readDay(bad)).toBeNull();expect(new Day(readDay({on:'2020-01-01',done:['tide']}),()=>d).log.done).toEqual([])});
 it('promise nothing',()=>expect(JSON.stringify(TASKS)).not.toMatch(/\bXP\b|token|reward|\bearn\b|streak/i));
});
