import {WORKS} from '../src/worlds/living-earth/civic';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {describe,expect,it} from 'vitest';
import {cutTile,decodeGrey16,levelSpot} from '../scripts/assets/living-earth-pack.mjs';
import {Ground,padWeight,readWorld,toLocal,toWorld,wantedTiles,type EarthWorld} from '../src/worlds/living-earth/terrain';
import {CLIMB,gradeFactor,pushOut,SPEED,standing,stepBody,still,type Body,type Land,type Move} from '../src/worlds/living-earth/movement';
import {placeHouse,placeWalker,roomOf,stepWalker,outdoors,type Walker} from '../src/worlds/living-earth/world-walk';
import {back,boom,easeBoom,flyover,holdFree,nextView,thin} from '../src/worlds/living-earth/view';
import {ctrlTap,landTrauma,shake,stepRate} from '../src/worlds/living-earth/kit/feel-math';
import {BEDS,DAY_SECONDS,freshGarden,gather,nextDay,refill,ripe,share,SPECIES,suggestTool,tick,work,type Garden} from '../src/worlds/living-earth/garden';
import {canPlace,cellOf,centre,cleanName,freshPlot,itemAt,PIECES,place,remove} from '../src/worlds/living-earth/plot';
import {current,doneCount,MISSIONS,missionDone,nextStep,QUESTION,record,type Doing,type Progress} from '../src/worlds/living-earth/missions';
import {GUIDE_LABEL,GUIDE_NOTE,guideDelivery,guideLine,ideas,FIRST_STEPS} from '../src/worlds/living-earth/guide';
import {decodeEarth,encodeEarth,exportEarth,freshEarth,importEarth,readEarth,saveKey,writeEarth} from '../src/worlds/living-earth/save';
import {COOP,freshBeds,merge,parse,Session,tend,type Transport} from '../src/worlds/living-earth/coop';
import {ACTIONS,actionFor,allowedKey,defaultKeys,keysFrom,PAD,readPad,rebind} from '../src/worlds/living-earth/input';
import {Channels,plantsIn} from '../src/worlds/living-earth/scatter';
import {planRoute,readInteraction,startGuide} from '../src/worlds/residences/residence-walk';

const flat:Land={height:()=>0,slope:()=>({x:0,z:0}),ready:()=>true,solids:()=>[]};
const hill=(grade:number):Land=>({...flat,height:(_x,z)=>-z*grade,slope:()=>({x:0,z:-grade})});
const go=(m:Partial<Move>):Move=>({...still,...m});
const run=(land:Land,b:Body,m:Move,seconds:number,dt=1/60)=>{let s=b;for(let t=0;t<seconds-1e-9;t+=dt)s=stepBody(land,s,m,dt);return s};
const speed=(b:Body)=>Math.hypot(b.vx,b.vz);

/** A tiny land: 2 × 2 tiles of 64 cells with a plane rising to the east. */
function tiny(){
 const cells=64,cols=129,rows=129,world={schema:'lemuria.living-earth.v1',credit:'c',status:'s',grid:{cols,rows,cell:5,x0:-320,z0:-320,low:0,range:65534/100},tile:{cells,cols:2,rows:2},overview:{step:8,cols:17,rows:17},
  buildings:[{id:'b1',model:'m',x:0,z:0,yaw:.5,w:9,d:4,pad:40}],areas:[],channels:[[-100,-100,-60,-60]],grounds:{garden:{x:80,z:80,r:13,pad:45},sanctuary:{x:-80,z:80,r:15,pad:30}},spawn:{x:0,z:0}} as unknown as EarthWorld;
 const v=(c:number)=>c*50;const over=new Uint16Array(17*17).map((_,i)=>v(i%17*8)),g=new Ground(world,over);
 for(const key of['0-0','1-0','0-1','1-1'])g.add(key,new Uint16Array(65*65).map((_,i)=>v(i%65+(key[0]==='1'?64:0))));
 return g;
}

