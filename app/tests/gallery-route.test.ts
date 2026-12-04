import {describe,it,expect} from 'vitest';
import {galleryRoute,routeInstruction} from '../src/worlds/seven-worlds/gallery-route';
import {sevenWorlds,xrManifest} from '../src/worlds/seven-worlds/seven-worlds';
import {worldDetail} from '../src/worlds/seven-worlds/world-detail';
import {canWalk,walk} from '../src/worlds/sanctuary/sanctuary';
describe('guided walking through actual world colliders',()=>{
 it('finds safe one-meter steps to every portal and field station',()=>{let count=0;for(const w of sevenWorlds){const m=xrManifest(w),d=worldDetail(w.id);const targets=[...w.portals.map(p=>({p,r:2.15})),...(d?[{p:d.point,r:1.75}]:[])];for(const {p,r} of targets){const route=galleryRoute(m,m.spawn,p,r);expect(route,w.id).not.toBeNull();if(!route)continue;for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i];expect(canWalk(m,b)).toBe(true);const actual=walk(m,a,b.x-a.x,b.z-a.z);expect(Math.hypot(actual.x-b.x,actual.z-b.z)).toBeLessThan(1e-6)}const end=route.points.at(-1)!;expect(Math.hypot(end.x-p.x,end.z-p.z)).toBeLessThan(r);count++}}expect(count).toBe(24)});
 it('rejects nonfinite or invalid routes and detects arrival',()=>{const m=xrManifest(sevenWorlds[0]);expect(galleryRoute(m,{x:Infinity,z:0},m.spawn,2)).toBeNull();expect(galleryRoute(m,m.spawn,{x:0,z:NaN},2)).toBeNull();expect(galleryRoute(m,m.spawn,m.spawn,0)).toBeNull();expect(routeInstruction(galleryRoute(m,m.spawn,m.spawn,2))).toBe('You are within interaction range.')});
 it('does not route through a solid wall',()=>{const m=xrManifest(sevenWorlds[1]);const wall={...m,bounds:{minX:-4,maxX:4,minZ:-4,maxZ:4},colliders:[{kind:'box' as const,x:0,z:0,w:1,d:8}]};expect(galleryRoute(wall,{x:-2,z:0},{x:2,z:0},1)).toBeNull()});
});
