import {describe,expect,it} from 'vitest';
import {addMarks,adoptPlace,deviceMarks,dropMarks,marksOf,placeOf} from '../src/worlds/living-earth/account';
import {addToDevice,adoptStart,clearDevice,deviceSave} from '../src/game/account-progress';
import {campaignKey} from '../src/game/sanctuary-campaign';
import {readStart,writeStart} from '../src/game/start-game';
import {parseSave} from '../src/shared/game-save';
import {balanced,built,catchUp,choose,flows,freshCivic,homes,nextCivicDay,readCivic,room,shareIn,strength,WORKS,settling,workOn,type Civic} from '../src/worlds/living-earth/civic';
import {commonsGeometry,workGeometry,workSolids} from '../src/worlds/living-earth/civic-models';
import {canRaise,COOP,mergeParts,PARTS,parse,Session,validParts} from '../src/worlds/living-earth/coop';
import {freshGarden,gather,nextDay,type Garden} from '../src/worlds/living-earth/garden';
import {MISSIONS,record,skill,type Progress} from '../src/worlds/living-earth/missions';
import {canPlace,did,freshPlot,fromCode,noPast,PIECES,place,shareCode,step} from '../src/worlds/living-earth/plot';
import {decodeEarth,encodeEarth,freshEarth,MAX_SAVE,opened,readEarth,writeEarth,type Earth} from '../src/worlds/living-earth/save';

const days=(n:number,c:Civic,g:Garden)=>{for(let i=0;i<n;i++){g=nextDay(g);c=catchUp(c,g)}return{c,g}};
function builtUp(n:number){let c=freshCivic(),g:Garden={...freshGarden()};g={...g,stores:{...g.stores,harvest:9}};
 for(let d=0;d<n;d++){let left=3;for(const w of WORKS){if(!left)break;const r=workOn(c,g,w.id);if(r.ok){c=r.civic;g=r.garden;left--}}g=gather(g).garden;({c,g}=days(1,c,g))}return{c,g}}
/** Every step of every listed mission, as if played. */
const finish=(...ids:string[]):Progress=>Object.fromEntries(MISSIONS.filter(m=>ids.includes(m.id)).map(m=>[m.id,Object.fromEntries(m.steps.map(s=>[s.id,Array.from({length:s.need},(_,i)=>'v'+i)]))]));

describe('the simulated community',()=>{
 it('is the same every time and never leaves its ranges',()=>{
  const a=builtUp(80),b=builtUp(80);expect(a).toEqual(b);const cap=room(a.c);for(const k of['water','energy','food'] as const){expect(a.c.stores[k]).toBeGreaterThanOrEqual(0);expect(a.c.stores[k]).toBeLessThanOrEqual(cap[k])}
  for(const k of['soil','life','learning','making','together'] as const){expect(a.c[k]).toBeGreaterThanOrEqual(0);expect(a.c[k]).toBeLessThanOrEqual(100)}
 });
 it('rewards building: land, people and needs all do better than doing nothing',()=>{
  const idle=days(40,freshCivic(),freshGarden()).c,busy=builtUp(40).c;expect(busy.life).toBeGreaterThan(idle.life+30);expect(busy.soil).toBeGreaterThan(idle.soil+20);expect(busy.people).toBeGreaterThan(idle.people+3);expect(balanced(idle)).toBe(false);expect(idle.people).toBeGreaterThanOrEqual(4);
 });
 it('can be brought into balance',()=>{let ok=false,{c,g}=builtUp(12);for(let i=0;i<20&&!ok;i++){({c,g}=days(1,c,g));ok=balanced(c)}expect(ok).toBe(true)});
 it('takes three visits on three days, and materials where it says so',()=>{
  const g=freshGarden(),r=workOn(freshCivic(),g,'rain-tanks');expect(r.ok&&r.stage).toBe(1);expect(workOn(r.civic,g,'rain-tanks').ok).toBe(false);expect(settling(r.civic,g,'rain-tanks')).toBe(true);expect(settling(r.civic,nextDay(g),'rain-tanks')).toBe(false);
  const g2=nextDay(g),two=workOn(r.civic,g2,'rain-tanks');expect(two.stage).toBe(2);const three=workOn(two.civic,nextDay(g2),'rain-tanks');expect(built(three.civic,'rain-tanks')).toBe(true);expect(workOn(three.civic,nextDay(nextDay(g2)),'rain-tanks').ok).toBe(false);
  const bare={...g,stores:{...g.stores,mulch:0}};expect(workOn(freshCivic(),bare,'food-forest').text).toMatch(/mulch/);expect(workOn(freshCivic(),g,'food-forest').garden.stores.mulch).toBe(g.stores.mulch-1);
 });
 it('makes each choice a real trade',()=>{
  const c=freshCivic(),g=freshGarden(),out=(v:Civic,k:'water'|'energy'|'food')=>flows(v,g)[k].reduce((a,f)=>a+f.amount,0);
  expect(out(choose(c,'water','careful'),'water')).toBeGreaterThan(out(c,'water'));expect(out(choose(c,'light','soft'),'energy')).toBeGreaterThan(out(c,'energy'));expect(out(choose(c,'land','wild'),'food')).toBeLessThan(out(c,'food'));
  expect(days(30,choose(c,'land','wild'),g).c.life).toBeGreaterThan(days(30,c,g).c.life);
 });
 it('grows planted works over days, counts shared baskets once, and ignores time away',()=>{
  const{c}=builtUp(6),w=WORKS.find(q=>q.grows&&built(c,q.id));if(w)expect(strength(c,w.id)).toBeLessThanOrEqual(1);
  const s=shareIn(freshCivic());expect(nextCivicDay(s,freshGarden()).baskets).toBe(0);const far=catchUp(freshCivic(),{...freshGarden(),day:500});expect(far.day).toBe(500);expect(far.history.length).toBeLessThan(6);
 });
 it('pulls an edited community back to what the rules allow',()=>{
  const c=readCivic({people:9999,stores:{water:1e9,energy:'x'},works:{castle:{stage:3,day:1},battery:{stage:7,day:1},'solar-roof':{stage:3,day:99}},choices:{water:'free'},soil:-4,history:Array(500).fill({day:1})},5);
  expect(c.people).toBe(homes(c));expect(c.stores.water).toBe(20);expect(Object.keys(c.works)).toEqual(['solar-roof']);expect(c.works['solar-roof']!.day).toBe(5);expect(c.choices.water).toBe('easy');expect(c.soil).toBe(0);expect(c.history).toHaveLength(40);
 });
 it('draws every stage, within its own ground, more at each stage',()=>{
  for(const w of WORKS){let was=0;for(const n of[1,2,3]){const g=workGeometry(w.id,n,1),count=g.attributes.position.count;expect(count,w.id+n).toBeGreaterThanOrEqual(was);was=count;g.computeBoundingBox();expect(g.boundingBox!.max.x).toBeLessThan(9);expect(Number.isFinite(g.boundingSphere!.radius)).toBe(true);expect(count/3).toBeLessThan(16000);workSolids(w.id,n).forEach(s=>expect(s.r).toBeGreaterThan(0))}}
  for(let i=1;i<=PARTS;i++)expect(commonsGeometry(i).attributes.position.count).toBeGreaterThan(commonsGeometry(i-1).attributes.position.count);
 });
});