describe('Living Earth ground',()=>{
 it('decodes 16-bit PNG with every filter',()=>{
  const w=4,h=5,px=Array.from({length:w*h},(_,i)=>(i*7919+300)%65535),row=(y:number)=>{const b=Buffer.alloc(w*2);for(let x=0;x<w;x++)b.writeUInt16BE(px[y*w+x],x*2);return b};
  const lines=[];for(let y=0;y<h;y++){const cur=row(y),up=y?row(y-1):Buffer.alloc(w*2),out=Buffer.alloc(w*2+1);out[0]=y;for(let i=0;i<w*2;i++){const a=i>1?cur[i-2]:0,b=up[i],c=i>1?up[i-2]:0,p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);const pred=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][y];out[i+1]=(cur[i]-pred)&255}lines.push(out)}
  const chunk=(t:string,d:Buffer)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4,'latin1');d.copy(b,8);return b},head=Buffer.alloc(13);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=16;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(Buffer.concat(lines))),chunk('IEND',Buffer.alloc(0))]);
  const g=decodeGrey16(png);expect([...g.data]).toEqual(px);
  const t=cutTile(g,0,0,3);expect(t.readUInt16LE((1*4+2)*2)).toBe(px[1*w+2]);expect(cutTile(g,1,1,3).readUInt16LE(15*2)).toBe(px[w*h-1]);
 });
 it('finds a level practice ground clear of every footprint',()=>{
  const s=levelSpot({height:(x:number,z:number)=>x>50?0:Math.abs(x)*.3+z*.1,footprints:[{x:80,z:0,r:12}],near:{x:0,z:0},min:45,max:120,clear:6,radius:13});
  expect(s.x).toBeGreaterThan(50);expect(Math.hypot(s.x-80,s.z)).toBeGreaterThanOrEqual(30.5);
 });
 it('meets the drawn triangles, joins tiles without a step and levels pads',()=>{
  const g=tiny();expect(g.natural(-300,10)).toBeCloseTo(2,3);
  expect(Math.abs(g.natural(-.001,200)-g.natural(.001,200))).toBeLessThan(.01);
  expect(g.height(0,0)).toBe(40);expect(g.height(200,-200)).toBeCloseTo(g.natural(200,-200),6);
  for(let a=0;a<6.28;a+=.4)for(let d=0;d<30;d+=.25){const h=g.height(d*Math.cos(a),d*Math.sin(a)),i=g.height((d+.25)*Math.cos(a),(d+.25)*Math.sin(a));expect(Math.abs(h-i)).toBeLessThan(1.6)}
  const p=g.pads[0];expect(padWeight(p,0,0)).toBe(1);expect(padWeight(p,60,0)).toBe(0);
  for(let x=-40;x<40;x+=5)for(let z=-40;z<40;z+=5)if(!g.fine(x+2.5,z+2.5))for(const[a,b]of[[0,0],[5,0],[0,5],[5,5],[2,3]])expect(padWeight(p,x+a,z+b)).toBe(0);
 });
 it('streams the nearest tiles first and never lets anyone onto missing ground',()=>{
  const g=tiny(),keys=wantedTiles(g.world,-10,-10,30);expect(keys[0]).toBe('0-0');expect(keys).toHaveLength(4);expect(wantedTiles(g.world,-200,-200,30)).toEqual(['0-0']);
  g.drop('1-1');expect(g.ready(100,100)).toBe(false);expect(g.ready(-100,-100)).toBe(true);expect(g.ready(-319,0)).toBe(false);
  const land:Land={height:(x,z)=>g.height(x,z),slope:(x,z)=>g.slope(x,z),ready:(x,z)=>g.ready(x,z),solids:()=>[]};
  const b=run(land,standing(-20,g.height(-20,150),150),go({x:1,sprint:true}),12);expect(b.x).toBeLessThan(0.01);expect(b.x).toBeGreaterThan(-1);
 });
 it('refuses a wrong or HTML world file',()=>{expect(()=>readWorld('<!doctype html>')).toThrow();expect(()=>readWorld({schema:'other'})).toThrow()});
 it('turns frames both ways',()=>{const o={x:3,z:-7,yaw:2.1},q=toWorld(toLocal({x:9,z:4},o),o);expect(q.x).toBeCloseTo(9,9);expect(q.z).toBeCloseTo(4,9)});
 it('plants the same land every time, off the pads',()=>{
  const g=tiny(),c=new Channels(g.world.channels),a=plantsIn(g,c,'0-0'),b=plantsIn(g,c,'0-0');expect(a.length).toBeGreaterThan(5);expect(a).toEqual(b);
  const few=plantsIn(g,c,'0-0',.4);expect(few.length).toBeLessThan(a.length);for(const p of few)expect(a).toContainEqual(p);
  for(const key of['0-0','1-0','0-1','1-1'])for(const p of plantsIn(g,c,key))for(const pad of g.pads)expect(padWeight(pad,p.x,p.z)).toBe(0);
  expect(c.near(-80,-80)).toBeCloseTo(0,6);expect(c.near(200,200)).toBe(40);
 });
 // The generated land is present wherever `npm run assets` has run (always in CI).
 const file=join(__dirname,'../../assets/export/worlds/living-earth/world.json');
 it.skipIf(!existsSync(file))('publishes no parcel, address, well or geographic coordinate',()=>{
  const raw=readFileSync(file,'utf8'),w=readWorld(JSON.parse(raw));
  expect(raw).not.toMatch(/apn|parcel|address|"lat|"lng|longitude|latitude|epsg|well(?!ness)/i);
  expect(w.buildings.slice(0,10).map(b=>b.id)).toEqual(['b029','b105','b115','b116','b117','b118','b119','b120','b121','b122']);
  expect(w.areas).toHaveLength(17);expect(w.areas.some(a=>a.id==='area-g')).toBe(false);expect(w.status).toMatch(/not surveyed, georeferenced, acquired or entitled/);
 });
});

