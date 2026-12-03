import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {sevenWorlds,xrManifest} from '../src/worlds/seven-worlds/seven-worlds';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
import {worldDetail,detailUrl,galleryStep,stationNearby} from '../src/worlds/seven-worlds/world-detail';
import {networkRooms,inRoom,toRoom} from '../src/worlds/seven-worlds/seven-world-network';
describe('additive architecture production',()=>{
 it('preserves canonical sanctuary and adds six separate binary layers',()=>{expect(detailUrl('lemurian-sanctuary')).toBeUndefined();expect(worldDetail('__proto__')).toBeUndefined();for(const w of sevenWorlds.slice(1)){const d=worldDetail(w.id)!;expect(d).toBeTruthy();const b=readFileSync('../assets/export'+detailUrl(w.id));expect(b.readUInt32LE(0)).toBe(0x46546c67);expect(b.readUInt32LE(8)).toBe(b.length);expect(b.length).toBeLessThan(500000);expect(d.gathering).toEqual(networkRooms[w.id].origin)}});
 it('reaches each field station from spawn with existing collisions',()=>{for(const w of sevenWorlds.slice(1)){const m=xrManifest(w),d=worldDetail(w.id)!,q=[m.spawn],seen=new Set([m.spawn.x+','+m.spawn.z]);for(let i=0;i<q.length;i++)for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const p={x:q[i].x+dx,z:q[i].z+dz},k=p.x+','+p.z;if(!seen.has(k)&&canWalk(m,p)){seen.add(k);q.push(p)}}expect(canWalk(m,d.point),w.id).toBe(true);expect(q.some(p=>stationNearby(d,p)),w.id).toBe(true)}});
 it('bounds movement and rejects invalid deltas in all approved gathering areas',()=>{for(const w of sevenWorlds){const m=xrManifest(w),origin=networkRooms[w.id].origin;let p=origin;for(let i=0;i<10;i++)p=galleryStep(m,p,1,0,origin);expect(inRoom(toRoom(p,origin))).toBe(true);expect(canWalk(m,p)).toBe(true);expect(galleryStep(m,p,Infinity,0,origin)).toEqual(p);expect(galleryStep(m,p,100,100,origin)).toEqual(p)}})
});
