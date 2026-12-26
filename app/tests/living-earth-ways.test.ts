import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {easiest,lay,spaced} from '../scripts/assets/living-earth-ways.mjs';
import {readWorld} from '../src/worlds/living-earth/terrain';
import {DECK,LEFT,lampsOf,paintWays,railSolids,Ways,waysFit,type WaysData} from '../src/worlds/living-earth/ways';
import {bridgeKit,Kit,wallKit,wallRuns} from '../src/worlds/living-earth/ways-models';
import {BEDS,bedEdges,gardenPaths,gardenPlants,inGarden} from '../src/worlds/living-earth/nature/botanical';
import {PLANTS} from '../src/worlds/living-earth/nature/species';

/** A straight path along x: ground at 0 to x=30, a deck from 30 to 42, ground after; a wall on the left from 60 to 90. */
const path=()=>{const points:number[]=[];for(let i=0;i<=40;i++)points.push(i*3,0,1,(i>10&&i<14?DECK:0)|(i>=20&&i<=30?LEFT:0));return points};
const data=(more:Partial<WaysData>={}):WaysData=>({credit:'c',note:'n',recorded:[{kind:'track',half:1.5,line:[0,100,120,100]}],paths:[{id:'p',name:'P',half:1.3,points:path()}],bridges:[{path:0,from:10,to:14}],...more});