describe('Living Earth movement',()=>{
 it('answers at once and settles at four distinct speeds',()=>{
  expect(speed(run(flat,standing(0,0,0),go({z:-1}),.15))).toBeGreaterThan(SPEED.jog*.95);
  for(const[m,v,g]of[[{crouch:true},SPEED.crouch,'crouch'],[{walk:true},SPEED.walk,'walk'],[{},SPEED.jog,'jog'],[{sprint:true},SPEED.sprint,'sprint']] as const){const b=run(flat,standing(0,0,0),go({z:-1,...m}),1);expect(speed(b)).toBeCloseTo(v,2);expect(b.gait).toBe(g)}
  const stop=run(flat,run(flat,standing(0,0,0),go({z:-1,sprint:true}),1),still,.3);expect(speed(stop)).toBe(0);expect(stop.gait).toBe('idle');
 });
 it('goes the same way at 5 and 120 frames a second',()=>{
  const a=run(hill(.3),standing(0,0,0),go({x:.6,z:-.8}),4,1/120),b=run(hill(.3),standing(0,0,0),go({x:.6,z:-.8}),4,1/5);expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeLessThan(.12);
  expect(Math.hypot(stepBody(flat,standing(0,0,0),go({z:-1,sprint:true}),30).z)).toBeLessThan(1);
 });
 it('slows uphill, eases downhill and will not climb a cliff',()=>{
  expect(gradeFactor(0)).toBe(1);expect(gradeFactor(.5)).toBeLessThan(.7);expect(gradeFactor(-.2)).toBeGreaterThan(1);
  const up=run(hill(.5),standing(0,0,0),go({z:-1}),2),down=run(hill(.2),standing(0,0,0),go({z:1}),2);
  expect(-up.z).toBeLessThan(6);expect(up.y).toBeCloseTo(-up.z*.5,3);expect(up.grounded).toBe(true);expect(down.z).toBeGreaterThan(8.7);expect(down.grounded).toBe(true);expect(down.y).toBeCloseTo(-down.z*.2,3);
  const wall:Land={...flat,height:(_x,z)=>z<-5?(-5-z)*(CLIMB+1):0,slope:(_x,z)=>({x:0,z:z<-5.4?-(CLIMB+1):0})};
  expect(run(wall,standing(0,0,0),go({z:-1,sprint:true}),4).z).toBeGreaterThan(-6.2);
  const slip=run(hill(1.4),standing(0,0,0),still,1.5);expect(slip.z).toBeGreaterThan(1);expect(slip.y).toBeLessThan(-1);
 });
 it('jumps about a metre, once per press, with a little forgiveness',()=>{
  let b=stepBody(flat,standing(0,0,0),go({jump:true}),1/60),top=0,hops=0;for(let i=0;i<120;i++){const was=b.grounded;b=stepBody(flat,b,still,1/60);top=Math.max(top,b.y);if(was&&!b.grounded)hops++}
  expect(top).toBeGreaterThan(.9);expect(top).toBeLessThan(1.2);expect(hops).toBe(0);expect(b.y).toBe(0);
  const ledge:Land={...flat,height:(_x,z)=>z<-2?-5:0};let e=standing(0,0,0);while(e.grounded)e=stepBody(ledge,e,go({z:-1}),1/60);
  e=stepBody(ledge,e,go({z:-1,jump:true}),1/60);expect(e.vy).toBeGreaterThan(4);
  let f=stepBody(flat,standing(0,0,0),go({jump:true}),1/60);while(f.vy>0||f.y>.35)f=stepBody(flat,f,still,1/60);f=stepBody(flat,f,go({jump:true}),1/60);let again=false;for(let i=0;i<12;i++){f=stepBody(flat,f,still,1/60);again||=f.vy>3}expect(again).toBe(true);
 });
 it('slides around trunks',()=>{
  const land:Land={...flat,solids:()=>[{x:.1,z:-3,r:.4}]};const b=run(land,standing(0,0,0),go({z:-1}),2.5);expect(b.z).toBeLessThan(-4);
  expect(Math.hypot(...Object.values(pushOut(.1,-3,[{x:.1,z:-3,r:.4}])).map((v,i)=>v-[.1,-3][i]))).toBeCloseTo(.75,6);
 });
});

