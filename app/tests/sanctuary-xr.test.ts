import {describe,it,expect} from 'vitest';
import manifest from '../src/worlds/sanctuary/data/manifest.json';
import {canWalk,walk,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import {horizontalSurface,teleportDestination,teleportOffset,TABLETOP_SCALE,trackedWalk} from '../src/worlds/sanctuary/sanctuary-xr';
const m=manifest as SanctuaryManifest;
describe('sanctuary spatial pilot',()=>{
 it('reuses a valid asset spawn and blocks water and out of bounds',()=>{expect(canWalk(m,m.spawn)).toBe(true);expect(canWalk(m,{x:20,z:0})).toBe(false);expect(canWalk(m,{x:100,z:0})).toBe(false);expect(walk(m,{x:14,z:0},6,0).x).toBeLessThan(15)});
 it('only accepts finite, approximately horizontal hits',()=>{const a=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,-1,1];expect(horizontalSurface(a)).toBe(true);a[5]=0;expect(horizontalSurface(a)).toBe(false);a[5]=1;a[12]=NaN;expect(horizontalSurface(a)).toBe(false);expect(TABLETOP_SCALE).toBeCloseTo(1/65)});
 it('maps a ray into the world, respects colliders and range',()=>{const o={x:0,y:1.6,z:0},d={x:0,y:-.8,z:-1},offset={x:0,z:-27};expect(teleportDestination(m,o,d,offset)).toEqual({x:0,z:25});expect(teleportDestination(m,o,{x:0,y:1,z:0},offset)).toBeNull();expect(teleportDestination(m,o,{x:0,y:-.1,z:-1},offset)).toBeNull();expect(teleportDestination(m,{x:20,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:0})).toBeNull();expect(teleportDestination(m,{x:0,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:100})).toBeNull()});
 it('preserves physical head offset when teleporting',()=>{expect(teleportOffset({x:4,z:7},{x:.5,z:-.2})).toEqual({x:-3.5,z:-7.2})});
});

describe('tracking comfort and placement',()=>{it('rejects malformed surface transforms',()=>{const a=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,-1,1];a[4]=2;expect(horizontalSurface(a)).toBe(false);a[4]=0;a[15]=2;expect(horizontalSurface(a)).toBe(false)});it('reanchors a tracking jump without moving the virtual avatar',()=>{const p={x:0,z:8};const r=trackedWalk(m,p,{x:4,z:0},{x:0,z:-8});expect(r.position).toEqual(p);expect(r.offset).toEqual({x:4,z:-8});expect(r.corrected).toBe(true)});it('clamps physical tracking against the pond collision',()=>{const p={x:14,z:0};const r=trackedWalk(m,p,{x:1,z:0},{x:-14,z:0});expect(canWalk(m,r.position)).toBe(true);expect(r.position.x).toBeLessThan(14.31);expect(r.corrected).toBe(true)});it('preserves a small clear tracked step',()=>{const r=trackedWalk(m,{x:0,z:8},{x:.2,z:0},{x:0,z:-8});expect(r.position.x).toBeCloseTo(.2);expect(r.corrected).toBe(false)})});