describe('ground under footpaths',()=>{
 const w=new Ways(data());
 it('is level across a path and is the recorded ground beyond its verge',()=>{expect(w.land(15,0,0)).toBeCloseTo(1,5);expect(w.land(15,1.2,0)).toBeCloseTo(1,5);expect(w.land(15,4.5,0)).toBe(0);const mid=w.land(15,2.6,0);expect(mid).toBeGreaterThan(0);expect(mid).toBeLessThan(1)});
 it('has no step anywhere along the walk',()=>{for(let x=1;x<28;x+=.1)expect(Math.abs(w.land(x+.1,.4,.6)-w.land(x,.4,.6))).toBeLessThan(.02)});
 it('leaves the drainage line under a deck alone, and carries the walker over it',()=>{expect(w.land(36,0,-2)).toBe(-2);expect(w.deck(36,0)).toBeGreaterThan(1);expect(w.deck(36,3)).toBeNull();expect(w.deck(20,0)).toBeNull();expect(w.deck(30.01,0)!).toBeCloseTo(1,1)});
 it('cuts sharper behind a wall than on an open side',()=>{const wall=w.land(75,-2.3,2),open=w.land(75,2.3,2);expect(wall).toBeGreaterThan(open+.2)});
 it('never touches the land under a recorded road, but keeps plants off it',()=>{expect(w.land(50,100,5)).toBe(5);expect(w.edge(50,100)).toBeCloseTo(-1.5,5);expect(w.edge(50,110)).toBe(3)});
 it('lists every square it reshapes',()=>{const all=new Set([...w.squares(0,-20,5)].map(q=>q.join()));for(let x=2.5;x<118;x+=5)for(let z=-17.5;z<20;z+=5)if(w.shapes(x,z))expect(all.has(Math.floor(x/5)+','+Math.floor((z+20)/5))).toBe(true)});
});
describe('things beside them',()=>{
 const w=new Ways(data());
 it('puts lanterns beside the path, never on it or on a deck',()=>{const l=lampsOf(w);expect(l.length).toBeGreaterThan(2);for(const q of l){expect(w.edge(q.x,q.z)).toBeGreaterThan(.29);expect(w.deck(q.x,q.z)).toBeNull()}});
 it('never stands a lantern in a wall',()=>{const walled=(flag:number)=>new Ways(data({paths:[{id:'p',name:'P',half:1.3,points:path().map((v,i)=>i%4===3?flag:v)}]}));expect(lampsOf(walled(3))).toHaveLength(0);const l=lampsOf(walled(LEFT));expect(l.length).toBeGreaterThan(1);const other=lampsOf(walled(2));expect(l.every(q=>Math.sign(q.z)===Math.sign(l[0].z))).toBe(true);expect(other.every(q=>Math.sign(q.z)===-Math.sign(l[0].z))).toBe(true)});
 it('closes the sides of a bridge and leaves its ends open',()=>{const r=railSolids(w);expect(r.every(s=>Math.abs(s.z)>1.3)).toBe(true);const side=r.filter(s=>s.z>0).map(s=>s.x).sort((a,b)=>a-b);for(let i=1;i<side.length;i++)expect(side[i]-side[i-1]).toBeLessThan(.5);
  const shut=railSolids(new Ways(data({bridges:[{path:0,from:10,to:14,closed:true}]})));expect(shut.some(s=>Math.abs(s.z)<.3&&s.x>41)).toBe(true)});
 it('paints distance: inside dark, outside light, each kind in its own channel',()=>{const p=paintWays(w,[[0,50,120,50]],0,-10,120,120,1),at=(x:number,z:number,c:number)=>p[((z+10)*120+x)*4+c];expect(at(15,0,0)).toBeLessThan(128);expect(at(15,6,0)).toBeGreaterThan(190);expect(at(50,100,2)).toBeLessThan(128);expect(at(50,100,1)).toBe(255);expect(at(50,50,3)).toBeLessThan(128);expect(at(50,60,3)).toBe(255)});
 it('builds walls and bridges with sound numbers',()=>{const ground={ways:w,natural:(_x:number,z:number)=>-z*.4,land:(_x:number,z:number)=>-z*.4} as never,p=w.paths[0];expect(wallRuns(p,LEFT)).toEqual([[20,30]]);
  for(const g of[wallKit(ground,p,LEFT,20,30).group(),bridgeKit(ground,w.bridges[0]).group()]){let n=0;g.traverse(o=>{const a=(o as unknown as{geometry?:{getAttribute:(k:string)=>{array:Float32Array;count:number}}}).geometry?.getAttribute('position');if(a){n+=a.count/3;expect(a.array.every(Number.isFinite)).toBe(true)}});expect(n).toBeGreaterThan(100);expect(n).toBeLessThan(9000)}});
 it('faces every block outward',()=>{const ground={ways:w,natural:()=>2.5,land:()=>2.5} as never,volume=(g:{children:unknown[]})=>{let v=0;for(const c of g.children){const p=(c as{geometry:{getAttribute:(k:string)=>{array:Float32Array}}}).geometry.getAttribute('position').array;for(let i=0;i<p.length;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=p.subarray(i,i+9);v+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6}}return v};
  for(const side of[1,2] as const){const q={...w.paths[0],points:w.paths[0].points.map((v,i)=>i%4===3?side:v)};expect(volume(wallKit(ground,q,side,20,24).group())).toBeGreaterThan(0)}
  for(const k of['post','beam'] as const){const kit=new Kit();if(k==='post')kit.post('timber',3,0,1,2,.6,.8,.2);else kit.beam('timber',[0,1,0],[2,1.4,1],.2,.3);expect(volume(kit.group())).toBeGreaterThan(0)}
  const only=(name:string,g:{children:unknown[]})=>({children:g.children.filter(c=>(c as{material:{name:string}}).material.name===name)});const b=bridgeKit(ground,w.bridges[0]).group();for(const n of['cedar','timber','fieldstone'])expect(volume(only(n,b)),n).toBeGreaterThan(0)});
});
describe('finding and laying a walk',()=>{
 const flat={blocked:()=>false,wet:()=>false,box:{x0:-60,x1:60,z0:-60,z1:60},cell:4,from:{x:-40,z:0}};
 it('goes round what stands in the way',()=>{const r=easiest({...flat,height:()=>0,blocked:(x:number,z:number)=>Math.abs(x)<6&&z<20,goal:(x:number)=>x>=40})!;expect(r).not.toBeNull();expect(r.every(([x,z]:number[])=>!(Math.abs(x)<6&&z<20))).toBe(true)});
 it('climbs a steep hill at an angle',()=>{const r=easiest({...flat,box:{x0:-200,x1:200,z0:-200,z1:200},height:(x:number)=>x*.3,goal:(x:number)=>x>=40})!;let l=0;for(let i=1;i<r.length;i++)l+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);expect(24/l).toBeLessThan(.16)});
 it('says so when there is none',()=>expect(easiest({...flat,height:()=>0,blocked:(x:number)=>Math.abs(x)<6,goal:(x:number)=>x>=40})).toBeNull());
 it('bridges a real dip with a clear metre under the deck, and only paints a slight one',()=>{const line=spaced([[0,0],[90,0]],3),go=(deep:number)=>lay({line,half:1.3,height:(x:number)=>-deep*Math.exp(-(((x-45)/4)**2)),channels:[[45,-20,45,20]],quiet:()=>false});const a=go(2);expect(a.bridges).toHaveLength(1);const mid=a.points[15];expect(mid[3]&DECK).toBe(DECK);expect(mid[2]).toBeGreaterThan(-2+1.1);expect(go(.1).bridges).toHaveLength(0)});
});
describe('the botanical garden',()=>{
 const g={x:10,z:-20,r:21,pad:3,yaw:1};
 it('grows only kinds the land knows, on beds and never on a walk',()=>{const plants=gardenPlants(g),w=new Ways(undefined,gardenPaths(g));expect(plants.length).toBeGreaterThan(180);expect(plants.length).toBeLessThan(700);for(const p of plants){expect(PLANTS).toContain(p.kind);expect(inGarden({ways:{botanical:g}},p.x,p.z)).toBe(true);if(p.bed!=='heart')expect(w.edge(p.x,p.z)).toBeGreaterThan(.05)}});
 it('is the same every time and plants every bed',()=>{expect(gardenPlants(g)).toEqual(gardenPlants(g));const seen=new Set(gardenPlants(g).map(p=>p.bed));for(const b of BEDS)expect(seen.has(b.id)).toBe(true);expect(bedEdges(g).length).toBeGreaterThan(200)});
});
describe('the built land file',()=>{
 let raw='';try{raw=readFileSync(join(__dirname,'../../assets/export/worlds/living-earth/world.json'),'utf8')}catch{/* not built here */}
 it.skipIf(!raw)('joins the village, the lake and the sanctuary, keeps its distance and stays walkable',()=>{const w=readWorld(JSON.parse(raw)),v=w.ways!;expect(waysFit(v)).toBe(true);for(const id of['garden-walk','sanctuary-walk','lake-trail','lake-lookout'])expect(v.paths.some(p=>p.id===id)).toBe(true);
  // The ceremonial proposal (territory G) is not in the file, so its point is written here: nothing may come within 200 m.
  for(const p of v.paths)for(let i=0;i<p.points.length;i+=4){expect(Math.hypot(p.points[i]+710,p.points[i+1]-840)).toBeGreaterThan(199);if(i&&Math.hypot(p.points[i]-p.points[i-4],p.points[i+1]-p.points[i-3])>1.5)expect(Math.abs(p.points[i+2]-p.points[i-2])/Math.hypot(p.points[i]-p.points[i-4],p.points[i+1]-p.points[i-3])).toBeLessThan(.2)}
  expect(v.credit).toContain('OpenStreetMap');expect(v.note).toContain('concept');expect(v.recorded.length).toBeGreaterThan(100)});
 it('refuses broken ways',()=>{expect(waysFit(data())).toBe(true);expect(waysFit(data({paths:[{id:'p',name:'P',half:1,points:[1,2,3]}]}))).toBe(false);expect(waysFit(data({bridges:[{path:4,from:0,to:2}]}))).toBe(false)});
});