const glb=(name:string)=>join(__dirname,'../../assets/export/worlds/village/'+name+'.glb');
const read=(name:string)=>{const b=readFileSync(glb(name));return readInteraction(JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))))!};
describe.skipIf(!existsSync(glb('village-03-shop-row')))('Living Earth buildings (generated L08 assets)',()=>{
 const at={id:'b115',model:'village-03-shop-row',x:30,z:-10,yaw:3.927,w:22,d:12,pad:0},h=()=>placeHouse(at,read('village-03-shop-row'));
 const drive=(house:ReturnType<typeof h>,w:Walker,target:{x:number;z:number},seconds:number)=>{let s=w;for(let t=0;t<seconds;t+=1/30){const p=toWorld(target,at),dx=p.x-s.body.x,dz=p.z-s.body.z,d=Math.hypot(dx,dz);if(d<.15)break;s=stepWalker(flat,[house],s,go({x:dx/d,z:dz/d}),1/30)}return s};
 it('walks in through the front door, not the wall, and out again',()=>{
  const house=h(),start=toWorld({x:0,z:12},at),out=outdoors(standing(start.x,0,start.z));
  let w=drive(house,out,{x:0,z:5},6);expect(w.inside?.house).toBe('b115');w=drive(house,w,{x:0,z:1.5},8);
  const r=roomOf(w,[house]);expect(r?.room?.name).toBe('Café and bakery');expect(w.body.y).toBeCloseTo(.3,2);
  w=drive(house,w,{x:0,z:7},8);w=drive(house,w,{x:0,z:14},8);expect(w.inside).toBeNull();expect(w.body.y).toBe(0);
  const side=toWorld({x:9,z:12},at);const blocked=drive(house,outdoors(standing(side.x,0,side.z)),{x:9,z:0},6);expect(toLocal(blocked.body,at).z).toBeGreaterThan(4.4);
 });
 it('climbs the stairs to the studios and back',()=>{
  const house=h(),st=house.ix.stairs[0],inside=outdoors(standing(...((p:{x:number;z:number})=>[p.x,0,p.z] as const)(toWorld({x:0,z:9},at))));
  let w=drive(house,inside,{x:0,z:1},10);
  const legs=planRoute(house.world,{level:0,p:w.inside!.walk.loco.position},{level:1,p:{x:0,z:0}})!;expect(legs).toHaveLength(2);expect(startGuide).toBeTypeOf('function');
  for(const leg of legs)for(const p of leg.points)w=drive(house,w,p,12);
  expect(w.inside?.walk.level).toBe(1);expect(w.body.y).toBeCloseTo(house.ix.levels[1].y,1);expect(roomOf(w,[house])?.room?.name).toBe('Upper studios');expect(st.risers).toBeGreaterThan(10);
 });
 it('never saves a player into a wall',()=>{const house=h(),p=placeWalker(flat,[house],30,-10);expect(p.inside).toBeNull();const q=toLocal(p.body,at);expect(q.z).toBeGreaterThan(house.core.z1)});
 it('keeps the camera out of walls, ceilings and the ground',()=>{
  const house=h(),eye={x:at.x,y:1.7,z:at.z},dir=back(0,-.2);
  const inside={house:'b115',lift:0,walk:drive(house,outdoors(standing(...((p:{x:number;z:number})=>[p.x,0,p.z] as const)(toWorld({x:0,z:9},at)))),{x:0,z:0},10).inside!.walk};
  const b=boom(eye,dir,8,()=>0,[house],inside);expect(b).toBeLessThan(6);
  // a thin post right behind the player is faded, not stopped at; a thick one still stops the boom
  const q=toLocal({x:eye.x+dir.x*.8,z:eye.z+dir.z*.8},at),box=(r:number)=>({min:[q.x-r,-50,q.z-r] as [number,number,number],max:[q.x+r,50,q.z+r] as [number,number,number],kind:'post'}),withPost=(r:number)=>({...house,ix:{...house.ix,obstacles:[...house.ix.obstacles,box(r)]}});
  expect(thin(box(.1))).toBe(true);expect(thin(box(1))).toBe(false);expect(boom(eye,dir,8,()=>0,[withPost(.1)],inside)).toBe(b);expect(boom(eye,dir,8,()=>0,[withPost(1)],inside)).toBeLessThan(.8);
  const o=toWorld({x:0,z:14},at);expect(boom({x:o.x,y:1.6,z:o.z},{x:(at.x-o.x)/14,y:.05,z:(at.z-o.z)/14},12,()=>0,[house],null)).toBeLessThan(9);
  expect(boom({x:500,y:1.6,z:0},back(0,-.3),5,()=>0,[house],null)).toBeCloseTo(5,6);expect(boom({x:500,y:1.6,z:0},back(0,.6),8,()=>0,[house],null)).toBeLessThan(2.6);
 });
});

describe('Living Earth camera',()=>{
 it('lengthens no further over a picture that came late',()=>expect(easeBoom(4.6,7.4,.25)-4.6).toBeLessThan(.6));
 it('shortens at once and lengthens gently',()=>{expect(easeBoom(4,1,.016)).toBe(1);const e=easeBoom(1,4,.016);expect(e).toBeGreaterThan(1);expect(e).toBeLessThan(1.3);expect(nextView('third')).toBe('far');expect(nextView('far')).toBe('first');expect(nextView('first')).toBe('drone');expect(nextView('drone')).toBe('third');expect(nextView('free')).toBe('third')});
 it('flies over the land and holds the photo camera near',()=>{
  const h=(x:number)=>x/10,pts=[{x:0,z:0},{x:900,z:0},{x:900,z:900}];for(let t=0;t<120;t+=1){const f=flyover(pts,t,h,70);expect(f.eye.y-h(f.eye.x)).toBeGreaterThan(55)}
  const f=holdFree({x:900,y:-50,z:0},{x:0,y:0,z:0},()=>2);expect(f.x).toBe(60);expect(f.y).toBeCloseTo(2.4)});
});

