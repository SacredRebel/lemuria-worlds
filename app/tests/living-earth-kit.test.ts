import {describe,expect,it} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS,writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {TABLE} from '../src/movement/index.mjs';
import {feetOn,stepKit,type Bed,type KitMove,type KitWalker} from '../src/worlds/living-earth/kit-walk';
import {still,type Land} from '../src/worlds/living-earth/movement';
import {toLocal,toWorld,type Placed} from '../src/worlds/living-earth/terrain';
import {placeHouse,placeWalker,roomOf} from '../src/worlds/living-earth/world-walk';
import {inRect,planRoute,readInteraction,type ResidenceInteraction} from '../src/worlds/residences/residence-walk';

const make=(height:(x:number,z:number)=>number,solids:{x:number;z:number;r:number}[]=[],water=(_x:number,_z:number)=>-Infinity)=>{
 const land:Land={height,slope:(x,z)=>({x:(height(x+.5,z)-height(x-.5,z)),z:(height(x,z+.5)-height(x,z-.5))}),ready:(x,z)=>Math.abs(x)<100&&Math.abs(z)<100,solids:()=>solids},bed:Bed={height,water};
 return{land,bed,start:(x=0,z=0):KitWalker=>placeWalker(land,[],x,z,0)}};
const go=(l:ReturnType<typeof make>,w:KitWalker,m:Partial<KitMove>,seconds:number,fps=60,each?:(w:KitWalker)=>void)=>{let jump=Boolean(m.jump);for(let i=0;i<seconds*fps;i++){w=stepKit(l.land,l.bed,[],w,{...still,...m,jump},1/fps);jump=false;each?.(w)}return w};
const speed=(w:KitWalker)=>Math.hypot(w.body.vx,w.body.vz);