describe('raising the commons together',()=>{
 const A='aaaaaaaa',B='bbbbbbbb';
 it('needs two people taking turns',()=>{expect(canRaise([],A)).toBe(true);expect(canRaise([A],A)).toBe(false);expect(canRaise([A],B)).toBe(true);expect(validParts([A,A])).toBe(false);expect(validParts([A,B,A])).toBe(true);expect(validParts(Array(9).fill(0).map((_,i)=>i%2?A:B))).toBe(false);
  expect(parse({v:COOP,kind:'raise',id:A,seq:1,parts:[A,B]})).toBeTruthy();expect(parse({v:COOP,kind:'raise',id:A,seq:1,parts:[A,A]})).toBeNull();expect(parse({v:COOP,kind:'raise',id:A,seq:1,parts:[A],x:1})).toBeNull()});
 it('settles the same way in any order',()=>{const x=[A,B],y=[B,A],z=[A,B,A];expect(mergeParts(x,y)).toEqual(mergeParts(y,x));expect(mergeParts(mergeParts(x,y),z)).toEqual(mergeParts(x,mergeParts(y,z)))});
 it('is finished by two sessions and seen by one who joins late',()=>{
  const ears=new Set<(r:unknown)=>void>(),wire=()=>{let own:((r:unknown)=>void)|null=null;return{post:(m:unknown)=>{for(const e of[...ears])if(e!==own)e(JSON.parse(JSON.stringify(m)))},listen:(f:(r:unknown)=>void)=>{own=f;ears.add(f);return()=>ears.delete(f)},close:()=>{}}},pose={x:0,y:0,z:0,yaw:0,speed:0};
  const a=new Session(A,wire(),()=>{},()=>1),b=new Session(B,wire(),()=>{},()=>1);expect(a.raise()).toBe(false);a.move(pose);b.move(pose);
  for(let i=0;i<PARTS;i++){expect((i%2?b:a).raise()).toBe(true);expect((i%2?b:a).raise()).toBe(false)}expect(a.parts).toEqual(b.parts);expect(a.parts).toHaveLength(PARTS);
  const c=new Session('cccccccc',wire(),()=>{},()=>1);c.move(pose);expect(c.parts).toHaveLength(PARTS);
 });
});