describe('Living Earth garden',()=>{
 const plant=(g:Garden,i:number,s:'clover'|'tomato'|'sage'='clover')=>work(g,i,'plant',s).garden;
 it('uses what it costs and refuses what is not there',()=>{
  let g=freshGarden();const r=work(g,0,'plant','clover');expect(r.ok).toBe(true);expect(r.garden.stores.seeds.clover).toBe(2);expect(work(r.garden,0,'plant','beans').ok).toBe(false);
  expect(work(g,99,'water').ok).toBe(false);g={...g,stores:{...g.stores,water:0}};expect(work(g,0,'water').text).toMatch(/empty/);expect(refill(g).garden.stores.water).toBe(12);expect(gather({...g,stores:{...g.stores,compost:0}}).garden.stores.compost).toBe(4);expect(work(g,0,'harvest').ok).toBe(false);expect(share(g).ok).toBe(false);
 });
 it('makes care matter: tended soil outgrows neglect',()=>{
  let a=plant(freshGarden(),0,'tomato'),b=plant(freshGarden(),0,'tomato');a=work(work(work(a,0,'compost').garden,0,'mulch').garden,0,'water').garden;
  for(let i=0;i<4;i++){a=work(nextDay(a),0,'water').garden;b=nextDay(b)}expect(a.beds[0].growth).toBeGreaterThan(b.beds[0].growth+.2);expect(a.beds[0].health).toBeGreaterThan(b.beds[0].health);
 });
 it('keeps mulched soil wetter and improves it',()=>{let g=work(freshGarden(),0,'mulch').garden;const dry=freshGarden();g=nextDay(g);const d=nextDay(dry);expect(g.beds[0].water).toBeGreaterThan(d.beds[0].water);expect(g.beds[0].life).toBeGreaterThan(d.beds[0].life)});
 it('ripens, gives food and seed, and every crop can be finished',()=>{
  for(const s of SPECIES){let g=work(freshGarden(),0,'plant',s.id).garden,days=0;while(!ripe(g.beds[0])&&days++<30){if(g.beds[0].water<(s.thirst<.06?.15:.45))g=work(refill(g).garden,0,'water').garden;g=nextDay(g)}expect(days).toBeLessThan(14);const h=work(g,0,'harvest');expect(h.ok).toBe(true);expect(h.garden.stores.harvest).toBeGreaterThan(0);expect(h.garden.beds[0].crop).toBeNull()}
 });
 it('moves with play time only, one day at a time',()=>{const g=freshGarden();expect(tick(g,DAY_SECONDS*50).day).toBe(1);let n=g;for(let i=0;i<DAY_SECONDS+1;i++)n=tick(n,1);expect(n.day).toBe(2);expect(tick(g,NaN)).toEqual(g)});
 it('suggests a sensible tool',()=>{const g=freshGarden();expect(suggestTool(g,1)).toBe('compost');expect(suggestTool(g,0)).toBe('plant');expect(suggestTool({...g,beds:g.beds.map(b=>({...b,crop:'beans' as const,growth:1}))},0)).toBe('harvest')});
});

describe('Living Earth sanctuary',()=>{
 it('allows only approved pieces, inside, without overlap, with the way in clear',()=>{
  let p=freshPlot();expect(canPlace(p,{piece:'table',x:13,z:0,turn:0}).ok).toBe(false);p=place(p,{piece:'table',x:2,z:2,turn:0});expect(p.items).toHaveLength(1);expect(canPlace(p,{piece:'lantern',x:3,z:3,turn:0}).ok).toBe(false);expect(canPlace(p,{piece:'bench',x:6,z:13,turn:0}).why).toMatch(/entrance/);expect(canPlace(p,{piece:'path',x:6,z:13,turn:0}).ok).toBe(true);expect(canPlace(p,{piece:'path',x:1.5,z:1,turn:0}).ok).toBe(false);
  p=place(p,{piece:'bench',x:5,z:5,turn:1});expect(itemAt(p,5,6)).toBe(1);expect(remove(p,0).items[0].piece).toBe('bench');expect(cellOf(centre(p.items[0]).x-.5,centre(p.items[0]).z-.5)).toEqual({x:2,z:2});
  for(let i=0;i<10;i++)p=place(p,{piece:'water',x:i,z:8,turn:0});expect(p.items.filter(i=>i.piece==='water')).toHaveLength(2);
 });
 it('cleans the name',()=>{expect(cleanName(' <b>Oak\u0007  hush</b> ')).toBe('bOak hush/b');expect(cleanName('  ')).toBe('My sanctuary')});
});

/** Every action the missions can ask for, as the game reports them. */
const all:Doing[]=[
 ...(['survey','compost','mulch','water','plant','observe'] as const).map(stage=>({kind:'seed-tomorrow',stage,bed:0}) as Doing),
 ...['village-01-farm-stand','village-02-visitor-centre','village-03-shop-row'].map(model=>({kind:'enter',place:'b',model}) as Doing),{kind:'upstairs',place:'b115'},
 ...['Village shop','Café and bakery','Makers gallery','Upper studios'].map(room=>({kind:'room',place:'b115',room}) as Doing),
 ...(['compost','mulch','water','harvest'] as const).flatMap(act=>[0,1,2].map(bed=>({kind:'garden',act,bed,species:null}) as Doing)),...(['clover','beans','sage'] as const).map((species,bed)=>({kind:'garden',act:'plant',bed,species}) as Doing),
 {kind:'rest'},...['channel','gentle','steep'].map(topic=>({kind:'note',topic}) as Doing),...['o','r','q','a','h'].map(l=>({kind:'area',id:'area-'+l}) as Doing),{kind:'answer',id:'slope'},
 ...['table','bench','path','lantern','tree'].map(piece=>({kind:'place',piece}) as Doing),{kind:'style',what:'ground'},{kind:'style',what:'name'},...['a','b','c'].map(spot=>({kind:'photo',spot}) as Doing),{kind:'share'},{kind:'share'},{kind:'greet'},
 {kind:'enter',place:'b001',model:'residence-01',folder:'residences'},...['Hall','Kitchen','Great room','Bedroom'].map(room=>({kind:'room',place:'b001',room,folder:'residences'}) as Doing),{kind:'enter',place:'s-l63-sg-01',model:'octave',folder:'sacred'},...['Hearth','North room','Bath'].map(room=>({kind:'room',place:'s-l63-sg-01',room,folder:'sacred'}) as Doing),
 ...WORKS.flatMap(w=>[1,2,3].map(stage=>({kind:'work',id:w.id,stage}) as Doing)),{kind:'choice',about:'water'},{kind:'choice',about:'light'},...['a','b','c'].map(species=>({kind:'seen',species}) as Doing),{kind:'hour',part:'dusk'},{kind:'hour',part:'night'},{kind:'film'},{kind:'raise'},{kind:'balance'}];