describe('Living Earth on the kit',()=>{
 it('walks, runs and sprints at the speeds of every other world',()=>{const l=make(()=>0);
  for(const[m,v]of[[{},TABLE.walk],[{run:true},TABLE.run],[{sprint:true},TABLE.sprint]] as const)expect(speed(go(l,l.start(),{z:1,...m},3))).toBeCloseTo(v,1)});
 it('covers the same way on a slow computer',()=>{const l=make(()=>0),a=go(l,l.start(),{z:1,run:true},4,60).body.z,b=go(l,l.start(),{z:1,run:true},4,8).body.z;expect(Math.abs(a-b)).toBeLessThan(.4)});
 it('keeps its feet on a hill and does not walk up a cliff',()=>{
  const hill=make((_,z)=>z>0?z*.3:0);let off=0;go(hill,hill.start(),{z:1},4,60,w=>{off=Math.max(off,Math.abs(w.body.y-hill.bed.height(w.body.x,w.body.z)))});expect(off).toBeLessThan(.001);
  const cliff=make((_,z)=>z>2?(z-2)*3:0),w=go(cliff,cliff.start(),{z:1,run:true},5);expect(w.body.z).toBeLessThan(2.6);expect(w.body.y).toBeLessThan(1.2)});
 it('slides down ground too steep to stand on',()=>{const l=make((_,z)=>z>0?z*1.4:0),w=go(l,{...l.start(0,5)},{},3);expect(w.body.z).toBeLessThan(1.5)});
 it('goes round a tree instead of through it',()=>{const l=make(()=>0,[{x:.05,z:3,r:.4}]);let near=9;go(l,l.start(),{z:1},5,60,w=>{near=Math.min(near,Math.hypot(w.body.x-.05,w.body.z-3))});expect(near).toBeGreaterThan(.7)});
 it('is never put inside a trunk by the edge of land that has not arrived',()=>{const t={x:.86,z:0,r:.5},l=make(()=>0,[t]);l.land.ready=(x,z)=>x===0||z===0;let near=9;go(l,l.start(),{x:1,z:1,run:true},1,60,w=>{near=Math.min(near,Math.hypot(w.body.x-t.x,w.body.z))});expect(near).toBeGreaterThanOrEqual(.85-1e-6)});
 it('swims where it is deep, wades out again, and jumps from the ground only',()=>{
  const l=make((_,z)=>z>2&&z<12?-Math.min(3,z-2,12-z):0,[],(_,z)=>z>2&&z<12?-.1:-Infinity),modes:string[]=[];
  const w=go(l,l.start(),{z:1},14,60,q=>{const m=q.mover!.mode;if(modes.at(-1)!==m)modes.push(m)});expect(modes).toEqual(['ground','swim','ground']);expect(w.body.z).toBeGreaterThan(12);
  let high=0;go(l,l.start(),{jump:true},1.2,60,q=>{high=Math.max(high,q.body.y)});expect(high).toBeGreaterThan(.68);expect(high).toBeLessThan(.82)});
 it('stands still at the edge of the land',()=>{const l=make(()=>0),w=go(l,l.start(0,98),{z:1,sprint:true},3);expect(w.body.z).toBeLessThanOrEqual(100)});
 it('turns to somebody who talks, with steps',()=>{const l=make(()=>0);let turns=0;const w=go(l,l.start(),{look:2},2,60,q=>{turns+=Number(q.mover!.events.includes('turn'))});expect(turns).toBe(1);expect(w.body.yaw).toBeCloseTo(2,1);expect(feetOn(l.bed,[],w)(0,0,0)).toBe(0)});
 it('goes from the land through the door of every house, upstairs and out again, without a jump in the picture',()=>{
  for(const c of CONCEPTS as {id:string}[]){
   const ix=readInteraction(parseGlb(writeGlb(c,0).bytes).json) as ResidenceInteraction,at={id:c.id,x:12,z:-7,yaw:1.1,pad:3,w:20,d:20} as unknown as Placed,h=placeHouse(at,ix),houses=[h];
   const l=make(()=>3),n=ix.doors.find(d=>d.interaction==='enter')!,by=(k:number)=>({x:n.position[0]+n.normal[0]*k,z:n.position[2]+n.normal[1]*k}),rooms=ix.rooms.filter(r=>r.spot),up=rooms.reduce((a,b)=>b.level>a.level?b:a),e=ix.markers.exit;
   let w=placeWalker(l.land,houses,at.x,at.z);const p0=toLocal(w.body,at);
   const legs=[...planRoute(h.world,{level:0,p:p0},{level:0,p:by(.8)})??[],{level:0,points:[by(-.8)]},...planRoute(h.world,{level:0,p:by(-.8)},{level:up.level,p:{x:up.spot![0],z:up.spot![2]}})!,...planRoute(h.world,{level:up.level,p:{x:up.spot![0],z:up.spot![2]}},{level:0,p:by(-.8)})!,{level:0,points:[by(.8)]},...planRoute(h.world,{level:0,p:by(.8)},{level:0,p:{x:e[0],z:e[2]}})!,{level:0,points:[{x:h.core.x1+3,z:h.core.z1+3}]}];
   let top=0,jerk=0,high=0;
   for(const q of legs.flatMap(g=>g.points).map(p=>toWorld(p,at))){let near=false;for(let i=0;i<1800&&!near;i++){const dx=q.x-w.body.x,dz=q.z-w.body.z,d=Math.hypot(dx,dz);near=d<.22;if(near)break;const was=w.body,k=Math.min(1,Math.max(.25,d));w=stepKit(l.land,l.bed,houses,w,{...still,x:dx/d*k,z:dz/d*k},1/60);jerk=Math.max(jerk,Math.hypot(w.body.x-was.x,w.body.z-was.z));high=Math.max(high,Math.abs(w.body.y-was.y))}
    expect(near,c.id+' stopped at '+JSON.stringify(toLocal(w.body,at))).toBe(true);top=Math.max(top,roomOf(w,houses)?.level??0)}
   expect(top,c.id).toBe(up.level);expect(w.inside,c.id+' is outside again').toBeNull();expect(inRect(h.core,toLocal(w.body,at))).toBe(false);expect(jerk,c.id).toBeLessThan(.2);expect(high,c.id).toBeLessThan(.45);
  }
 },60000);
});
