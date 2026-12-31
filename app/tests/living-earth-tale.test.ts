// The Listening Land (L70-06): every quest can be finished by playing, nothing can get stuck, saves hold, accounts stay apart.
import {existsSync,readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {addMarks,addToEarth,deviceMarks,dropMarks,marksOf} from '../src/worlds/living-earth/account';
import {campaignActivities} from '../src/game/sanctuary-campaign';
import {freshGarden} from '../src/worlds/living-earth/garden';
import {freshCivic,WORKS} from '../src/worlds/living-earth/civic';
import {MISSIONS} from '../src/worlds/living-earth/missions';
import {decodeEarth,encodeEarth,freshEarth,keepCheckpoint,MAX_SAVE,readCheckpoints,readEarth,saveKey,writeEarth} from '../src/worlds/living-earth/save';
import {readWorld,toLocal} from '../src/worlds/living-earth/terrain';
import {DEEDS,deedDone,rank} from '../src/worlds/living-earth/tale/deeds';
import {LESSONS,mirrored,PATTERN,pressMix,shuffled} from '../src/worlds/living-earth/tale/lessons';
import {FACES,openSides,PLANS,readings,readPavilion,ROOFS,TRIMS,WALLS,type Pavilion} from '../src/worlds/living-earth/tale/pavilion';
import {DESTINATIONS,ITEMS,KEEPS,PAD,PEOPLE,SITES,TAKES,TONES} from '../src/worlds/living-earth/tale/places';
import {isOpen,leading,LINE_INFO,lineQuests,met,nextOf,openQuests,questsDone,QUESTS,tell} from '../src/worlds/living-earth/tale/quests';
import {callParty,canMake,CHOICES,freshTale,give,helpers,LINES,make,mend,readTale,RECIPES,take,toneList,type Tale,type World} from '../src/worlds/living-earth/tale/tale';
import {eveningLines,NODES,nodeOf,opening,optionsOf,said} from '../src/worlds/living-earth/tale/talk';
import {DOORS} from '../src/worlds/skysea/tide-doors';
import {bot} from './tale-bot';

const memory=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}};
const world=(p:Partial<World>={}):World=>({learned:[],areas:[],seen:[],day:1,hour:10,garden:freshGarden(),...p});

describe('quests',()=>{
 it('has a twelve-quest story and at least thirty more meaningful quests in every destination',()=>{
  expect(lineQuests('story')).toHaveLength(12);expect(QUESTS.length).toBeGreaterThanOrEqual(41);expect(new Set(QUESTS.map(q=>q.id)).size).toBe(QUESTS.length);
  for(const d of DESTINATIONS)expect(lineQuests(d.line).length,d.line).toBeGreaterThanOrEqual(3);
  for(const q of QUESTS){expect(new Set(q.steps.map(s=>s.id)).size,q.id).toBe(q.steps.length);expect(q.steps.length).toBeGreaterThan(0);for(const s of q.steps)expect(Boolean(s.on||s.have),q.id+'.'+s.id).toBe(true)}
 });
 it('can be finished from start to end by the rules alone, in any choice made, without money or a wallet',()=>{
  for(const pick of[0,1,2]){const r=bot(pick);expect(r.stuck).toBeNull();expect(questsDone(r.tale)).toBe(QUESTS.length);expect(toneList(r.tale)).toHaveLength(7);
   for(const c of['dry','oak','promise'] as const)expect(r.tale.choice[c]).toBe(CHOICES[c][pick].id);expect(DEEDS.filter(d=>!deedDone(d,r.tale,r.world)).map(d=>d.id)).toEqual([]);expect(rank(r.tale).next).toBeNull()}
 });
 it('shows one next step at any time, and waits where the story waits',()=>{
  let t=freshTale();const w=world({learned:['move','look']}),q=leading(t)!;expect(q.id).toBe('quiet-spring');expect(nextOf(t,w,q)!.id).toBe('talk-o-hello');
  t=tell(t,w,{kind:'at',place:'spring'}).tale;expect(t.steps['quiet-spring.listen']).toBeUndefined();
  t=tell(t,w,{kind:'talk',who:'oriel',node:'o-hello'}).tale;t=tell(t,w,{kind:'at',place:'spring'}).tale;expect(nextOf(t,w,q)!.id).toBe('talk-o-spring');
  const r=tell(t,w,{kind:'talk',who:'oriel',node:'o-spring'});expect(r.done.map(d=>d.id)).toEqual(['quiet-spring']);expect(leading(r.tale)!.id).toBe('ground-remembers');expect(r.tale.trust.oriel).toBe(1);
 });
 it('never counts one garden bed twice, and gives work done early its due',()=>{
  let t:Tale={...freshTale(),quests:{story:1}};const w=world();for(let i=0;i<3;i++)t=tell(t,w,{kind:'garden',act:'water',bed:4,species:null}).tale;expect(t.steps['ground-remembers.water']).toEqual(['bed-4']);
  t={...t,sites:{yard:3}};const q=QUESTS.find(q=>q.id==='good-tools')!;expect(met(t,w,q,q.steps.find(s=>s.id==='mend-yard')!)).toBe(true);
 });
 it('opens a destination by story or by meeting its person, and Together never takes the lead',()=>{
  const t=freshTale();expect(openQuests(t).map(q=>q.line)).toEqual(['story','arrival']);expect(leading(t)?.line).toBe('story');expect(isOpen(t,'temple')).toBe(false);expect(isOpen({...t,met:['nerin']},'temple')).toBe(true);expect(isOpen({...t,met:['sol']},'wellness')).toBe(true);
  const all:Tale={...t,quests:Object.fromEntries(LINES.filter(l=>l!=='together').map(l=>[l,lineQuests(l).length]))};expect(leading(all)).toBeNull();expect(leading({...all,follow:'together'})?.line).toBe('together');
 });
});