describe('Living Earth missions',()=>{
 it('has 26 missions in four chapters across the five themes, with no money or reward words',()=>{
  expect(MISSIONS).toHaveLength(26);expect(new Set(MISSIONS.map(m=>m.chapter)).size).toBe(4);for(const m of MISSIONS){expect(m.steps.length).toBeGreaterThan(0);expect(m.why&&m.learned).toBeTruthy()}expect(new Set(MISSIONS.map(m=>m.theme)).size).toBe(5);expect(new Set(MISSIONS.map(m=>m.id)).size).toBe(26);
  expect(JSON.stringify(MISSIONS)).not.toMatch(/token|wallet|reward|\bxp\b|\bcoins?\b|\bearn|\$/i);expect(QUESTION.options.filter(o=>o.right)).toHaveLength(1);
 });
 it('can all be finished by playing, and only by playing',()=>{
  let p:Progress={};const finished:string[]=[];for(const d of all){const r=record(p,d);p=r.progress;finished.push(...r.finished.map(m=>m.id))}
  expect(doneCount(p)).toBe(26);expect(finished.sort()).toEqual(MISSIONS.map(m=>m.id).sort());expect(current(p,null)).toBeNull();
 });
 it('needs three different beds, not one bed three times',()=>{
  const m=MISSIONS.find(q=>q.id==='living-soil')!;let p:Progress={};for(let i=0;i<9;i++)p=record(p,{kind:'garden',act:'compost',bed:1,species:null}).progress;expect(nextStep(p,m)?.id).toBe('compost');expect(missionDone(p,m)).toBe(false);
  let q:Progress={};q=record(q,{kind:'share'}).progress;q=record(q,{kind:'share'}).progress;expect(q['shared-table'].share).toHaveLength(2);
 });
 it('follows the chosen mission until it is done',()=>{expect(current({},'three-views')?.id).toBe('three-views');expect(current({},'nope')?.id).toBe('three-doors')});
});

describe('Living Earth guide',()=>{
 const base={learned:FIRST_STEPS.map(s=>s.id),inside:null,near:null,progress:{},followed:null,steep:false,dryBeds:0,ripeBeds:0,pieces:0,view:'third',touch:false} as const;
 it('replays an interrupted first lesson after the prologue and Genesis selection',()=>{
  const text=FIRST_STEPS[0].text,deliver=guideDelivery(text);
  expect(deliver(false,null,0)).toBe('wait');
  expect(deliver(true,null,900)).toBe('say');
  expect(deliver(true,text,1800)).toBe('wait');
  expect(deliver(false,null,2100)).toBe('wait');
  expect(deliver(true,'New quest: Three open doors.',8000)).toBe('wait');
  expect(deliver(true,null,14000)).toBe('say');
  expect(deliver(true,text,15000)).toBe('wait');
  expect(deliver(true,text,18000)).toBe('heard');
 });
 it('says it is AI-written, not a live AI',()=>{expect(GUIDE_LABEL).toMatch(/AI-written/);expect(GUIDE_NOTE).toMatch(/not a live AI/);expect(GUIDE_NOTE).toMatch(/nothing you do is sent/)});
 it('fits the moment',()=>{
  expect(guideLine({...base,learned:[]}).topic).toBe('start');expect(guideLine({...base,inside:'the Farm stand'}).text).toMatch(/Farm stand/);expect(guideLine({...base,near:'garden',dryBeds:2}).text).toMatch(/dry/);expect(guideLine({...base,near:'garden',dryBeds:2,ripeBeds:1}).text).toMatch(/ready/);
  expect(guideLine({...base,near:'sanctuary'}).topic).toBe('create');expect(guideLine(base).text).toMatch(/Three open doors/);for(const t of['start','explore','learn','create'] as const)expect(ideas(t,{}).length).toBeGreaterThan(1);
 });
});

