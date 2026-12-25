// Finer ways for everyone who walks by themselves: Recast (recast-navigation, MIT) cuts the walkable ground to half a metre, where the
// quick mesh of three-pathfinding has cells of 2.5 m and so sends people wide around whatever stands there. It answers the same four
// questions, so Life.tsx starts on the quick mesh and changes over when this one is ready; if it never is, nothing is missing.
import {Vector3,type BufferGeometry} from 'three';
import {init,NavMeshQuery,type NavMesh} from '@recast-navigation/core';
import {generateSoloNavMesh} from '@recast-navigation/generators';

export type Ways={getGroup(zone:string,p:Vector3):number|null;getClosestNode(p:Vector3,zone:string,group:number):{centroid:Vector3};
 getRandomNode(zone:string,group:number,near:Vector3,range:number):unknown;findPath(from:Vector3,to:Vector3,zone:string,group:number):Vector3[]|null};
/** How far beside the walkable ground a wish may lie and still be meant: metres across, and up or down. */
const REACH={x:3,y:4,z:3};

export async function recastWays(geo:BufferGeometry,anchor:Vector3):Promise<Ways&{free():void}|null>{
 await init();
 const made=generateSoloNavMesh(geo.attributes.position.array as Float32Array,geo.index!.array as Uint32Array,{cs:.5,ch:.25,walkableSlopeAngle:40,walkableHeight:8,walkableClimb:3,walkableRadius:0,maxEdgeLen:24,maxSimplificationError:1.2,minRegionArea:60,mergeRegionArea:120});
 return made.success?waysOn(made.navMesh,anchor):null;
}
function waysOn(mesh:NavMesh,anchor:Vector3):Ways&{free():void}{
 const q=new NavMeshQuery(mesh),v=(p:{x:number;y:number;z:number})=>new Vector3(p.x,p.y,p.z),on=(p:Vector3)=>q.findNearestPoly(p,{halfExtents:REACH});
 const path=(a:Vector3,b:Vector3)=>{const r=q.computePath(a,b,{halfExtents:REACH});return r.success&&r.path.length>1?r.path.map(v):null};
 // The village's own ground: what can be reached from its middle. A pocket between two walls is not somewhere to be sent.
 const joined=(p:Vector3)=>{const w=path(anchor,p);return!!w&&w[w.length-1].distanceTo(p)<REACH.x+1};
 return{
  getGroup:(_z,p)=>on(p).success&&on(p).nearestRef&&joined(p)?0:null,
  getClosestNode:p=>{const c=q.findClosestPoint(p,{halfExtents:{x:30,y:20,z:30}});return{centroid:c.success?v(c.point):anchor.clone()}},
  // Detour's own random point may lie anywhere in a large polygon that only touches the circle; this one is really near.
  getRandomNode:(_z,_g,near,range)=>{for(let i=0;i<8;i++){const t=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*Math.max(.5,range),c=q.findClosestPoint(new Vector3(near.x+Math.sin(t)*r,near.y,near.z+Math.cos(t)*r),{halfExtents:{x:REACH.x,y:12,z:REACH.z}});if(c.success&&c.polyRef)return v(c.point)}return null},
  // three-pathfinding leaves out the place one stands on; so does this.
  findPath:(a,b)=>{const w=path(a,b);return w&&w[w.length-1].distanceTo(b)<REACH.x+1?w.slice(1):null},
  free(){q.destroy();mesh.destroy()},
 };
}
