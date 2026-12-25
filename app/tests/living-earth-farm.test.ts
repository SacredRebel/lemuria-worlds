import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {rains} from '../src/worlds/living-earth/garden';
import {ACT_NAMES,CROPS,cropsOf,dayOn,EACH,freshFarm,freshPatches,onBed,openFarm,openPatch,packFarm,packPatch,patchAt,PLACES,PLOTS,plotState,settled,SPOTS,spotOf,stepFarm,suggestAct,TANK,workFarm,workPatch,type FarmSite,type Patch} from '../src/worlds/living-earth/nature/plots';
import {CROP_LOOK,lookOf,stands,weedsOf} from '../src/worlds/living-earth/nature/crops';
import {COOP,farmOn,mergeFarm,parse,Session,type SharedPatch,type Transport} from '../src/worlds/living-earth/coop';
import {decodeEarth,encodeEarth,freshEarth,MAX_SAVE} from '../src/worlds/living-earth/save';
import {sharedSky,until} from '../src/worlds/living-earth/nature/shared-sky';
import {climateAt,hourOf,SUN_SECONDS} from '../src/worlds/living-earth/climate';
import {COVERS,curveOf,energyAssumptions,energyYear,landAssumptions,landYears,LAB_NOTE,RAIN_YEARS,runoff,waterAssumptions,waterYear} from '../src/worlds/living-earth/nature/models';
import {createGovernor,LEAST} from '../src/worlds/living-earth/nature/budget';
import {CALLS,fall,nextCall,side} from '../src/worlds/living-earth/nature/spatial';
import type {Animal} from '../src/worlds/living-earth/wildlife';
// @ts-expect-error -- build script without types
import {farmSites,KEEP} from '../scripts/assets/living-earth-farm.mjs';

const patch=(p:Partial<Patch>={}):Patch=>({crop:null,growth:0,water:.5,life:.5,weeds:0,mulch:0,last:'',...p});
const range=(p:Patch)=>[p.growth,p.water,p.life,p.weeds,p.mulch].every(v=>v>=0&&v<=1);