describe('Living Earth save',()=>{
 const store=()=>{const m=new Map<string,string>();return{m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}}};
 const played=()=>{let p:Progress={};for(const d of all)p=record(p,d).progress;return{...freshEarth(),where:{x:12,z:-40,yaw:1},progress:p,plot:place(freshPlot(),{piece:'table',x:2,z:2,turn:0}),areas:['area-a'],garden:nextDay(work(freshGarden(),0,'plant','sage').garden)}};
 it('round-trips a full game per account',()=>{const s=store(),e=played();expect(writeEarth(s,'guest',e,new Date('2026-12-22T09:00:00Z'))).toBe(true);expect(readEarth(s,'guest').earth).toEqual({...e,at:'2026-12-22T09:00:00.000Z'});expect(readEarth(s,'other').earth).toBeNull()});
 it('repairs edited saves to what play allows',()=>{
  const e=JSON.parse(encodeEarth(played()));e.garden.stores.harvest=1e9;e.garden.beds[0].water=-4;e.plot.items.push({piece:'castle',x:0,z:0,turn:0},{piece:'table',x:2,z:2,turn:0});e.progress.hack={a:['b']};e.progress['three-doors'].stand=['a','b','c'];e.areas=['area-a','area-a','<x>'];e.where={x:'1',z:0,yaw:0};e.xp=500;
  const d=decodeEarth(JSON.stringify(e))!;expect(d.garden.stores.harvest).toBe(99);expect(d.garden.beds[0].water).toBe(0);expect(d.plot.items).toHaveLength(1);expect('hack' in d.progress).toBe(false);expect(d.progress['three-doors'].stand).toHaveLength(1);expect(d.areas).toEqual(['area-a']);expect(d.where).toBeNull();expect('xp' in d).toBe(false);
 });
 it('rejects junk, recovers the previous copy and leaves a newer save alone',()=>{
  for(const raw of[null,'','{','[]','{"version":2}','x'.repeat(30000)])expect(decodeEarth(raw)).toBeNull();expect(decodeEarth('{"version":1,"__proto__":{"a":1}}')).toBeTruthy();
  const s=store();writeEarth(s,'guest',played());writeEarth(s,'guest',{...played(),photos:2});s.m.set(saveKey('guest'),'{broken');const r=readEarth(s,'guest');expect(r.recovered).toBe(true);expect(r.earth?.areas).toEqual(['area-a']);
  s.m.set(saveKey('guest'),'{"version":2}');expect(readEarth(s,'guest')).toEqual({earth:null,recovered:false,newer:true,damaged:false});
  const lone=store();lone.m.set(saveKey('guest'),'{broken');expect(readEarth(lone,'guest')).toEqual({earth:null,recovered:false,newer:false,damaged:true});
  expect(writeEarth({getItem:()=>null,setItem:()=>{throw Error('full')}},'guest',freshEarth())).toBe(false);
 });
 it('exports and imports, and notices damage',async()=>{const e=played(),t=await exportEarth(e);expect(await importEarth(t)).toEqual(e);const v=JSON.parse(t);expect(v.sha256).toBe(createHash('sha256').update(v.data).digest('hex'));await expect(importEarth(JSON.stringify({...v,data:v.data.replace('sage','bean')}))).rejects.toThrow(/damaged/);await expect(importEarth('hello')).rejects.toThrow(/not a/)});
});

describe('Living Earth co-op contract',()=>{
 const pose={x:1,y:2,z:3,yaw:0,speed:1},msg=(o:object)=>({v:COOP,id:'aaaaaaaa',seq:1,...o});
 function wire(){const ears=new Set<(r:unknown)=>void>();return():Transport=>{let own:((r:unknown)=>void)|null=null;return{post:m=>{for(const e of[...ears])if(e!==own)e(JSON.parse(JSON.stringify(m)))},listen:fn=>{own=fn;ears.add(fn);return()=>ears.delete(fn)},close:()=>{}}}}
 it('accepts exact messages only',()=>{
  expect(parse(msg({kind:'pose',pose}))).toBeTruthy();expect(parse(msg({kind:'pose',pose,email:'x'}))).toBeNull();expect(parse(msg({kind:'pose',pose:{...pose,x:1e9}}))).toBeNull();expect(parse(msg({kind:'pose',pose:{...pose,x:NaN}}))).toBeNull();expect(parse(msg({kind:'wave',seq:0}))).toBeNull();expect(parse(msg({kind:'beds',beds:[]}))).toBeNull();expect(parse(msg({kind:'beds',beds:freshBeds()}))).toBeTruthy();expect(parse(msg({kind:'chat',text:'hi'}))).toBeNull();expect(parse(null)).toBeNull();
 });
 it('merges shared beds the same way in any order',()=>{
  const a=tend(freshBeds(),0,'aaaaaaaa','clover'),b=tend(tend(freshBeds(),0,'bbbbbbbb','sage'),1,'bbbbbbbb','beans');expect(merge(a,b)).toEqual(merge(b,a));expect(merge(merge(a,b),b)).toEqual(merge(a,b));expect(merge(a,b)[1].crop).toBe('beans');expect(freshBeds()).toHaveLength(BEDS);
 });
 it('two players meet, tend one garden, wave and part',()=>{
  let now=1000;const net=wire(),A=new Session('aaaaaaaa',net(),()=>{},()=>now),B=new Session('bbbbbbbb',net(),()=>{},()=>now);
  A.tend(2,'squash');A.move(pose);B.move({...pose,x:5});expect(A.peers.size).toBe(1);expect(B.beds[2].crop).toBe('squash');B.tend(2,'clover');expect(A.beds[2]).toMatchObject({crop:'squash',care:1});
  B.wave();expect(A.peers.get('bbbbbbbb')!.waved).toBe(1000);now+=7000;A.prune();expect(A.peers.size).toBe(0);A.move(pose);B.move(pose);B.close();expect(A.peers.size).toBe(0);
 });
 it('drops replays, floods and a crowd',()=>{
  let now=0;const S=new Session('aaaaaaaa',{post:()=>{},listen:()=>()=>{},close:()=>{}},()=>{},()=>now);const from=(id:string,seq:number,x=1)=>S.receive({v:COOP,kind:'pose',id,seq,pose:{...pose,x}});
  from('bbbbbbbb',5,5);from('bbbbbbbb',4,4);from('bbbbbbbb',5,9);expect(S.peers.get('bbbbbbbb')!.pose.x).toBe(5);for(let i=6;i<200;i++)from('bbbbbbbb',i,i);expect(S.peers.get('bbbbbbbb')!.pose.x).toBeLessThan(60);now+=1;for(let i=0;i<30;i++)from('peer-000'+String(i).padStart(3,'0'),1);expect(S.peers.size).toBe(7);
 });
});