describe('people',()=>{
 it('every conversation a quest asks for exists, every answer leads somewhere, and every tree ends',()=>{
  const c={t:freshTale(),w:world()};
  for(const q of QUESTS)for(const s of q.steps)if(s.talk){expect(NODES[s.talk.node],s.talk.node).toBeDefined();expect(PEOPLE.some(p=>p.id===s.talk!.who)).toBe(true)}
  for(const[id,n]of Object.entries(NODES)){expect(said(n,c).length,id).toBeGreaterThan(0);const o=optionsOf(n,c);expect(o.length,id).toBeGreaterThan(0);for(const p of o)if(p.to)expect(NODES[p.to],id+' → '+p.to).toBeDefined()}
  const ends=(id:string,seen:string[]=[]):boolean=>!seen.includes(id)&&optionsOf(NODES[id],c).every(o=>!o.to||ends(o.to,[...seen,id]));for(const id of Object.keys(NODES))expect(ends(id),id).toBe(true);
  const used=new Set(Object.values(NODES).flatMap(n=>(n.options??[]).map(o=>o.to)));const entry=new Set(QUESTS.flatMap(q=>q.steps.map(s=>s.talk?.node)));for(const id of Object.keys(NODES))expect(used.has(id)||entry.has(id),'unreachable '+id).toBe(true);
 });
 it('remembers what the player chose',()=>{
  const lines=(dry:string,oak:string)=>eveningLines({...freshTale(),choice:{dry,oak}}).map(l=>l.text).join();expect(new Set([lines('soil','leave'),lines('creek','share'),lines('tank','beam')]).size).toBe(3);
  const w=world(),t:Tale={...freshTale(),met:['oriel'],quests:{story:12},choice:{promise:'table'}};expect(opening('oriel',{t,w})).toBe('o-far');expect(said(nodeOf('news-oriel',{t,w}),{t,w})).toMatch(/one more chair/);
 });
 it('keeps money, ownership, medicine and violence out of the words',()=>{
  const words=JSON.stringify([QUESTS,LESSONS,PEOPLE,SITES,KEEPS,DESTINATIONS,DEEDS,RECIPES,CHOICES])+Object.values(NODES).map(n=>said(n,{t:freshTale(),w:world()})+JSON.stringify(n.options)).join();
  expect(words).not.toMatch(/token|wallet|reward|\bxp\b|\bcoins?\b|\bearn|\$|invest|\bcure|\btherap|\bheals?\b|\bdeed to|own(s|ership)? (the |this )?land|\bkill|\bfight|\benemy/i);
  for(const l of LESSONS.filter(l=>/Movement|Bath|Yoga/.test(l.place)))expect(l.quiet,l.id).toBe(true);
 });
});