describe('the sanctuary editor',()=>{
 const two=place(place(freshPlot(),{piece:'table',x:2,z:2,turn:0}),{piece:'bench',x:8,z:5,turn:1});
 it('undoes and redoes, and a new change ends the redo line',()=>{let past=noPast(),now=freshPlot();for(const i of two.items){past=did(past,now);now=place(now,i)}const u=step(past,now,'back')!;expect(u.plot.items).toHaveLength(1);const r=step(u.past,u.plot,'ahead')!;expect(r.plot).toEqual(now);expect(step(did(u.past,u.plot),now,'ahead')).toBeNull();expect(step(noPast(),now,'back')).toBeNull()});
 it('shares a design as a code that carries no name, and refuses damage and cheating',()=>{
  const code=shareCode({...two,name:'Private name'});expect(code).not.toMatch(/Private/);const r=fromCode(code,freshPlot(),()=>true)!;expect(r.plot.items).toEqual(two.items);expect(r.plot.name).toBe('My sanctuary');
  expect(fromCode(code.replace(/^LEM1-../,'LEM1-11'),freshPlot(),()=>true)).toBeNull();expect(fromCode('<script>',freshPlot(),()=>true)).toBeNull();expect(fromCode(code,freshPlot(),id=>id!=='bench')).toMatchObject({skipped:1});
  const over={...two,items:[two.items[0],two.items[0]]};expect(fromCode(shareCode(over),freshPlot(),()=>true)).toBeNull();
 });
 it('opens five pieces by practice, one for each theme, and a save cannot smuggle one in',()=>{
  const locked=PIECES.filter(p=>p.after);expect(new Set(locked.map(p=>p.after!.theme)).size).toBe(5);for(const p of locked){expect(MISSIONS.filter(m=>m.theme===p.after!.theme).length).toBeGreaterThanOrEqual(p.after!.done);expect(opened({},p.id)).toBe(false)}
  const item={piece:'easel' as const,x:3,z:3,turn:0 as const};expect(canPlace(freshPlot(),item).ok).toBe(true);const e={...freshEarth(),plot:place(freshPlot(),item)};expect(decodeEarth(encodeEarth(e))!.plot.items).toHaveLength(0);
  const done={...e,progress:finish('three-views')};expect(decodeEarth(encodeEarth(done))!.plot.items).toHaveLength(1);expect(skill(done.progress,'Creativity')).toMatchObject({done:1,level:'Practising'});
 });
});

describe('Living Earth on the account',()=>{
 const memory=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}},A='11111111-1111-4111-8111-111111111111';
 const played=():Earth=>{const{c,g}=builtUp(10);return{...freshEarth(),garden:g,civic:c,progress:finish('living-soil','catch-rain'),where:{x:123,z:-456,yaw:-Math.PI/2}}};
 it('fits the existing contract and resumes on a second device',()=>{
  const one=memory(),two=memory();writeStart(one,A,'living-earth');expect(writeEarth(one,A,played())).toBe(true);const save=deviceSave(one,A);expect(parseSave(save)).toEqual(save);expect(save).toMatchObject({destination:'black-mountain',world:'living-earth',orientation:{heading:90}});
  expect(addToDevice(two,A,save.progress)).toBe(true);expect(adoptStart(two,A,save,'2026-12-22T00:00:00Z')).toBe(true);expect(readStart(two,A)?.destination).toBe('living-earth');
  const e=readEarth(two,A).earth!;expect(marksOf(e)).toEqual(marksOf(readEarth(one,A).earth!));expect(e.where).toMatchObject({x:124,z:-456});expect(e.where!.yaw).toBeCloseTo(-Math.PI/2);
  expect(addToDevice(two,A,save.progress)).toBe(false);expect(two.getItem(campaignKey(A))??'').not.toMatch(/earth-/);expect(adoptPlace(two,A,placeOf(one,A)!)).toBe(false);
 });
 it('keeps accounts apart, only ever adds, and clears with the journey',()=>{
  const s=memory();writeEarth(s,A,played());expect(deviceMarks(s,'guest')).toEqual({});const e=played();expect(addMarks(e,marksOf(e))).toBe(e);expect(addMarks(e,{'earth-nope':{round:1,attempts:1},'earth-work-castle':{round:3,attempts:3}})).toBe(e);
  clearDevice(s,A);expect(deviceMarks(s,A)).toEqual({});expect(readEarth(s,A).earth!.garden).toEqual(e.garden);expect(marksOf(dropMarks(e))).toEqual({});
 });
 it('fits a full game in the save limit and opens older saves',()=>{
  const full:Earth={...played(),civic:builtUp(90).c,garden:builtUp(90).g,progress:finish(...MISSIONS.map(m=>m.id)),seen:Array.from({length:20},(_,i)=>'animal-'+String.fromCharCode(97+i)),notes:Array.from({length:40},(_,i)=>'Slope about '+i+'°, beside a drainage line, steep ground')};
  expect(encodeEarth(full).length).toBeLessThan(MAX_SAVE*.75);expect(decodeEarth(encodeEarth(full))).toEqual(full);
  const old=JSON.parse(encodeEarth({...freshEarth(),garden:{...freshGarden(),day:30}}));delete old.civic;delete old.seen;delete old.shots;const e=decodeEarth(JSON.stringify(old))!;expect(e.civic.day).toBe(30);expect(e.seen).toEqual([]);
 });
 it('counts building stages for the right mission',()=>{let p:Progress={};for(const n of[1,2,2,3])p=record(p,{kind:'work',id:'earth-home',stage:n}).progress;expect(p['earth-walls']['earth-home']).toHaveLength(3)});
});
