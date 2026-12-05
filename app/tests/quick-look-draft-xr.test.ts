import {describe,it,expect} from 'vitest';
import {quickLookKey,quickLookSupported,usdzRootEntry} from '../src/worlds/sanctuary/quick-look';
import {draftXRManifest} from '../src/builder/draft-xr';
import {initialDraft} from '../src/builder/world-builder';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
function zipHeader(name:string,method=0){const n=new TextEncoder().encode(name);const b=new Uint8Array(30+n.length+8);b.set([0x50,0x4b,3,4],0);b[8]=method;b[26]=n.length;b.set(n,30);return b}
describe('L-07 Quick Look export checks',()=>{
 it('accepts a stored USDZ whose first entry is a USD layer',()=>{expect(usdzRootEntry(zipHeader('model.usda'))).toBe('model.usda');expect(usdzRootEntry(zipHeader('scene.usdc'))).toBe('scene.usdc')});
 it('rejects plain zips, compressed archives, nested or non-USD first entries and short input',()=>{expect(usdzRootEntry(zipHeader('texture.png'))).toBeNull();expect(usdzRootEntry(zipHeader('model.usda',8))).toBeNull();expect(usdzRootEntry(zipHeader('a/model.usda'))).toBeNull();expect(usdzRootEntry(new Uint8Array([0x50,0x4b,3,4]))).toBeNull();const bad=zipHeader('model.usda');bad[2]=5;expect(usdzRootEntry(bad)).toBeNull()});
 it('treats any model or transform change as a new export',()=>{const i={modelUrl:'/worlds/a.glb',scale:1/65,yaw:0};expect(quickLookKey(i)).toBe(quickLookKey({...i}));expect(quickLookKey(i)).not.toBe(quickLookKey({...i,yaw:15}));expect(quickLookKey(i)).not.toBe(quickLookKey({...i,scale:1/50}));expect(quickLookKey(i)).not.toBe(quickLookKey({...i,detailUrl:'/worlds/d.glb'}))});
 it('offers the native link only where rel=ar is supported',()=>{const doc=(ok:boolean)=>({createElement:()=>({relList:{supports:(v:string)=>ok&&v==='ar'}})}) as unknown as Document;expect(quickLookSupported(doc(true))).toBe(true);expect(quickLookSupported(doc(false))).toBe(false);expect(quickLookSupported(undefined)).toBe(false);expect(quickLookSupported({createElement:()=>{throw Error('x')}} as unknown as Document)).toBe(false)});
});
describe('L-07 draft immersive walking',()=>{
 it('builds conservative colliders around every piece and a clear spawn',()=>{
  const m=draftXRManifest(initialDraft);expect(m.colliders.length).toBe(initialDraft.pieces.length);expect(canWalk(m,m.spawn)).toBe(true);
  for(const p of initialDraft.pieces)expect(canWalk(m,{x:p.x,z:p.z})).toBe(false);
 });
 it('encloses a rotated footprint completely',()=>{const piece={...initialDraft.pieces[0],x:0,z:0,rotation:45,scale:1};const m=draftXRManifest({...initialDraft,pieces:[piece]},{[piece.id]:{width:6,depth:2}});
  // the far corner of a 6 x 2 footprint rotated 45° is still blocked
  const a=Math.PI/4,cx=3*Math.cos(a)+Math.sin(a),cz=-3*Math.sin(a)+Math.cos(a);expect(canWalk(m,{x:cx*.95,z:cz*.95})).toBe(false);expect(canWalk(m,{x:10,z:10})).toBe(true)});
});
