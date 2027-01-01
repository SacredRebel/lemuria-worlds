// Navigation mesh from the collision model (Recast). Doors and the bridge span are left open: the game blocks them itself.
// node navmesh.mjs OUTDIR DATADIR   -> navmesh.bin, navmesh.glb (debug view), reach.json
import {MeshoptDecoder} from '../../../../app/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
import {readFileSync,writeFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {init,NavMeshQuery,exportNavMesh,getNavMeshPositionsAndIndices} from 'recast-navigation';
import {generateSoloNavMesh,generateTiledNavMesh} from 'recast-navigation/generators';
const [OUT,DATA]=process.argv.slice(2);await init();const t0=Date.now();
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read(OUT+'/collision.glb');let P=[],I=[],n=0;
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){const v=p.getAttribute('POSITION').getArray(),i=p.getIndices().getArray();for(const q of v)P.push(q);for(const q of i)I.push(q+n);n+=v.length/3}
{const A=JSON.parse(readFileSync(OUT+'/anchors.json')).anchors['bridge.span'],x=3.5,z=2.6;P.push(A.x-x,A.h,-A.n-z,A.x+x,A.h,-A.n-z,A.x+x,A.h,-A.n+z,A.x-x,A.h,-A.n+z);I.push(n,n+2,n+1,n,n+3,n+2)}
const cs=.22,ch=.1,r=generateTiledNavMesh(new Float32Array(P),new Uint32Array(I),{cs,ch,tileSize:128,walkableSlopeAngle:46,walkableHeight:Math.ceil(1.75/ch),walkableClimb:6,walkableRadius:Math.ceil(.36/cs),maxEdgeLen:40,maxSimplificationError:1.6,minRegionArea:30,mergeRegionArea:60,maxVertsPerPoly:6,detailSampleDist:6,detailSampleMaxError:.6});
if(!r.success)throw Error(r.error);const bin=exportNavMesh(r.navMesh);writeFileSync(OUT+'/navmesh.bin',bin);
const q=new NavMeshQuery(r.navMesh,{maxNodes:65535}),A=JSON.parse(readFileSync(OUT+'/anchors.json')).anchors,plan=JSON.parse(readFileSync(DATA+'/plan.json')),half={x:1.5,y:1.6,z:1.5};
const spawn={x:plan.spawn[0],y:plan.spawn[2],z:-plan.spawn[1]},res={};let bad=0;
for(const[k,a]of Object.entries(A)){const e={x:a.x,y:a.h,z:-a.n},c=q.findClosestPoint(e,{halfExtents:half}),path=q.computePath(spawn,e,{halfExtents:half,maxPathPolys:4096,maxStraightPathPoints:4096}),l=path.path.at(-1),gap=l?Math.hypot(l.x-e.x,l.z-e.z)+Math.abs(l.y-e.y)*.5:99,len=path.path.reduce((s,p,i,b)=>i?s+Math.hypot(p.x-b[i-1].x,p.y-b[i-1].y,p.z-b[i-1].z):0,0);res[k]={gap:+gap.toFixed(2),metres:Math.round(len)};if(gap>2.2){bad++;console.log('UNREACHED',k,gap.toFixed(1),'end',l&&[l.x,l.y,-l.z].map(v=>+v.toFixed(1)).join(),'poly',c.success)}}
writeFileSync(OUT+'/reach.json',JSON.stringify(res,null,1));const[p,i]=getNavMeshPositionsAndIndices(r.navMesh);console.log('navmesh',p.length/3,'verts',i.length/3,'tris',(bin.length/1024|0)+'KB',Object.keys(A).length-bad+'/'+Object.keys(A).length,'reachable',((Date.now()-t0)/1000).toFixed(1)+'s');
