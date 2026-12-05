import {canWalk,PLAYER_RADIUS,type Collider,type SanctuaryManifest} from '../worlds/sanctuary/sanctuary';
import type {PieceFootprints} from './world-footprints';
import type {Draft} from './world-builder';

/**
 * Collision manifest for walking a local draft in the shared XR stage. Each piece becomes a circle
 * that encloses its rotated footprint (or the default 2.13 m envelope), so immersive walking is at
 * least as conservative as the flat walkthrough. Interiors are not walkable in draft mode.
 */
export function draftXRManifest(draft:Draft,footprints:PieceFootprints={}):SanctuaryManifest{
 const colliders:Collider[]=draft.pieces.filter(p=>[p.x,p.z,p.scale].every(Number.isFinite)).map(p=>{
  const f=footprints[p.id];const r=f?Math.hypot(f.width,f.depth)*p.scale/2+.25:2.13*p.scale+.25;
  return {kind:'circle',x:p.x,z:p.z,r:Math.max(0,r-PLAYER_RADIUS)};
 });
 const m:SanctuaryManifest={schema:'concept-layout',id:'draft',provenance:'local concept draft; not surveyed',spawn:{x:0,z:16},bounds:{minX:-16.5,maxX:16.5,minZ:-16.5,maxZ:16.5},colliders,portals:[],gathering:[],lighting:{hemisphere:{sky:'#fff5de',ground:'#557060',intensity:2},sun:{position:[8,10,5],intensity:2}}};
 for(let z=16;z>=-16;z--)for(let x=-16;x<=16;x++)if(canWalk(m,{x,z}))return {...m,spawn:{x,z}};
 return m;
}