describe('regenerative plots',()=>{
 it('gives every plot eight places and crops of its own, each drawn',()=>{
  for(const id of PLOTS){expect(SPOTS[id]).toHaveLength(EACH);expect(cropsOf(id).length).toBeGreaterThan(3)}
  for(const c of CROPS)expect(lookOf(c.id).n,c.id).toBeGreaterThan(0);
  for(const id of Object.keys(CROP_LOOK))expect(CROPS.some(c=>c.id===id),id).toBe(true);
  expect(freshPatches()).toHaveLength(PLACES);freshPatches().forEach((p,k)=>expect(p.crop===null||CROPS.find(c=>c.id===p.crop)!.plot).toBe(p.crop===null?true:spotOf(k).plot));
 });
 it('stays in range over years, and the same days give the same farm',()=>{
  const a=stepFarm(freshFarm(1),110),b=stepFarm(stepFarm(freshFarm(1),40),110);expect(a.patches.every(range)).toBe(true);expect(a.tank).toBeLessThanOrEqual(TANK);
  expect(b.patches.map(packPatch)).toEqual(a.patches.map(packPatch));
 });
 it('lets mulch hold water and hold back weeds, and living soil take in more rain',()=>{
  const dry=Array.from({length:60},(_,i)=>i+1).find(d=>!rains(d)&&d>13)!,wet=Array.from({length:60},(_,i)=>i+1).find(d=>rains(d))!;
  const bare=dayOn(patch({weeds:.2}),'field',0,dry),covered=dayOn(patch({weeds:.2,mulch:.8}),'field',0,dry);expect(covered.water).toBeGreaterThan(bare.water);expect(covered.weeds).toBeLessThan(bare.weeds);
  expect(dayOn(patch({water:.2,life:.9}),'field',0,wet).water).toBeGreaterThan(dayOn(patch({water:.2,life:.1}),'field',0,wet).water);
 });
 it('grows a tended crop to harvest and leaves a neglected one behind',()=>{
  let good=patch({crop:'fava',growth:.04}),poor=patch({crop:'fava',growth:.04,water:.05,weeds:.8,life:.1});for(let d=26;d<34;d++){good=dayOn({...good,water:.7},'field',0,d);poor=dayOn({...poor,water:.02},'field',0,d)}
  expect(good.growth).toBe(1);expect(poor.growth).toBeLessThan(.3);const r=workPatch(good,'field','harvest',null);expect(r.ok&&r.baskets).toBe(2);expect(r.patch.crop).toBeNull();
  expect(workPatch(r.patch,'field','plant','fava').text).toContain('same family');
 });
 it('checks every act, and says why one cannot be done',()=>{
  expect(workPatch(patch({weeds:.8}),'restore','plant','n-sage').ok).toBe(false);expect(workPatch(patch(),'field','plant','olive').ok).toBe(false);expect(workPatch(patch(),'field','harvest',null).ok).toBe(false);
  expect(workPatch(patch({crop:'n-toyon',growth:1}),'restore','harvest',null).text).toContain('for the land');
  const f={...freshFarm(),tank:0};expect(workFarm(f,0,'water',null)).toMatchObject({ok:false,farm:f});expect(workFarm(f,-1,'clear',null).ok).toBe(false);expect(workFarm(f,1.5,'clear',null).ok).toBe(false);
  for(const p of freshPatches()){const a=suggestAct(p);if(a)expect(ACT_NAMES[a]).toBeTruthy()}
 });
 it('settles natives that then need no watering',()=>{
  let p=patch({crop:'n-sage',growth:.9});for(let d=26;d<36&&!settled(p);d++)p=dayOn({...p,water:.5},'restore',0,d);expect(settled(p)).toBe(true);expect(suggestAct({...p,water:.05,mulch:0,weeds:0})).toBeNull();
  const f=freshFarm();f.patches[PLOTS.indexOf('restore')*EACH+1]=patch({crop:'n-toyon',growth:.999});expect(stepFarm(f,3).settled).toContain('n-toyon');
 });
 it('finds the patch in reach, and nothing between plots',()=>{
  const sites:FarmSite[]=[{id:'orchard',x:100,z:0,r:17,pad:0},{id:'field',x:0,z:0,r:14,pad:0}];expect(patchAt(sites,{x:100+SPOTS.orchard[2].x,z:SPOTS.orchard[2].z-.7},0)).toBe(2);expect(patchAt(sites,{x:8,z:SPOTS.field[3].z-.7},0)).toBe(EACH+3);expect(patchAt(sites,{x:50,z:0},0)).toBeNull();expect(patchAt(undefined,{x:0,z:0},0)).toBeNull();
 });
 it('keeps wild grass off the beds and on everything between them',()=>{const farm:FarmSite[]=[{id:'field',x:50,z:0,r:14,pad:0}],o=SPOTS.field[2];expect(onBed({farm},50+o.x+5,o.z)).toBe(true);expect(onBed({farm},50+o.x,o.z+1.4)).toBe(false);expect(onBed({farm},500,0)).toBe(false);expect(onBed({},0,0)).toBe(false)});
 it('places plants and weeds the same way every time',()=>{expect(stands('field',9,20)).toEqual(stands('field',9,20));expect(weedsOf('restore',33,1).length).toBeGreaterThan(weedsOf('restore',33,.2).length);expect(plotState(freshPatches(),'restore').weeds).toBeGreaterThan(plotState(freshPatches(),'orchard').weeds)});
});
describe('saving the plots',()=>{
 it('round-trips, starts an older save afresh and repairs damage patch by patch',()=>{
  const e={...freshEarth(),farm:stepFarm(freshFarm(),20)};e.garden.day=20;const back=decodeEarth(encodeEarth(e))!;expect(back.farm.patches.map(packPatch)).toEqual(e.farm.patches.map(packPatch));expect(encodeEarth(e).length).toBeLessThan(MAX_SAVE/3);
  const old=JSON.parse(encodeEarth(freshEarth()));delete old.farm;expect(decodeEarth(JSON.stringify(old))!.farm.patches).toHaveLength(PLACES);
  const bad=packFarm(freshFarm()) as unknown as{p:unknown[];tank:unknown;baskets:unknown;settled:unknown;day:unknown};bad.p[3]=[99,1,1,1,1,1,1];bad.tank=1e9;bad.settled=['n-oak','hack',7];const f=openFarm(bad,1);expect(f.tank).toBe(TANK);expect(f.settled).toEqual(['n-oak']);expect(f.patches[3]).toEqual(freshPatches()[3]);
  expect(openPatch([CROPS.findIndex(c=>c.plot==='herbs'),0,0,0,0,0,-1],0)).toBeNull();
 });
});
/** Two ends that hear each other at once. */
function pair(){const ears:((raw:unknown)=>void)[][]=[[],[]];const end=(i:number):Transport=>({post:m=>ears[1-i].forEach(f=>f(JSON.parse(JSON.stringify(m)))),listen:f=>{ears[i].push(f);return()=>{ears[i]=ears[i].filter(q=>q!==f)}},close:()=>{}});return[end(0),end(1)]}
describe('sharing the plots',()=>{
 const pose={x:0,y:0,z:0,yaw:0,speed:0};
 it('brings a newcomer the same farm, and every later act',()=>{
  const[a,b]=pair();const one=new Session('player-one',a,()=>{}),two=new Session('player-two',b,()=>{});const k=PLOTS.indexOf('field')*EACH+1;
  expect(one.work(k,'plant','kale',30).ok).toBe(true);two.move(pose);one.move(pose);expect(farmOn(two.farm,30)[k].crop).toBe('kale');two.work(k,'water',null,31);expect(farmOn(one.farm,40).map(packPatch)).toEqual(farmOn(two.farm,40).map(packPatch));
  expect(two.work(k,'plant','kale',31).ok).toBe(false);
 });
 it('merges in any order to one answer',()=>{
  const q=(rev:number,by:string,w:number):SharedPatch=>({k:4,rev,by,day:3,p:packPatch(patch({water:w}))}),l=[q(1,'player-one',.1),q(2,'player-one',.2),q(2,'player-two',.3)],go=(o:number[])=>o.reduce((m,i)=>mergeFarm(m,[l[i]]),new Map() as ReadonlyMap<number,SharedPatch>).get(4);
  expect(go([0,1,2])).toEqual(go([2,1,0]));expect(go([1,2,0])).toEqual(go([0,2,1]));
 });
 it('drops anything that is not an exact message',()=>{
  const good={v:COOP,kind:'farm',id:'player-one',seq:1,list:[{k:0,rev:1,by:'player-one',day:3,p:packPatch(patch())}]},put=(o:object)=>parse({...good,list:[{...good.list[0],...o}]});expect(parse(good)).not.toBeNull();
  for(const o of[{k:PLACES},{k:-1},{rev:0},{rev:1.5},{by:'x'},{day:0},{day:NaN},{p:[1,2]},{p:[0,0,0,0,0,2000,-1]},{extra:1}])expect(put(o),JSON.stringify(o)).toBeNull();
  expect(parse({...good,list:[]})).toBeNull();expect(parse({...good,list:[good.list[0],good.list[0]]})).toBeNull();
 });
 it('shows everyone one sky from the clock on the wall',()=>{
  const now=1.8e12;expect(climateAt(sharedSky(now))).toEqual(climateAt(sharedSky(now)));
  const a=climateAt(sharedSky(now)),b=climateAt(sharedSky(now+2000));expect(Math.abs(a.rain-b.rain)).toBeLessThan(.15);expect(Math.abs(((a.hour-b.hour+36)%24)-12)).toBeLessThan(.1);
  const s=sharedSky(now);expect(s.part).toBeGreaterThanOrEqual(0);expect(s.part).toBeLessThan(1);expect(Number.isInteger(s.day)&&s.day>=1).toBe(true);
  const w=until(18,now);expect(w).toBeLessThan(SUN_SECONDS);expect(hourOf(sharedSky(now+w*1000).seconds)).toBeCloseTo(18,1);
 });
});
describe('field lab models',()=>{
 it('follows TR-55: a worked storm, and more runoff from worse ground',()=>{
  // Curve number 80 and 100 mm: S = 63.5 mm, so (100 − 12.7)² / (100 + 50.8) = 50.5 mm.
  expect(runoff(100,80)).toBeCloseTo(50.54,1);expect(runoff(5,60)).toBe(0);for(const s of['A','B','C','D'] as const)expect(curveOf('grazed',s)).toBeGreaterThan(curveOf('grass',s));for(const c of Object.values(COVERS))for(let i=1;i<4;i++)expect(c.curve[i]).toBeGreaterThan(c.curve[i-1]);
 });
 it('loses no water: rain runs off or soaks in, and the tank balances',()=>{
  for(const year of['dry','usual','wet'] as const)for(const cover of['bare','woods'] as const){const r=waterYear({year,cover,soil:'C',roof:200,tank:40,beds:150,mulch:false});expect(r.runs+r.soaks).toBeCloseTo(r.rain,6);expect(r.rain).toBeCloseTo(RAIN_YEARS[year].inches*25.4,0);expect(r.caught-r.spilled-r.met).toBeLessThan(40.01);expect(r.covered).toBeGreaterThanOrEqual(0);expect(r.covered).toBeLessThanOrEqual(1);expect(r.months).toHaveLength(12)}
  const q={year:'usual',cover:'grazed',soil:'C',roof:200,tank:40,beds:150,mulch:false} as const;expect(waterYear({...q,mulch:true}).covered).toBeGreaterThan(waterYear(q).covered);expect(waterYear({...q,tank:120}).covered).toBeGreaterThan(waterYear(q).covered);expect(waterYear({...q,beds:0}).covered).toBe(1);
 });
 it('makes no energy from nothing',()=>{
  const r=energyYear({panels:12,battery:20,homes:3,use:12});for(const m of r.months){expect(m.direct+m.night+m.bought).toBeCloseTo(m.need,6);expect(m.direct+m.night).toBeLessThanOrEqual(m.made+1e-9);expect(m.spare).toBeGreaterThanOrEqual(-1e-9)}
  expect(energyYear({panels:0,battery:50,homes:1,use:12}).own).toBe(0);expect(r.made).toBeCloseTo(12*1900,0);const jun=r.months.find(m=>m.month==='Jun')!,dec=r.months.find(m=>m.month==='Dec')!;expect(jun.made).toBeGreaterThan(dec.made);
 });
 it('keeps the living-land scores in range and in a sensible order',()=>{
  const end=(care:'leave'|'graze'|'plant'|'till')=>landYears({care,years:20,start:15,rain:'usual'})[20];for(const c of['leave','graze','plant','till'] as const)for(const y of landYears({care:c,years:60,start:90,rain:'wet'}))for(const v of[y.native,y.weeds,y.soil,y.wildlife]){expect(v).toBeGreaterThanOrEqual(0);expect(v).toBeLessThanOrEqual(100)}
  expect(end('plant').native).toBeGreaterThan(end('leave').native);expect(end('leave').native).toBeGreaterThan(end('till').native);
 });
 it('lists where every number comes from, and claims nothing real',()=>{
  const all=[...waterAssumptions({year:'usual',cover:'grass',soil:'B',roof:1,tank:1,beds:1,mulch:true}),...energyAssumptions({panels:1,battery:1,homes:1,use:1}),...landAssumptions({care:'leave',start:10,rain:'usual'})];for(const a of all){expect(a.from.length).toBeGreaterThan(8);expect(a.value).toBeTruthy()}expect(all.filter(a=>a.basis==='assumed').length).toBeGreaterThan(8);expect(LAB_NOTE).toContain('Simulation');expect(LAB_NOTE).toContain('not a survey');
 });
});
describe('sound from where things are',()=>{
 const animal=(species:Animal['species'],x:number,z=0):Animal=>({key:species+x,species,x,y:0,z,yaw:0,gait:0,phase:0,pose:0,size:1,bank:0}),ears={x:0,y:0,z:0},day={hour:11,season:'spring',rain:0} as const,night={...day,hour:0.5};
 it('lets only animals in reach and awake call, from their own place',()=>{
  const near=animal('jay',20),n=nextCall([near,animal('jay',900)],ears,day,60,()=>.001);expect(n?.animal).toBe(near);expect(nextCall([animal('owl',30)],ears,day,60,()=>.001)).toBeNull();expect(nextCall([animal('owl',30)],ears,night,60,()=>.001)?.call).toBe('hoot');
  expect(nextCall([animal('finch',10)],ears,{...day,rain:1},60,()=>.001)).toBeNull();expect(nextCall([animal('deer',5)],ears,day,60,()=>0)).toBeNull();for(const c of Object.values(CALLS))expect(c.ref).toBeLessThan(c.reach);
 });
 it('knows left from right and near from far',()=>{const e={...ears,fx:0,fy:0,fz:-1};expect(side(e,{x:5,y:0,z:0})).toBeCloseTo(1);expect(side(e,{x:-5,y:0,z:0})).toBeCloseTo(-1);expect(side(e,{x:0,y:0,z:-9})).toBeCloseTo(0);expect(fall(3,6)).toBe(1);expect(fall(60,6)).toBeCloseTo(.1)});
});
describe('budget',()=>{it('gives way when frames run long, returns slowly, and ignores a pause',()=>{const g=createGovernor();for(let i=0;i<200;i++)g.frame(1/15);expect(g.level).toBe(LEAST);g.frame(20);const low=g.level;for(let i=0;i<60;i++)g.frame(1/60);expect(g.level).toBe(low);for(let i=0;i<6000;i++)g.frame(1/60);expect(g.level).toBe(1);const h=createGovernor();for(let i=0;i<500;i++)h.frame(1/36);expect(h.level).toBe(1)})});
describe('where the plots stand',()=>{
 it('keeps well away from protected points and other places',()=>{
  const near={x:0,z:0},keep=[{x:0,z:500},{x:-450,z:0}],taken=[{x:40,z:0,r:20}],s=farmSites({height:(x:number,z:number)=>x*.01+z*.02,footprints:[{x:-30,z:-30,r:12}],taken,channels:[[[100,-300],[100,300]]],near,keep}) as FarmSite[];expect(s.map(q=>q.id).sort()).toEqual([...PLOTS].sort());
  for(const q of s){for(const k of keep)expect(Math.hypot(q.x-k.x,q.z-k.z)).toBeGreaterThan(KEEP+q.r);for(const o of s)if(o!==q)expect(Math.hypot(q.x-o.x,q.z-o.z)).toBeGreaterThan(q.r+o.r)}
  expect(s.find(q=>q.id==='restore')!.pad).toBeNull();
 });
 it('is what the land file says, when it has been built',()=>{let w:{farm?:FarmSite[];buildings:{x:number;z:number;w:number;d:number}[];areas:{id:string;x:number;z:number}[]};try{w=JSON.parse(readFileSync('../assets/export/worlds/living-earth/world.json','utf8'))}catch{return}
  if(!w.farm)return;const r=w.areas.find(a=>a.id==='area-r')!;for(const q of w.farm){expect(Math.hypot(q.x-r.x,q.z-r.z)).toBeGreaterThan(KEEP);for(const b of w.buildings)expect(Math.hypot(q.x-b.x,q.z-b.z)).toBeGreaterThan(q.r+Math.min(b.w,b.d)/2)}});
});
