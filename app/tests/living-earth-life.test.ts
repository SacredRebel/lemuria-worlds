import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {familyOf} from '../scripts/assets/living-earth-daily.mjs';
import {PIECES} from '../src/worlds/living-earth/craft/pieces';
import {craftSolids,lifeFits,templeFits,templeSolids} from '../src/worlds/living-earth/craft/site';
import {Ground,readWorld,type EarthWorld} from '../src/worlds/living-earth/terrain';
const out=join(process.cwd(),'../assets/export'),dir=join(out,'worlds/living-earth'),built=existsSync(join(dir,'world.json')),w=(built?JSON.parse(readFileSync(join(dir,'world.json'),'utf8')):null) as EarthWorld;
const ground=()=>{const u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))},g=new Ground(readWorld(structuredClone(w)),u16('overview.bin'));for(const f of readdirSync(join(dir,'tiles')))g.add(f.slice(0,-4),u16('tiles/'+f));return g};
/** Whether a person 35 cm in half width gets from one point to another in a straight line. */
const passes=(solids:readonly{x:number;z:number;r:number}[],ax:number,az:number,bx:number,bz:number)=>Array.from({length:60},(_,i)=>i/59).every(t=>solids.every(s=>Math.hypot(s.x-ax-(bx-ax)*t,s.z-az-(bz-az)*t)>=s.r+.35));

describe('everyday life of the settlement',()=>{
 it('gives a building the things of its kind',()=>{expect(familyOf({folder:'village',model:'village-03-shop-row'})).toBe('shop');expect(familyOf({folder:'residences',model:'residence-01-oak-court'})).toBe('home');expect(familyOf({folder:'resort',model:'resort-lodge'})).toBe('hall')});
 it.skipIf(!built)('is whole, known and reaches most buildings',()=>{const l=w.life!;expect(lifeFits(l)).toBe(true);expect(l.pieces.length).toBeGreaterThan(300);expect(new Set(l.pieces.map(p=>p[0])).size).toBeGreaterThan(9);
  const homes=[...w.buildings,...(w.resort??[])],with_=homes.filter(b=>l.pieces.some(p=>Math.hypot(p[1]-b.x,p[2]-b.z)<Math.hypot(b.w,b.d)/2+6));expect(with_.length/homes.length).toBeGreaterThan(.85)});
 it.skipIf(!built)('stands beside the paths, never on them, and never inside a wall',()=>{const pts=w.ways!.paths.flatMap(p=>Array.from({length:p.points.length/4},(_,i)=>[p.points[i*4],p.points[i*4+1],p.half] as const)),houses=[...w.buildings,...(w.resort??[]),...(w.estates??[])];
  for(const[kind,x,z]of w.life!.pieces){for(const[u,v,h]of pts)if(Math.abs(u-x)<6&&Math.abs(v-z)<6)expect(Math.hypot(u-x,v-z),kind+' '+x+','+z).toBeGreaterThan(h+PIECES[kind].room*.7);
   for(const b of houses){const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;expect(Math.abs(c*dx-s*dz)<b.w/2&&Math.abs(s*dx+c*dz)<b.d/2,kind+' in '+b.id).toBe(false)}}});
 it.skipIf(!built)('keeps things apart from each other',()=>{const l=w.life!.pieces;for(let i=0;i<l.length;i++)for(let k=0;k<i;k++)expect(Math.hypot(l[i][1]-l[k][1],l[i][2]-l[k][2]),l[i]+' / '+l[k]).toBeGreaterThan(PIECES[l[i][0]].room+PIECES[l[k][0]].room-.2)});
 it.skipIf(!built)('stands on the ground it was given, not on a slope',()=>{const g=ground();for(const[kind,x,z]of w.life!.pieces){const r=PIECES[kind].room*.6,h=[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>g.land(x+a,z+b));expect(Math.max(...h)-Math.min(...h),kind+' '+x+','+z).toBeLessThan(.8)}},60000);
});
describe('the Temple of Resonance on its candidate site',()=>{
 it.skipIf(!built)('says that the site is a candidate, and stands clear of everything built',()=>{const t=w.temple!;expect(templeFits(t)).toBe(true);expect(t.note).toMatch(/not surveyed, not approved/);for(const b of[...w.buildings,...(w.resort??[]),...(w.estates??[])])if(b.folder==='resonance'){/* Its own campus stands round it, on the sites of the same study: clear ground between the walls. */const gap=Math.hypot(Math.max(0,Math.abs(b.x-t.x)-(b.w+t.w)/2),Math.max(0,Math.abs(b.z-t.z)-(b.d+t.d)/2));expect(gap,b.id).toBeGreaterThan(12)}else expect(Math.hypot(b.x-t.x,b.z-t.z)).toBeGreaterThan(60);for(const f of['','-lod1'])expect(existsSync(join(out,'worlds/resonance/grand-temple'+f+'.glb'))).toBe(true)});
 it.skipIf(!built)('opens to the south, and its walls hold',()=>{const t=w.temple!,s=templeSolids(t);expect(passes(s,t.x,t.z+t.d/2+3,t.x,t.z+3)).toBe(true);
  // Walking at the wall beside the porch is stopped.
  let stopped=0;for(let a=0;a<48;a++){const q=a/48*6.283;if(!passes(s,t.x+Math.sin(q)*24,t.z+Math.cos(q)*24,t.x+Math.sin(q)*12,t.z+Math.cos(q)*12))stopped++}expect(stopped).toBeGreaterThan(24)});
 it.skipIf(!built)('answers for walls and things near a walker only',()=>{const f=craftSolids(w),t=w.temple!;expect(f(t.x+20,t.z).length).toBeGreaterThan(0);expect(f(t.x+200,t.z)).toHaveLength(0);const[,x,z]=w.life!.pieces.find(p=>p[0]==='cafe')!;expect(f(x,z).length).toBeGreaterThan(0)});
 it.skipIf(!built)('has a walk without steps that ends at its door',()=>{const t=w.temple!,g=ground(),line=(id:string)=>{const q=w.ways!.paths.find(p=>p.id===id)!.points;return Array.from({length:q.length/4},(_,i)=>[q[i*4],q[i*4+1]] as const)},court=line('resonance-court');
  expect(Math.min(...[court[0],court.at(-1)!].map(([x,z])=>Math.hypot(x-t.x,z-t.z-t.d/2-3)))).toBeLessThan(2);
  // On the finished ground, with the level forecourt cut in: no rise steeper than one in four, no step to climb.
  for(const id of['resonance-walk','resonance-court']){const l=line(id);for(let i=1;i<l.length;i++){const[a,b]=l[i-1],[c,d]=l[i],far=Math.hypot(c-a,d-b);if(far>.5)expect(Math.abs(g.height(c,d)-g.height(a,b))/far,id+' at '+c+','+d).toBeLessThan(.27)}}},60000);
});