describe('mending, making and learning',()=>{
 it('mends a place in three stages with borrowed tools and gathered things',()=>{
  let t=freshTale();expect(mend(t,'yard').text).toMatch(/Idris/);t={...t,met:['idris']};let r=mend(t,'yard');expect(r.ok).toBe(true);r=mend(r.tale,'yard');expect(r.text).toMatch(/lever/);
  t={...r.tale,met:['idris','kofi']};expect(mend(t,'yard').text).toMatch(/needs 2 fallen branches/);r=mend({...t,pack:{...t.pack,wood:2}},'yard',1);expect(r.tale.pack.wood).toBe(0);r=mend({...r.tale,pack:{...r.tale.pack,seed:2}},'yard',1);expect(r.tale.sites.yard).toBe(3);expect(mend(r.tale,'yard').ok).toBe(false);
 });
 it('a gathering spot rests until tomorrow, and the pack has a limit',()=>{
  let r=take(freshTale(),TAKES[0].id,1);expect(r.tale.pack.stone).toBe(3);expect(take(r.tale,TAKES[0].id,1).ok).toBe(false);r=take(r.tale,TAKES[0].id,2);expect(r.tale.pack.stone).toBe(6);expect(take({...r.tale,pack:{...r.tale.pack,stone:12}},TAKES[1].id,2).ok).toBe(false);
 });
 it('makes and gives things, and neighbours who know the player come to help',()=>{
  let t:Tale={...freshTale(),pack:{...freshTale().pack,herb:4}};expect(canMake(t,'basket')).toBe(false);t=make(make(t,'tea').tale,'tea').tale;expect(callParty(t,'court',3).ok).toBe(false);
  t=give(t,'sol','tea').tale;t=give(t,'wren','tea').tale;expect(helpers(t)).toEqual(['wren','sol']);t=callParty(t,'court',3).tale;expect(mend(t,'yard').ok).toBe(false);/* they wait at the place asked for, however many garden days it takes to walk there */const r=mend(readTale(JSON.parse(JSON.stringify(t)),QUESTS,false),'court');expect(r.ok).toBe(true);expect(r.tale.parties).toBe(1);expect(r.tale.party).toBeNull();
 });
 it('every site can be supplied and every lesson has a way through',()=>{
  for(const i of ITEMS)expect(TAKES.filter(k=>k.item===i.id).length,i.id).toBeGreaterThan(3);
  for(const l of LESSONS){if(l.type==='quiz')for(const q of l.questions)expect(q.options.some(o=>o.right)).toBe(true);
   if(l.type==='mix'){expect(pressMix(l,l.parts.map(p=>(p.from+p.to)/2)).ok).toBe(true);expect(pressMix(l,l.parts.map(p=>p.start)).ok).toBe(false)}
   if(l.type==='order'){const s=shuffled(l.items.length);expect([...s].sort()).toEqual(l.items.map((_,i)=>i));expect(s[0]).not.toBe(0)}}
  expect(mirrored(0)).toEqual([0,7,56,63]);for(let i=0;i<PATTERN**2;i++)expect(mirrored(i)).toContain(i);
 });
 it('no pavilion is best at everything, and all of them can be read',()=>{
  for(const plan of PLANS)for(const wall of WALLS)for(const roof of ROOFS)for(const face of FACES)for(const open of[1,2,3,4] as const){const p:Pavilion={plan:plan.id,wall:wall.id,roof:roof.id,face:face.id,open,trim:TRIMS[0].id},r=readings(p);expect(r.every(q=>q.score===4)).toBe(false);expect(r.reduce((n,q)=>n+q.score,0)).toBeGreaterThan(3);expect(readPavilion(p)).toEqual(p);expect(openSides(open)).toHaveLength(open)}
  expect(readPavilion({plan:'palace'})).toBeNull();
 });
});

