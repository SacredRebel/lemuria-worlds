import {existsSync,readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {describe,expect,it} from 'vitest';
import {placeFor} from '../src/game/dashboard/places';
import {holdWorld} from '../src/game/world-rest';
import {toLocal} from '../src/worlds/living-earth/terrain';
import {LESSONS} from '../src/worlds/living-earth/tale/lessons';
import {KEEPS,PEOPLE as TALE,SITES,TAKES} from '../src/worlds/living-earth/tale/places';
import {backFromLyra,LYRA_GATE,outOfGate,throughGate} from '../src/worlds/lyra/gate';
import {ARRIVE,EDGE,GATE,Land,RINGS,REALMS,Walk,walk,type Ground,type Plan,type RealmId,type XYZ} from '../src/worlds/lyra/plan';
import {FORMS,KEYS,LEMURIA_GATE,MIRROR,MOON_ROOM,NPCS,PASSERS,PEOPLE,QUESTS,SANCTUARY,SIDES,STAR_GATE,SUN_ROOM,TABLETS,type Step} from '../src/worlds/lyra/story';
import {Journey,SAVE_KEY,THINGS,canFly,freshSave,keysOf,parts,readSave,realmOpen,type Deed} from '../src/worlds/lyra/journey';
import {glows,MATE_ACTS,pairStone,pairWakes,readMessage,readTag,tabsCompany,tagFrom,tagTurns,wakeStone,writeTag,type Mate,type Stone,type Tag,type Wire} from '../src/worlds/lyra/company';
import {dressing} from '../src/worlds/lyra/realms';
import {FILM,FILM_SECONDS} from '../src/worlds/lyra/film';
import {splitPlace,turnsOf,wireYaw} from '../src/multiplayer/live/protocol';
import {placeName,placeRoute} from '../src/multiplayer/live/places';
import {DOORS} from '../src/worlds/skysea/tide-doors';

const deeds=(s:Step):Deed[]=>s.kind==='talk'?[{do:'talk',who:s.who}]:s.kind==='go'?[{do:'reach',step:s.id}]:s.kind==='touch'?s.spots.map((_,i)=>({do:'touch' as const,step:s.id,i})):s.kind==='song'?s.tune.map(i=>({do:'note' as const,step:s.id,i})):s.kind==='dials'?[{do:'dials',step:s.id,set:s.want}]:s.kind==='rings'?RINGS[s.ring].map((_,i)=>({do:'ring' as const,step:s.id,i})):s.kind==='gate'?[{do:'gate',to:s.to}]:s.kind==='pair'?[{do:'pair'}]:s.kind==='form'?[{do:'form'}]:[{do:'placed',n:s.n}];
/** Everything within reach on foot, on squares of `m` metres. */
function reach(g:Ground,from:XYZ,m=.5){const seen=new Set<string>(),todo=[from],k=(p:XYZ)=>Math.round((p.x-from.x)/m)+','+Math.round((p.z-from.z)/m)+','+Math.round(p.y/1.6);seen.add(k(from));for(let i=0;i<todo.length;i++)for(const[dx,dz]of[[m,0],[-m,0],[0,m],[0,-m]]){const p=todo[i],q=walk(g,p,dx,dz);if(Math.hypot(q.x-p.x-dx,q.z-p.z-dz)>.05)continue;const id=k(q);if(!seen.has(id)){seen.add(id);todo.push(q)}}return todo}
const spotsOf=(s:Step):readonly XYZ[]=>s.kind==='touch'?s.spots:s.kind==='go'||s.kind==='song'||s.kind==='dials'?[s.at]:[];

describe('The Seven Keys',()=>{
 it('is seven chapters of five quests, one key each, and three stories beside the road',()=>{expect(QUESTS).toHaveLength(35);for(let c=0;c<7;c++){const q=QUESTS.filter(q=>q.chapter===c);expect(q).toHaveLength(5);expect(q.filter(q=>q.key!==undefined).map(q=>q.key)).toEqual([c])}expect(KEYS).toHaveLength(7);expect(new Set([...QUESTS,...SIDES].map(q=>q.id)).size).toBe(38)});
 it('can be told from beginning to end, and nothing can be skipped',()=>{const s=freshSave(),j=new Journey(s);
  for(const q of QUESTS){expect(j.main).toBe(q);for(const t of q.steps){expect(realmOpen(s,t.realm),q.id+' '+t.id).toBe(true);const later=QUESTS[QUESTS.indexOf(q)+1]?.steps[0];if(later&&later.kind==='talk'&&!(t.kind==='talk'&&t.who===later.who))expect(j.tell({do:'talk',who:later.who})).toBeNull();for(const d of deeds(t))expect(j.tell(d),q.id+' '+t.id).not.toBeNull()}}expect(j.main).toBeNull();expect(j.keys).toBe(7)});
 it('opens each world with the key before it',()=>{const s=freshSave();expect(REALMS.filter(r=>realmOpen(s,r))).toEqual(['aurelia']);REALMS.forEach((_,i)=>{s.done=i*5;expect(REALMS.filter(r=>realmOpen(s,r))).toHaveLength(i+1)});expect(canFly({...freshSave(),done:20},'aurelia')).toBe(false);expect(canFly(freshSave(),'aerie')).toBe(true)});
 it('begins a tune again after a wrong bell, and counts nothing twice',()=>{const s=freshSave();s.done=8;s.step=1;const j=new Journey(s);expect(j.step?.kind).toBe('song');j.tell({do:'note',step:'here',i:0});expect(s.marks).toHaveLength(1);expect(j.tell({do:'note',step:'here',i:1})?.wrong).toBe(true);expect(s.marks).toEqual([]);s.done=0;s.step=1;j.tell({do:'touch',step:'lamps',i:2});expect(j.tell({do:'touch',step:'lamps',i:2})).toBeNull();expect(j.tell({do:'touch',step:'lamps',i:9})).toBeNull()});
 it('gives every answer that a ring puzzle needs in its own hint',()=>{for(const q of QUESTS)for(const t of q.steps)if(t.kind==='dials'){expect(t.want.every(w=>Number.isInteger(w)&&w>=0&&w<8)).toBe(true);expect(t.hint.length).toBeGreaterThan(40)}});
 it('knows everyone it sends a traveller to, and lets no name repeat',()=>{for(const q of QUESTS)for(const t of q.steps)if(t.kind==='talk'){expect(NPCS.find(n=>n.id===t.who)?.realm).toBe(t.realm);expect(t.says.length).toBeGreaterThan(0)}expect(new Set(NPCS.map(n=>n.name)).size).toBe(NPCS.length);expect(new Set(NPCS.map(n=>n.people)).size).toBe(PEOPLE.length)});
 it('promises no reward, no cure and no real place',()=>{const all=[...QUESTS,...SIDES].flatMap(q=>[q.why,q.end,...q.steps.flatMap(t=>[t.text,...(t.kind==='talk'?t.says:[])])]).concat(NPCS.flatMap(n=>[n.idle,...n.about.flat()])).join(' ');expect(all).not.toMatch(/\bXP\b|token|\$|heal|cure|frequency|Black Mountain|galaxy/i)});
 it('keeps history, astronomy, belief and fiction apart on its tablets',()=>{expect(new Set(TABLETS.map(t=>t.kind)).size).toBe(4);expect(TABLETS.find(t=>t.id==='lyra')!.text).toMatch(/not a galaxy/);expect(TABLETS.find(t=>t.id==='giza')!.text).toMatch(/no evidence of help/);expect(TABLETS.find(t=>t.id==='starseed')!.text).toMatch(/belief, not astronomy/)});
});
describe('Lyra save',()=>{
 it('reads back what it wrote',()=>{const s=freshSave();s.done=12;s.realm='pleiades';s.form='arcturian';s.dye=3;s.rooms[2]=4;s.at={x:1,y:2,z:3,yaw:1};s.read=['lyra'];s.side={'two-lights':{step:0,marks:[],done:true}};expect(readSave(JSON.stringify(s))).toEqual(s)});
 it('survives a missing, broken or edited save, and opens nothing for it',()=>{for(const raw of[null,'','{','5','[]','null','{"v":2,"done":35}'])expect(readSave(raw)).toEqual(freshSave());const s=readSave(JSON.stringify({v:1,done:99,step:-4,realm:'sun',form:'dragon',dye:77,rooms:[10,'x'],at:{x:1e9,y:0,z:0,yaw:0},settings:{volume:9,quality:'8k'}}));expect(s.done).toBe(0);expect(s.realm).toBe('aurelia');expect(s.form).toBe('lyran');expect(s.at).toBeNull();expect(s.rooms.every(r=>THINGS[r].after===0)).toBe(true);expect(s.settings.volume).toBe(1);expect(s.settings.quality).toBe('auto')});
 it('opens forms with keys',()=>{for(const p of PEOPLE)expect(FORMS[p].after).toBeLessThan(7);expect(keysOf({done:35})).toBe(7);expect(SAVE_KEY).toBe('lemuria:lyra:v1')});
});
describe('The smaller worlds',()=>{
 for(const id of REALMS.filter(r=>r!=='aurelia') as Exclude<RealmId,'aurelia'>[])it(id+' can be crossed on foot to every person and thing in it',()=>{
  const{posts}=dressing(id),g=new Land(id,posts),all=reach(g,{...ARRIVE,y:g.height(ARRIVE.x,ARRIVE.z)},1),near=(p:{x:number;z:number},r:number)=>all.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<r);expect(all.length).toBeGreaterThan(300);expect(near(GATE,2.6),'gate').toBe(true);
  if(id==='aerie')return;for(const n of NPCS.filter(n=>n.realm===id))expect(near(n.at,2),n.id).toBe(true);for(const q of QUESTS)for(const t of q.steps)if(t.realm===id)for(const p of spotsOf(t))expect(near(p,1.6),q.id+' '+JSON.stringify(p)).toBe(true)},20000);
 it('has somewhere to land beside everything in the sky kingdom',()=>{const g=new Land('aerie',dressing('aerie').posts);for(const n of NPCS.filter(n=>n.realm==='aerie'))expect(g.height(n.at.x,n.at.z)).toBeGreaterThan(-5);for(const q of QUESTS)for(const t of q.steps)if(t.realm==='aerie')for(const p of spotsOf(t))expect(g.height(p.x,p.z),q.id).toBeGreaterThan(-5);for(const r of[...RINGS.first,...RINGS.storm])expect(r.y-g.height(r.x,r.z)).toBeGreaterThan(4)});
 it('ends in an edge, never a fall',()=>{for(const r of REALMS)if(r!=='aurelia'&&r!=='aerie')expect(new Land(r).floor(EDGE[r]+2,0,0)).toBeNull()});
});
const at='../assets/export/worlds/lyra/';
describe.skipIf(!existsSync(at+'walk.bin'))('The capital (with its imported assets)',()=>{
 const plan=()=>JSON.parse(readFileSync(at+'plan.json','utf8')) as Plan,grid=()=>{const b=inflateSync(readFileSync(at+'walk.bin'));return new Walk(plan().walk,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer)};
 it('leads on foot from the gate of Lemuria to every person, quest and tablet',()=>{
  const g=grid(),start=g.stand({x:0,y:.35,z:226})!,all=reach(g,start),by=new Map<string,XYZ[]>();for(const q of all){const k=Math.floor(q.x/4)+','+Math.floor(q.z/4);(by.get(k)??by.set(k,[]).get(k)!).push(q)}
  const near=(p:XYZ,r:number)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of by.get((Math.floor(p.x/4)+i)+','+(Math.floor(p.z/4)+j))??[])if(Math.hypot(q.x-p.x,q.z-p.z)<r&&Math.abs(q.y-p.y)<2.5)return true;return false},lost:string[]=[];
  for(const n of NPCS.filter(n=>n.realm==='aurelia'))if(!near(n.at,2))lost.push(n.id);for(const t of TABLETS)if(!near(t.at,1.7))lost.push('tablet '+t.id);for(const[n,p,r]of[['star gate',STAR_GATE,3.6],['lemuria',LEMURIA_GATE,2.8],['mirror',MIRROR,2.4],['sun',SUN_ROOM,1.8],['moon',MOON_ROOM,1.8],['sanctuary',SANCTUARY,2],['ship',{x:188,y:.2,z:96},4]] as const)if(!near(p,r))lost.push(n);
  for(const q of[...QUESTS,...SIDES])for(const t of q.steps)if(t.realm==='aurelia')for(const p of spotsOf(t))if(!near(p,t.kind==='go'?t.r:2.2))lost.push(q.id+' '+JSON.stringify(p));for(const w of PASSERS)for(const[x,z]of w.route)if(!near({x,y:w.y??.2,z},1.5))lost.push('route '+x+','+z);expect(lost).toEqual([]);
 },60000);
});
describe('Travelling together',()=>{
 const tag=(o:Partial<Tag>={}):Tag=>({realm:'aurelia',form:'lyran',dye:0,chamber:null,...o}),mate=(o:Partial<Tag>):Mate=>({id:'b',name:'B',x:0,y:0,z:0,yaw:0,speed:0,act:'idle',tag:tag(o)});
 it('tells the server only which world, so that people dressed differently still hear each other, and the rest in whole turns',()=>{const seen=new Set<number>();for(const form of PEOPLE)for(let dye=0;dye<8;dye++)for(const chamber of[null,'sun','moon'] as const){const t=tag({form,dye,chamber}),n=tagTurns(t);seen.add(n);for(const yaw of[0,Math.PI,-Math.PI,3.1301,-9.5,2]){const w=Math.fround(wireYaw(yaw,n));expect(Math.abs(w)).toBeLessThan(1e5);expect(tagFrom('aurelia',turnsOf(w))).toEqual(t);expect(Math.cos(w-yaw)).toBeGreaterThan(.999)}}expect(seen.size).toBe(240);expect(tagFrom('mars',0)).toBeNull();expect(tagFrom('sun',-1)).toBeNull();expect(tagFrom('sun',240)).toBeNull();expect(splitPlace('lyra:sirius')).toEqual({place:'lyra',run:'sirius'});const t=tag({realm:'pleiades',form:'pleiadian-man',dye:7,chamber:'moon'});expect(readTag(writeTag(t))).toEqual(t);for(const bad of['','aurelia','mars:lyran:0','aurelia:lyran:9','aurelia:lyran:0:attic','aurelia:lyran:0:sun:x',7,null])expect(readTag(bad)).toBeNull();expect(splitPlace('skysea:bell:3')).toEqual({place:'skysea',run:'bell:3'});expect(placeName('lyra')).toBe('Lyra');expect(placeRoute('lyra')).toBe('/worlds/lyra')});
 it('counts the two lights for both or for neither, however late the news and however slow one computer',()=>{
  // Two games with their own clocks: what one shows reaches the other `late` seconds later; the second draws a frame every `frame` seconds.
  let both=0,neither=0;
  for(const late of[.1,.6,1.5,2.5])for(const frame of[.1,.5,2])for(let after=0;after<30;after+=.5){
   const sides=[{at:0,c:'sun' as const,frame:.1},{at:after,c:'moon' as const,frame}].map(q=>({...q,t:0,next:0,stone:null as Stone|null,pressed:false,turns:0,paired:-99,said:[] as {at:number;tag:Tag}[]}));
   for(let now=0;now<120;now+=.1)sides.forEach((a,i)=>{if(now<a.next)return;a.next=now+a.frame;a.t+=Math.min(a.frame,.25);
    if(!a.pressed&&now>=a.at){a.pressed=true;a.stone=wakeStone(a.c,a.t)}
    const shown=()=>tag({chamber:glows(a.stone,a.t)?a.stone!.chamber:null}),heard=sides[1-i].said.filter(q=>q.at+late<=now).at(-1);
    const lit=a.t-a.paired>20&&heard?pairStone(a.stone,a.t,shown(),[mate(heard.tag)]):null;if(lit){a.stone=lit;a.paired=a.t;a.turns++}if(a.said.at(-1)?.tag.chamber!==shown().chamber)a.said.push({at:now,tag:shown()})});
   expect(sides.map(q=>q.turns),`late ${late}, frame ${frame}, after ${after}`).toEqual(sides[0].turns?[1,1]:[0,0]);if(sides[0].turns)both++;else neither++;
   if(after<5)expect(sides[0].turns).toBe(1)}
  expect(both).toBeGreaterThan(0);expect(neither).toBeGreaterThan(0)});
 it('wakes the two lights only for two people, in different chambers, at once',()=>{expect(pairWakes(tag({chamber:'sun'}),[])).toBe(false);expect(pairWakes(tag({chamber:'sun'}),[mate({chamber:'sun'})])).toBe(false);expect(pairWakes(tag(),[mate({chamber:'moon'})])).toBe(false);expect(pairWakes(tag({chamber:'sun'}),[mate({chamber:null}),mate({chamber:'moon'})])).toBe(true)});
 it('shares poses between tabs, and drops what is malformed or old',()=>{const ears=new Set<(m:unknown)=>void>(),wire=():Wire=>{let f:(m:unknown)=>void=()=>{};return{post:m=>{for(const e of[...ears])if(e!==f)e(structuredClone(m))},listen:g=>{f=g;ears.add(g);return()=>ears.delete(g)},close(){}}};let now=0;const a=tabsCompany('aaaaaaaa-1',wire(),()=>now),b=tabsCompany('bbbbbbbb-2',wire(),()=>now),p={x:1,y:0,z:2,yaw:0,speed:1,act:'walk' as const,tag:tag({form:'avian'})};a.move(p);expect(b.mates()).toMatchObject([{x:1,z:2,act:'walk',tag:{form:'avian'}}]);now=6000;expect(b.mates()).toEqual([]);now=6200;a.move(p);expect(b.mates()).toHaveLength(1);a.close();expect(b.mates()).toEqual([]);
  const good={v:'lemuria.lyra.company.v1',id:'cccccccc-3',seq:1,pose:{...p,tag:writeTag(p.tag)}};expect(readMessage(good)).not.toBeNull();for(const bad of[{...good,extra:1},{...good,seq:0},{...good,pose:{...good.pose,x:NaN}},{...good,pose:{...good.pose,x:1e6}},{...good,pose:{...good.pose,act:'explode'}},{...good,id:'<b>'}])expect(readMessage(bad)).toBeNull();expect(MATE_ACTS).toContain('dance')});
});
describe('The way in and out',()=>{
 it('opens inside the game, is held while a menu lies over it, and starts anew through a gate',()=>{expect(placeFor('/worlds/lyra')?.id).toBe('lyra');const loc=(key:string,state:unknown=null)=>({key,state,pathname:'/worlds/lyra',search:'',hash:''}),a=holdWorld(null,'lyra',loc('1'))!;expect(holdWorld(holdWorld(a,undefined,loc('2')),'lyra',loc('3'))!.visit).toBe('1');expect(holdWorld(holdWorld(a,undefined,loc('2')),'lyra',loc('4',{through:{gate:'lyra'}}))!.visit).toBe('4')});
 it('carries only what it should',()=>{expect(throughGate({through:{gate:'lyra',tabs:true}})).toEqual({through:true,tabs:true});expect(throughGate({through:{door:'bell',tabs:true}})).toEqual({through:false,tabs:false});expect(backFromLyra({lyra:{back:true,tabs:false,keys:3}})).toEqual({tabs:false,keys:3});expect(backFromLyra({lyra:{back:true,keys:400}})!.keys).toBe(0);expect(backFromLyra(null)).toBeNull()});
 it('stands clear of the tide doors',()=>{for(const d of DOORS)expect(Math.hypot(d.x-LYRA_GATE.x,d.z-LYRA_GATE.z)).toBeGreaterThan(12)});
 const land='../assets/export/worlds/living-earth/world.json';
 it.skipIf(!existsSync(land))('stands clear of every building, work site, garden and person of Living Earth',()=>{const w=JSON.parse(readFileSync(land,'utf8'));for(const p of[LYRA_GATE,outOfGate()]){for(const b of w.buildings){const q=toLocal(p,b);expect(Math.abs(q.x)<b.w/2+4&&Math.abs(q.z)<b.d/2+4,b.id).toBe(false)}for(const c of w.civic)expect(Math.hypot(p.x-c.x,p.z-c.z)).toBeGreaterThan(c.r+4);for(const g of w.worlds)expect(Math.hypot(p.x-g.x,p.z-g.z)).toBeGreaterThan(g.r);for(const g of[w.grounds.garden,w.grounds.sanctuary])expect(Math.max(Math.abs(p.x-g.x),Math.abs(p.z-g.z))).toBeGreaterThan(g.r+4);for(const q of[...TALE.map(q=>q.at),...SITES,...KEEPS,...TAKES,...LESSONS])expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(6.5)}});
 it('runs its film for ninety seconds, all of it in worlds that can be walked',()=>{expect(FILM_SECONDS).toBe(90);for(const s of FILM)expect(REALMS).toContain(s.realm);expect(parts(QUESTS[0].steps[1])).toBe(4)});
});