describe('Living Earth controls',()=>{
 it('gives every action its own key and keeps the game screen’s keys free',()=>{const k=defaultKeys();expect(new Set(Object.values(k)).size).toBe(ACTIONS.length);for(const v of Object.values(k))expect(allowedKey(v)).toBe(true);for(const bad of['Digit1','Escape','Tab','ArrowUp'])expect(allowedKey(bad)).toBe(false);expect(actionFor(k,'ArrowUp')).toBe('forward');expect(actionFor(k,'KeyP')).toBeNull();for(const[b]of PAD)expect([1,4,5]).not.toContain(b)});
 it('swaps instead of losing a key, and survives a bad save',()=>{const k=rebind(defaultKeys(),'jump','KeyE')!;expect(k.jump).toBe('KeyE');expect(k.use).toBe('Space');expect(rebind(k,'jump','Escape')).toBeNull();expect(keysFrom(k)).toEqual(k);expect(new Set(Object.values(keysFrom({jump:'KeyE',view:'Digit2'}))).size).toBe(ACTIONS.length)});
 it('reads a standard pad once per press',()=>{const buttons=Array.from({length:17},()=>({pressed:false}));buttons[0]={pressed:true};const pad={axes:[0,-1,.05,0],buttons},a=readPad(pad,0);expect(a.pressed).toEqual(['jump']);expect(a.move.z).toBeCloseTo(-1);expect(a.look).toEqual({x:0,z:0});expect(readPad(pad,a.held).pressed).toEqual([])});
});

describe('what is in reach',()=>{
 it('offers a bed to a player beside it, whichever way they face, and nothing from the path',async()=>{
  const {findTarget}=await import('../src/worlds/living-earth/interact'),{freshGarden}=await import('../src/worlds/living-earth/garden'),{freshEarth}=await import('../src/worlds/living-earth/save');
  const g={x:26,z:-46,r:13,pad:0},world={areas:[],grounds:{garden:g,sanctuary:{x:0,z:-85,r:15,pad:0}}} as never;
  const look=(z:number,yaw:number)=>findTarget({world,at:{x:g.x+2,z:g.z+z},yaw,garden:freshGarden(),plot:freshEarth().plot,tool:'water',seed:'clover',piece:'path',turn:0,free:false,indoors:false,shared:false});
  for(const yaw of[0,1.5,Math.PI,-1.5])expect(look(4.25,yaw)).toMatchObject({kind:'bed',bed:6});
  expect(look(11.5,0)).toBeNull();
 });
});

describe('kit feel', () => {
 it('steps faster as the body speeds up, and not at all standing', () => {
  expect(stepRate(0)).toBe(0);
  expect(stepRate(2.2)).toBeCloseTo(1.8, 1);
  expect(stepRate(4.4)).toBeGreaterThan(stepRate(2.2));
  expect(stepRate(7.4)).toBeLessThanOrEqual(3.2);
  expect(stepRate(7.4)).toBeGreaterThan(2.9);
 });
 it('shakes only on hard landings, and the shake is smooth and bounded', () => {
  expect(landTrauma(5)).toBe(0);
  expect(landTrauma(7)).toBeLessThan(.1);
  expect(landTrauma(14)).toBeGreaterThan(.5);
  expect(landTrauma(40)).toBe(1);
  let max = 0;
  for (let t = 0; t < 2; t += .01) { const s = shake(1, t); max = Math.max(max, Math.abs(s.x), Math.abs(s.y)); expect(Math.abs(s.roll)).toBeLessThanOrEqual(.046) }
  expect(max).toBeLessThanOrEqual(.33);
  const z = shake(0, .5); expect(Math.abs(z.x) + Math.abs(z.y) + Math.abs(z.roll)).toBe(0);
  expect(Math.abs(shake(1, .5).x - shake(1, .51).x)).toBeLessThan(.06); // no per-frame jitter
 });
 it('takes a lone Ctrl tap as crouch and leaves Ctrl shortcuts to the browser', () => {
  const c = ctrlTap();
  expect(c.key('ControlLeft', true)).toBe(false);
  expect(c.key('ControlLeft', false)).toBe(true);
  c.key('ControlLeft', true); c.key('KeyC', true); c.key('KeyC', false);
  expect(c.key('ControlLeft', false)).toBe(false); // Ctrl+C
  c.key('ControlRight', true); c.key('ControlRight', true); // key repeat
  expect(c.key('ControlRight', false)).toBe(true);
  c.key('ControlLeft', true); c.spoil();
  expect(c.key('ControlLeft', false)).toBe(false); // Ctrl+click
  expect(c.key('KeyW', false)).toBe(false);
 });
});
