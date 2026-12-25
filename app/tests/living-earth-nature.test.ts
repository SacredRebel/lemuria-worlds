import {readFileSync,readdirSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {climateAt,hourOf,moonAt,SEASON_DAYS,seasonOf,sunAt,SUN_SECONDS,type Climate} from '../src/worlds/living-earth/climate';
import {newAir,stepAir} from '../src/worlds/living-earth/air';
import {rains} from '../src/worlds/living-earth/garden';
import {Channels,flowerPatch,plantSolid,plantsIn,type Plant} from '../src/worlds/living-earth/scatter';
import {areaAt,createSoundscape,levels,stride,type Hearing} from '../src/worlds/living-earth/sound';
import type {Ground} from '../src/worlds/living-earth/terrain';
import {Ways} from '../src/worlds/living-earth/ways';
import {about,inSight,LIGHT_LIFE,RICH_LIFE,Wild,WILDLIFE,type Watcher} from '../src/worlds/living-earth/wildlife';

const noon:Climate={hour:12,season:'spring',rain:0,wind:.3,cloud:.2,life:.8};
const at=(q:Partial<Climate>):Climate=>({...noon,...q});
/** A gentle, fully loaded hillside with one building pad, so the rules can be tested without the terrain files. */
const land=()=>{const h=(x:number,z:number)=>Math.sin(x*.012)*6+Math.cos(z*.015)*5,pad={x:0,z:0,hx:10,hz:8,yaw:0,y:5};return{world:{tile:{cells:64},grid:{cell:5}},tileOrigin:(k:string)=>{const[a,b]=k.split('_').map(Number);return{x:a*320-640,z:b*320-640}},pads:[pad],height:h,land:h,natural:h,far:h,ways:new Ways(undefined),ready:()=>true,inside:()=>true,loaded:1,slope:(x:number,z:number,s=1)=>({x:(h(x+s,z)-h(x-s,z))/(2*s),z:(h(x,z+s)-h(x,z-s))/(2*s)})} as unknown as Ground};
const dry={near:()=>30,nearest:()=>null} as unknown as Channels;
const watcher=(q:Partial<Watcher>={}):Watcher=>({x:60,y:0,z:60,speed:0,crouch:false,...q});

describe('Living Earth climate',()=>{
 it('is the same for the same moment and always in range',()=>{
  for(let day=1;day<120;day++)for(const part of[0,.3,.9]){const c=climateAt({seconds:day*40,day,part,life:.5});expect(climateAt({seconds:day*40,day,part,life:.5})).toEqual(c);for(const v of[c.rain,c.wind,c.cloud,c.life]){expect(v).toBeGreaterThanOrEqual(0);expect(v).toBeLessThanOrEqual(1)}}
 });
 it('rains only on the garden rain days',()=>{for(let day=1;day<200;day++)expect(climateAt({seconds:0,day,life:.5}).rain>0,`day ${day}`).toBe(rains(day))});
 it('has no jump where one day meets the next, or one season meets the next',()=>{
  let last=climateAt({seconds:0,day:1,part:0,life:.5});
  for(let i=1;i<SEASON_DAYS*4*50+100;i++){const c=climateAt({seconds:i*1.5,day:1+Math.floor(i/50),part:i%50/50,life:.5});for(const k of['rain','wind','cloud'] as const)expect(Math.abs(c[k]-last[k]),`${k} at day ${1+i/50}`).toBeLessThan(.16);last=c}
 });
 it('turns the sun once a cycle and puts it where it belongs',()=>{
  expect(hourOf(0)).toBe(8);expect(hourOf(SUN_SECONDS)).toBeCloseTo(8);
  expect(sunAt(12,'summer').y).toBeGreaterThan(sunAt(12,'winter').y);expect(sunAt(12,'winter').z).toBeGreaterThan(0);expect(sunAt(8,'spring').x).toBeGreaterThan(0);expect(sunAt(17,'spring').x).toBeLessThan(0);expect(sunAt(0,'spring').y).toBeLessThan(0);
  for(let h=0;h<24;h+=.5)for(const s of['spring','summer','autumn','winter'] as const){const d=sunAt(h,s);expect(Math.hypot(d.x,d.y,d.z)).toBeCloseTo(1);if(sunAt(h,s).y<-.1)expect(moonAt(h,s).y).toBeGreaterThan(0)}
  expect([1,13,25,37,49].map(seasonOf)).toEqual(['spring','summer','autumn','winter','spring']);
 });
 it('glides across midnight and to a new season instead of cutting',()=>{
  const a=newAir(at({hour:23.9}),false);stepAir(a,at({hour:.1}),1/60);expect(a.now.hour>23.8||a.now.hour<.1).toBe(true);
  const g=a.green.value;stepAir(a,at({hour:.1,season:'summer'}),1/60);expect(Math.abs(a.green.value-g)).toBeLessThan(.05);for(let i=0;i<900;i++)stepAir(a,at({hour:.1,season:'summer'}),1/60);expect(a.green.value).toBeLessThan(.3);
  const still=newAir(noon,true);stepAir(still,noon,.1);expect(still.time.value).toBe(0);expect(still.wind.value).toBe(0);
 });
});

describe('Living Earth planting',()=>{
 it('gives both kinds of tree a trunk to walk around, and brush none',()=>{
  const p:Plant={kind:'sycamore',x:1,y:2,z:3,size:8,yaw:0,tone:.5};expect(plantSolid(p)).not.toBeNull();expect(plantSolid({...p,kind:'oak'})).not.toBeNull();expect(plantSolid({...p,kind:'sage'})).toBeNull();expect(plantSolid({...p,kind:'shrub'})).toBeNull();
 });
 it('grows sycamores only beside drainage lines',()=>{
  const g=land(),wet={near:(x:number)=>Math.abs(x-100),nearest:()=>null} as unknown as Channels;
  for(const key of['2_2','1_2','2_1']){for(const p of plantsIn(g,wet,key,1))if(p.kind==='sycamore')expect(Math.abs(p.x-100)).toBeLessThan(13);expect(plantsIn(g,dry,key,1).some(p=>p.kind==='sycamore')).toBe(false)}
 });
 it('keeps wildflowers to patches',()=>{let n=0;for(let x=0;x<100;x++)for(let z=0;z<100;z++){const f=flowerPatch(x*9,z*9);expect(Math.abs(f)).toBeLessThanOrEqual(1);if(f!==0)n++}expect(n).toBeGreaterThan(300);expect(n).toBeLessThan(6000)});
});

describe('Living Earth wildlife',()=>{
 const trees:Plant[]=Array.from({length:40},(_,i)=>({kind:'oak',x:-90+(i%8)*28,y:0,z:-90+Math.floor(i/8)*40,size:6,yaw:0,tone:.5}));
 const run=(c:Climate,who:(i:number)=>Watcher,steps=300,most=RICH_LIFE)=>{const w=new Wild(land(),dry,most,[{x:70,z:60}]);for(let i=0;i<steps;i++)w.step(.05,who(i),c,trees);return w};
 it('repeats exactly',()=>{const a=run(noon,()=>watcher()).all();expect(a.length).toBeGreaterThan(5);expect(run(noon,()=>watcher()).all()).toEqual(a)});
 it('never puts an animal on foot on a building pad, and stays in budget',()=>{
  for(const hour of[7,12,18,23]){const g=land(),w=new Wild(g,dry,LIGHT_LIFE),n:Record<string,number>={};for(let i=0;i<900;i++){w.step(.05,watcher({x:-60+i*.13,z:Math.sin(i*.02)*20,speed:2.6}),at({hour}),trees);
   for(const a of w.all())if(['deer','rabbit','quail'].includes(a.species))expect(w.open(a.x,a.z,9),`${a.species} at ${a.x.toFixed(1)},${a.z.toFixed(1)}`).toBe(true)}
   for(const a of w.all())n[a.species]=(n[a.species]??0)+1;for(const[k,v]of Object.entries(n))expect(v).toBeLessThanOrEqual(LIGHT_LIFE[k as keyof typeof LIGHT_LIFE])}
 });
 it('sends deer away from a runner, and lets a quiet person nearer',()=>{
  const c=at({hour:7,life:1}),near=(speed:number,crouch:boolean)=>{const w=run(c,()=>watcher(),40),d=w.all().find(a=>a.species==='deer')!;expect(d).toBeTruthy();const who=watcher({x:d.x+17,z:d.z,speed,crouch});for(let i=0;i<60;i++)w.step(.05,who,c,trees);const e=w.all().find(a=>a.key===d.key)!;return Math.hypot(e.x-who.x,e.z-who.z)};
  expect(near(7.4,false)).toBeGreaterThan(26);expect(near(1,true)).toBeLessThan(22);
 });
 it('keeps each kind to its own hours, weather and season',()=>{
  expect(about('owl',noon)).toBe(0);expect(about('owl',at({hour:0}))).toBeGreaterThan(0);expect(about('hawk',at({hour:0}))).toBe(0);expect(about('hawk',at({rain:1}))).toBe(0);expect(about('bee',at({season:'winter'}))).toBe(0);expect(about('butterfly',noon)).toBeGreaterThan(.5);expect(about('bat',at({hour:21,season:'winter'}))).toBe(0);expect(about('deer',at({hour:6.3}))).toBeGreaterThan(about('deer',noon));
 });
 it('has more animals where the land is more alive',()=>{const n=(life:number)=>{let t=0;for(const x of[60,-200,250])t+=run(at({life}),()=>watcher({x}),30).all().length;return t};expect(n(1)).toBeGreaterThan(n(0))});
 it('counts a sighting only near and in view',()=>{const a={key:'d',species:'deer' as const,x:0,y:1,z:-30,yaw:0,gait:0,phase:0,pose:0,size:1,bank:0},eye={x:0,y:1.6,z:0};expect(inSight(a,eye,{x:0,y:0,z:-1})).toBe(true);expect(inSight(a,eye,{x:0,y:0,z:1})).toBe(false);expect(inSight({...a,z:-90},eye,{x:0,y:0,z:-1})).toBe(false)});
 it('describes every animal once, in plain words',()=>{expect(new Set(WILDLIFE.map(w=>w.id)).size).toBe(WILDLIFE.length);for(const w of WILDLIFE){expect(w.note.length).toBeGreaterThan(30);expect(w.where&&w.when&&w.latin).toBeTruthy()}expect(JSON.stringify(WILDLIFE).toLowerCase()).not.toContain('firefl')});
});

describe('Living Earth sound',()=>{
 const h=(q:Partial<Hearing>={}):Hearing=>({...noon,height:0,indoors:false,gait:'idle',speed:0,moved:0,channel:400,trees:.3,surface:'grass',...q});
 it('follows the hour, the season and the weather',()=>{
  expect(levels(h()).birds).toBeGreaterThan(.2);expect(levels(h()).crickets).toBeLessThan(.02);expect(levels(h({hour:23,season:'summer'})).crickets).toBeGreaterThan(.3);expect(levels(h({hour:23,season:'winter'})).crickets).toBeLessThan(.05);
  expect(levels(h({channel:3})).water).toBe(0);expect(levels(h({channel:3,rain:.8})).water).toBeGreaterThan(.5);expect(levels(h({rain:.8})).birds).toBe(0);expect(levels(h({indoors:true})).muffle).toBeLessThan(1000);expect(levels(h({height:250})).wind).toBeGreaterThan(levels(h()).wind);
 });
 it('gives each area its own layer',()=>{
  const b=(folder:string,x:number)=>({folder,x,z:0,w:20,d:20});const town=[b('village',0),b('sacred',300),b('residences',600),b('drawn',900)];
  expect(areaAt(town,30,0)).toBe('village');expect(areaAt(town,330,0)).toBe('sacred');expect(areaAt(town,600,20)).toBe('residences');expect(areaAt(town,900,0)).toBe('open');expect(areaAt(town,150,0)).toBe('open');
  expect(levels(h({area:'village'})).murmur).toBeGreaterThan(.3);expect(levels(h()).murmur).toBe(0);expect(levels(h({area:'sacred'})).drone).toBeGreaterThan(0);expect(levels(h({area:'village'})).drone).toBe(0);
 });
 it('steps faster at a walk than it stands still',()=>{expect(stride('idle')).toBe(Infinity);expect(stride('jump')).toBe(Infinity);expect(stride('sprint')).toBeGreaterThan(stride('walk'))});
 it('does nothing, safely, without Web Audio',()=>{const s=createSoundscape();s.start();s.update(h());s.setVolume(NaN);s.mute(true);expect(s.on).toBe(false);s.dispose();s.dispose();s.start()});
 it('uses no recordings or downloads anywhere in the nature code',()=>{const dir='src/worlds/living-earth/';for(const f of readdirSync(dir).filter(f=>/^(sound|Sky|air|flora|wildlife|Wildlife)\./.test(f)))expect(readFileSync(dir+f,'utf8'),f).not.toMatch(/fetch\(|new Audio\(|\.(mp3|ogg|wav|png|jpg|glb)['"]/)});
});