describe('the save',()=>{
 it('keeps a finished game well inside the size limit and unchanged by a round trip',()=>{
  const r=bot(1),f=freshEarth(),e={...f,at:'2026-12-23T10:00:00.000Z',where:{x:1,z:2,yaw:1},tale:r.tale,garden:r.world.garden,areas:[...r.world.areas],seen:[...r.world.seen],progress:Object.fromEntries(MISSIONS.map(m=>[m.id,Object.fromEntries(m.steps.map(s=>[s.id,Array.from({length:s.need},(_,i)=>'residence-08-cloister gallery '+i)]))])),civic:{...freshCivic(),works:Object.fromEntries(WORKS.map(w=>[w.id,{stage:3,day:9}]))}};
  const raw=encodeEarth(e as typeof f);expect(raw.length).toBeLessThan(MAX_SAVE*.75);const same=(t:Tale)=>({...t,met:[...t.met].sort(),taken:{...t.taken,ids:[...t.taken.ids].sort()}});expect(same(decodeEarth(raw)!.tale)).toEqual(same(r.tale));
 });
 it('starts older saves on the missions they were following, and new ones on the story',()=>{
  const{tale:_,...old}=freshEarth();expect(decodeEarth(JSON.stringify({...old,progress:{'three-doors':{stand:['in']}}}))!.tale.follow).toBe('genesis');expect(decodeEarth(JSON.stringify(old))!.tale.follow).toBe('story');
 });
 it('refuses what the game could not have made',()=>{
  const t=readTale({follow:'admin',quests:{story:900,village:-3,treasure:4},steps:{'quiet-spring.listen':['x']},choice:{dry:'gold'},met:['idris','boss'],trust:{sol:1e9},sites:{yard:44},pack:{stone:1e9,gold:4},made:{tea:'many'},found:['bell','bell','crown'],lessons:['soil-order','flight'],song:['soil','soil'],pavilion:{plan:'x'},party:{day:1,site:'moon'},parties:NaN},QUESTS,false);
  expect(t.quests).toEqual({story:12});expect(t.steps).toEqual({});expect(t.choice).toEqual({});expect(t.met).toEqual(['idris']);expect(t.trust.sol).toBe(9);expect(t.sites.yard).toBe(3);expect(t.pack.stone).toBe(12);expect('gold'in t.pack).toBe(false);expect(t.made.tea).toBe(0);expect(t.found).toEqual(['bell']);expect(t.lessons).toEqual(['soil-order']);expect(t.song).toEqual([]);expect(t.pavilion).toBeNull();expect(t.party).toBeNull();expect(t.follow).toBe('story');expect(t.parties).toBe(0);
 });
 it('keeps the last three checkpoints, per account, and skips damaged ones',()=>{
  const s=memory();for(let i=1;i<=4;i++)expect(keepCheckpoint(s,'a','Quest '+i,{...freshEarth(),photos:i})).toBe(true);const c=readCheckpoints(s,'a');expect(c.map(q=>q.title)).toEqual(['Quest 4','Quest 3','Quest 2']);expect(c[0].earth.photos).toBe(4);expect(readCheckpoints(s,'b')).toEqual([]);
  s.setItem(saveKey('a')+':checkpoints','[{"title":"x","data":"{"}]');expect(readCheckpoints(s,'a')).toEqual([]);
 });
 it('carries quests and choices to another device, whole, and never to another account',()=>{
  const done=bot(2),here=memory(),there=memory();writeEarth(here,'ana',{...freshEarth(),tale:done.tale});const marks=deviceMarks(here,'ana');
  expect(readEarth(here,'ben').earth).toBeNull();expect(deviceMarks(here,'ben')).toEqual({});
  expect(addToEarth(there,'ana',marks)).toBe(true);const e=readEarth(there,'ana').earth!;expect(questsDone(e.tale)).toBe(QUESTS.length);expect(e.tale.choice).toEqual(done.tale.choice);expect(e.tale.sites.spring).toBe(3);expect(e.tale.met).toHaveLength(PEOPLE.length);expect(e.tale.pavilion).not.toBeNull();expect(addMarks(e,marks)).toBe(e);
  expect(questsDone(dropMarks(e).tale)).toBe(0);
 });
 it('fits the account contract: at most 64 activities, rounds up to 50',()=>{
  const e={...freshEarth(),tale:bot(0).tale,progress:Object.fromEntries(MISSIONS.map(m=>[m.id,Object.fromEntries(m.steps.map(s=>[s.id,Array.from({length:s.need},(_,i)=>'v'+i)]))])),civic:{...freshCivic(),works:Object.fromEntries(WORKS.map(w=>[w.id,{stage:3,day:9}]))}} as ReturnType<typeof freshEarth>,m=marksOf(e);
  expect(Object.keys(m).length+campaignActivities.length).toBeLessThanOrEqual(64);for(const[id,v]of Object.entries(m)){expect(id).toMatch(/^[a-z0-9][a-z0-9-]{0,63}$/);expect(v.round).toBeLessThanOrEqual(50);expect(v.attempts).toBeGreaterThanOrEqual(v.round)}
 });
});

const land='../assets/export/worlds/living-earth/world.json';
describe.skipIf(!existsSync(land))('the real land file',()=>{
 it('every spot of the story is outside buildings and game grounds, and none crowd each other',()=>{
  const w=readWorld(JSON.parse(readFileSync(land,'utf8'))),all=[...PEOPLE.map(p=>({id:p.id,...p.at})),...SITES,...KEEPS,...TAKES,...LESSONS,{id:'pavilion',x:PAD.x,z:PAD.z}],bad:string[]=[];
  for(const p of[...all,...DESTINATIONS.map(d=>({id:'arrive '+d.line,...d.at}))]){for(const b of w.buildings){const q=toLocal(p,b);if(Math.abs(q.x)<b.w/2+1&&Math.abs(q.z)<b.d/2+1)bad.push(p.id+' in '+b.name)}for(const g of w.worlds??[])if(Math.hypot(g.x-p.x,g.z-p.z)<g.r)bad.push(p.id+' in '+g.title)}
  for(const[i,a]of all.entries())for(const b of all.slice(i+1))if(Math.hypot(a.x-b.x,a.z-b.z)<2.8)bad.push(a.id+' on '+b.id);for(const a of all)for(const d of DOORS)if(Math.hypot(a.x-d.x,a.z-d.z)<6.5)bad.push(a.id+' by tide door '+d.id);expect(bad).toEqual([]);
  for(const q of QUESTS)for(const s of q.steps){const b=/^(yard-|s-|resort-|b\d)/.test(s.where??'')?s.where:null;if(b)expect(w.buildings.some(v=>v.id===b),b).toBe(true)}
  expect(Object.keys(LINE_INFO)).toHaveLength(LINES.length);expect(TONES).toHaveLength(7);
 });
});
