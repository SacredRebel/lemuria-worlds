// The passport and the gates of the fantasy worlds: whose save is whose, what travels, and the way there and back.
import {existsSync,readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {accountMarks,clearWorlds,pagesOf,WORLD_KEYS,worldKey,worldStore,type Passport} from '../src/game/multiverse/passport';
import {ALL_GATES,backThrough,cameThrough,gateNear,home,into,isBuilt,outOf,progressLine} from '../src/game/multiverse/worlds';
import {LYRA_PASSPORT} from '../src/worlds/lyra/passport';
import {DREAM_PASSPORT} from '../src/worlds/infinite-dream/passport';
import {CELESTIAL_PASSPORT} from '../src/worlds/celestial/passport';
import {STAR_CALENDAR_PASSPORT} from '../src/worlds/star-calendar/passport';
import {readSave as readLyra,freshSave as freshLyra} from '../src/worlds/lyra/journey';
import {readSave as readCelestial,freshSave as freshCelestial} from '../src/worlds/celestial/plan';
import {dial,doneCount,readMine,readShared,MISSIONS} from '../src/worlds/star-calendar/missions';
import {NOTE_IDS} from '../src/worlds/star-calendar/records';
import {placeProgressKey,validPlaceId} from '../src/game/place-interactions';
import {mergeProgress,parseSave} from '../src/shared/game-save';
import {addToDevice,clearDevice,deviceProgress,deviceSave} from '../src/game/account-progress';
import {holdWorld} from '../src/game/world-rest';
import {placeFor} from '../src/game/dashboard/places';
import {noteOldSaves} from '../src/game/multiverse/old-saves';
import {LYRA_GATE} from '../src/worlds/lyra/gate';
import {DOORS} from '../src/worlds/skysea/tide-doors';
import {toLocal} from '../src/worlds/living-earth/terrain';
import {LESSONS} from '../src/worlds/living-earth/tale/lessons';
import {KEEPS,PEOPLE as TALE,SITES,TAKES} from '../src/worlds/living-earth/tale/places';
const memory=(from:Record<string,string>={})=>{const m=new Map(Object.entries(from));return{m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}};
type Case={p:Passport;little:string;much:string;fresh:string};
const star=(marks:string[])=>STAR_CALENDAR_PASSPORT.fold(null,marks)!;
const CASES:Case[]=[
 {p:LYRA_PASSPORT,little:JSON.stringify({...freshLyra(),done:3,step:1}),much:JSON.stringify({...freshLyra(),done:12}),fresh:JSON.stringify(freshLyra())},
 {p:DREAM_PASSPORT,little:JSON.stringify({done:['U1'],ride:true}),much:JSON.stringify({done:['U1','M4','J4'],ride:true}),fresh:JSON.stringify({done:[]})},
 {p:CELESTIAL_PASSPORT,little:JSON.stringify({...freshCelestial(),gate:2,mask:3}),much:JSON.stringify({...freshCelestial(),gate:7}),fresh:JSON.stringify(freshCelestial())},
 {p:STAR_CALENDAR_PASSPORT,little:star(['Mission '+MISSIONS[1].id]),much:star(['Mission '+MISSIONS[6].id,'Note '+NOTE_IDS[2]]),fresh:JSON.stringify({shared:{v:1,facts:[],dials:{},finds:{}},mine:{}})},
];
describe.each(CASES.map(c=>[c.p.id,c] as const))('The passport of %s',(id,{p,little,much,fresh})=>{
 const key=WORLD_KEYS[p.id],marks=(raw:string|null)=>p.marks(raw).sort();
 it('has marks and records that the account save accepts whole',()=>{expect(new Set(p.all).size).toBe(p.all.length);const places:Record<string,{entered:boolean;rooms:string[]}>={};for(const q of pagesOf(p)){expect(validPlaceId(q.place)).toBe(true);expect(q.marks.length).toBeLessThanOrEqual(32);places[q.place]={entered:true,rooms:[...q.marks]}}
  const m=memory({[placeProgressKey('a')]:JSON.stringify(places)});expect(accountMarks(m,'a',p)).toEqual(p.all);const save=parseSave(deviceSave(m,'a'));expect(save).not.toBeNull();expect(pagesOf(p).flatMap(q=>save!.progress.places[q.place].rooms).sort()).toEqual([...p.all].sort())});
 it('reads its own finished story back, all of it',()=>{const all=p.fold(null,p.all);expect(marks(all)).toEqual([...p.all].sort());expect(p.fold(null,[])).toBeNull();for(const bad of['','{','null','[]','{"v":9}','7'])expect(p.marks(bad)).toEqual([])});
 it('keeps guest and accounts apart, and leaves the old key to the guest',()=>{const m=memory({[key]:much});const a=worldStore(m,'a',p)!,b=worldStore(m,'b',p)!,g=worldStore(m,'guest',p)!;expect(a.getItem(key)).toBeNull();a.setItem(key,little);expect(marks(a.getItem(key))).toEqual(marks(little));expect(b.getItem(key)).toBeNull();expect(g.getItem(key)).toBe(much);expect(m.getItem(worldKey(p.id,'b'))).toBeNull();expect(a.getItem('anything else')).toBeNull()});
 it('does not start a world again before the world has read its save, nor after it has',()=>{const m=memory();worldStore(m,'a',p)!.setItem(key,much);const next=worldStore(m,'a',p)!;expect(next.behind()).toBe(false);next.getItem(key);expect(next.behind()).toBe(false)});
 it('carries finished things to another device, and never takes one away',()=>{const one=memory(),two=memory();worldStore(one,'a',p)!.setItem(key,much);const b=worldStore(two,'a',p)!;b.setItem(key,little);expect(b.behind()).toBe(false);expect(addToDevice(two,'a',deviceProgress(one,'a'))).toBe(true);expect(b.behind()).toBe(true);const next=worldStore(two,'a',p)!;for(const x of marks(much))expect(marks(next.getItem(key))).toContain(x);expect(next.behind()).toBe(false);
  next.setItem(key,fresh);for(const x of marks(much))expect(marks(next.getItem(key))).toContain(x)});
 it('is not written back after the account starts over, by a scene that is still open',()=>{const m=memory(),open=worldStore(m,'a',p)!,other=worldStore(m,'b',p)!;open.setItem(key,much);other.setItem(key,little);clearDevice(m,'a');open.setItem(key,much);expect(open.getItem(key)).toBeNull();expect(open.behind()).toBe(false);expect(m.getItem(worldKey(p.id,'a'))).toBeNull();expect(accountMarks(m,'a',p)).toEqual([]);expect(worldStore(m,'a',p)!.getItem(key)).toBeNull();expect(marks(worldStore(m,'b',p)!.getItem(key))).toEqual(marks(little))});
 it('lets only a guest start one world over by itself',()=>{const m=memory(),a=worldStore(m,'a',p)!,g=worldStore(m,'guest',p)!;a.setItem(key,much);g.setItem(key,much);a.removeItem(key);g.removeItem(key);expect(marks(a.getItem(key))).toEqual(marks(much));expect(g.getItem(key)).toBeNull()});
 it('offers guest play to the account only through the account’s own question',()=>{const m=memory();worldStore(m,'guest',p)!.setItem(key,much);expect(worldStore(m,'a',p)!.getItem(key)).toBeNull();addToDevice(m,'a',deviceProgress(m,'guest'));expect(marks(worldStore(m,'a',p)!.getItem(key))).toEqual(marks(much))});
 it('plays on from this device when the account record is full',()=>{const full=JSON.stringify(Object.fromEntries(Array.from({length:64},(_,i)=>['place-'+i,{entered:true,rooms:[]}]))),m=memory({[placeProgressKey('a')]:full}),a=worldStore(m,'a',p)!;a.setItem(key,much);expect(m.getItem(placeProgressKey('a'))).toBe(full);expect(marks(a.getItem(key))).toEqual(marks(much))});
 it('answers with nothing where there is no storage',()=>{expect(worldStore(null,'a',p)).toBeNull();expect(id).toBe(p.id)});
});
it('offers what was played before the passport to the account once, and hands nothing over unasked',()=>{const m=memory({[WORLD_KEYS.lyra]:JSON.stringify({...freshLyra(),done:3}),[WORLD_KEYS['infinite-dream']]:JSON.stringify({done:['U1']}),'lemuria:guest-added:v1:a':'1'});
 expect(noteOldSaves(m,'a')).toBe(true);expect(m.getItem('lemuria:guest-added:v1:a')).toBeNull();expect(worldStore(m,'a',LYRA_PASSPORT)!.getItem(WORLD_KEYS.lyra)).toBeNull();
 addToDevice(m,'a',deviceProgress(m,'guest'));expect(readLyra(worldStore(m,'a',LYRA_PASSPORT)!.getItem(WORLD_KEYS.lyra)).done).toBe(3);expect(noteOldSaves(m,'b')).toBe(false)});
describe('What each world makes of its marks',()=>{
 it('Lyra goes on from the furthest quest, and keeps a step half done where nothing overtook it',()=>{const half=JSON.stringify({...freshLyra(),done:3,step:1});expect(readLyra(LYRA_PASSPORT.fold(half,['Quest 2']))).toMatchObject({done:3,step:1});expect(readLyra(LYRA_PASSPORT.fold(half,['Quest 9']))).toMatchObject({done:9,step:0,marks:[]})});
 it('the Dream lets whoever befriended a unicorn ride, and keeps plants and settings',()=>{expect(JSON.parse(DREAM_PASSPORT.fold(JSON.stringify({plants:['x'],settings:{calm:true}}),['Mission U1'])!)).toMatchObject({done:['U1'],ride:true,plants:['x'],settings:{calm:true}})});
 it('the Kingdom keeps a half-open gate, and wakes the Council only after all twelve',()=>{const s=JSON.stringify({...freshCelestial(),gate:4,mask:5});expect(readCelestial(CELESTIAL_PASSPORT.fold(s,['Gate 3']))).toMatchObject({gate:4,mask:5});expect(readCelestial(CELESTIAL_PASSPORT.fold(s,['Gate 6']))).toMatchObject({gate:6,mask:0});expect(readCelestial(CELESTIAL_PASSPORT.fold(s,['Grand Council'])).done).toBe(false)});
 it('the Star Calendar shows a mechanism solved elsewhere as solved',()=>{const raw=JSON.parse(star(['Mission sun'])),q=readShared(raw.shared,NOTE_IDS),n=MISSIONS.findIndex(m=>m.id==='sun');expect(doneCount(q)).toBe(n+1);const step=MISSIONS[n].steps[0];if(step.kind!=='dial')throw Error('changed');expect(step.at.map(a=>dial(q,a))).toEqual([...step.goal]);expect(readMine(raw.mine,NOTE_IDS,[]).finds).toEqual([])});
 it('all worlds together fit in one account save',()=>{const m=memory();for(const{p}of CASES)worldStore(m,'a',p)!.setItem(WORLD_KEYS[p.id],p.fold(null,p.all)!);const raw=m.getItem(placeProgressKey('a'))!;expect(raw.length).toBeLessThan(8000);const d=deviceProgress(m,'a');expect(mergeProgress(d,d)).toEqual(d);for(const{p}of CASES)expect(accountMarks(m,'a',p)).toEqual(p.all);clearWorlds(m,'a');for(const{p}of CASES)expect(m.getItem(worldKey(p.id,'a'))).toBeNull()});
});
describe('The gates in Living Earth',()=>{
 it('each lead to a page of the game, and back to the same gate, not asked again at once',()=>{for(const g of ALL_GATES){expect(placeFor(g.path)?.id).toBe(g.id);expect(cameThrough(into(g.id),g.id)).toBe(true);expect(backThrough(home(g.id))).toBe(g);const o=outOf(g);expect(gateNear(o,ALL_GATES)).toBeNull();expect(Math.hypot(o.to.x-g.x,o.to.z-g.z)).toBeGreaterThan(Math.hypot(o.x-g.x,o.z-g.z))}for(const bad of[null,{},{gate:{back:'nowhere'}},{gate:'celestial'},{lyra:{back:true}}])expect(backThrough(bad)).toBeNull();expect(cameThrough({through:{gate:'lyra'}},'celestial')).toBe(false)});
 it('start Living Earth in front of the gate, and hold a world while a menu lies over it',()=>{const loc=(key:string,state:unknown=null)=>({key,state,pathname:'/x',search:'',hash:''}),a=holdWorld(null,'living-earth',loc('1'))!,b=holdWorld(a,'celestial',loc('2',into('celestial')))!;expect(b).toMatchObject({id:'celestial',here:true});expect(holdWorld(holdWorld(b,undefined,loc('3')),'celestial',loc('4'))!.visit).toBe('2');expect(holdWorld(holdWorld(a,undefined,loc('3')),'living-earth',loc('4',home('infinite-dream')))!.visit).toBe('4')});
 it('are offered only where the world can be entered',()=>{expect(isBuilt('infinite-dream')).toBe(true);expect(isBuilt('lyra')).toBe(true);expect(isBuilt('celestial')).toBe(false);expect(isBuilt('star-calendar')).toBe(false)});
 it('say how far the story has come, or what they are',async()=>{for(const g of ALL_GATES){const p=await g.passport();expect(progressLine(g,p.all)).toBe(g.unit[2]+' of '+g.unit[2]+' '+g.unit[1]+' done');expect(progressLine(g,[])).toBe(g.line)}});
 it('stand apart from each other, Lyra’s gate and the tide doors',()=>{for(const g of ALL_GATES)for(const o of[...ALL_GATES.filter(x=>x!==g),LYRA_GATE,...DOORS])expect(Math.hypot(g.x-o.x,g.z-o.z)).toBeGreaterThan(o===LYRA_GATE?10:12)});
 const land='../assets/export/worlds/living-earth/world.json';
 // Lands made before the walking paths (world.json without `ways`) have none to keep clear of.
 it.skipIf(!existsSync(land)||!JSON.parse(readFileSync(land,'utf8')).ways)('generated pedestrian paths clear the realm gate footprints',()=>{const w=JSON.parse(readFileSync(land,'utf8'));expect(w.ways.paths.length).toBeGreaterThan(0);for(const g of [...ALL_GATES,LYRA_GATE])for(const p of w.ways.paths)for(let i=0;i+7<p.points.length;i+=4){const ax=p.points[i],az=p.points[i+1],dx=p.points[i+4]-ax,dz=p.points[i+5]-az,t=Math.max(0,Math.min(1,((g.x-ax)*dx+(g.z-az)*dz)/(dx*dx+dz*dz||1)));expect(Math.hypot(g.x-ax-dx*t,g.z-az-dz*t),p.id+' crosses realm gate '+g.x+','+g.z).toBeGreaterThanOrEqual(3.4+p.half)}});
 it.skipIf(!existsSync(land))('stand clear of every building, work site, garden and person',()=>{const w=JSON.parse(readFileSync(land,'utf8'));for(const g of ALL_GATES)for(const p of[g,outOf(g)]){for(const b of w.buildings){const q=toLocal(p,b);expect(Math.abs(q.x)<b.w/2+4&&Math.abs(q.z)<b.d/2+4,g.id+' '+b.id).toBe(false)}for(const c of w.civic)expect(Math.hypot(p.x-c.x,p.z-c.z)).toBeGreaterThan(c.r+4);for(const q of w.worlds)expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(q.r);for(const q of[w.grounds.garden,w.grounds.sanctuary])expect(Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))).toBeGreaterThan(q.r+4);for(const q of[...TALE.map(q=>q.at),...SITES,...KEEPS,...TAKES,...LESSONS])expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(6.5)}});
});
