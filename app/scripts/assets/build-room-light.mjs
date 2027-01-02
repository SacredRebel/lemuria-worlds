// Stored light for the inside of every walk-in building: a grid of points, each asking with rays how much sky it sees, from
// which side, how much light reaches it after bouncing off walls and floors of their real colours, and how much comes from
// the lamps the model draws. The game multiplies today's sky and sun into it, so one small file serves every hour.
//   <model>.light: 'LMR2', three grid sizes (uint16), a spare, box corner and size (6 float32), then per point
//   4 bytes sky (how much, and its lean along x, y, z), 3 bytes bounced colour and 1 byte lamp light (square root of the
//   irradiance from shades of radiance 1). About one point every 0.9 m.
// Every point sends its rays once and remembers what they hit. Light is then passed on five times between those places, each
// read from the points around it, so it bounces until little is left and no ray is followed twice. Points share with the
// neighbours they can see, never through a wall, which takes out the pattern of the rays.
import {mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';import {join,dirname} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {availableParallelism} from 'node:os';import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {BufferAttribute,BufferGeometry,DoubleSide,Matrix4,Quaternion,Ray,Vector3} from 'three';import {MeshBVH} from 'three-mesh-bvh';
const here=fileURLToPath(import.meta.url),root=join(dirname(here),'../../../assets/export/worlds'),FOLDERS=['village','residences','sacred','drawn','resort','resonance','estates'],CELL=.9,RAYS=96,BOUNCES=5,/** Lamps farther than this give a point nothing worth storing. */LAMP_REACH=11,LAMPS=14;
/** Light passes these, or they are too fine to matter. */
const OPEN=/glass|water|leaf|chaparral|reed|bloom|lavender|lamp|ember/;
/** What shines by itself. It gives light and throws no shadow on its own. */
const shines=mat=>(mat.emissiveFactor??[0,0,0]).some(v=>v>.2)&&!/water/.test(mat.name);
/** The shining triangles gathered into lamps: whatever lies within a 0.4 m box is one. [x, y, z, the area it shows to one side]. */
export function lampsOf(E){
 const all=new Map();for(let i=0;i+8<E.length;i+=9){const ux=E[i+3]-E[i],uy=E[i+4]-E[i+1],uz=E[i+5]-E[i+2],vx=E[i+6]-E[i],vy=E[i+7]-E[i+1],vz=E[i+8]-E[i+2],a=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;if(!(a>0))continue;
  const c=[0,1,2].map(k=>(E[i+k]+E[i+3+k]+E[i+6+k])/3),key=c.map(v=>Math.floor(v/.4)).join(),l=all.get(key)??all.set(key,[0,0,0,0]).get(key);for(let k=0;k<3;k++)l[k]+=c[k]*a;l[3]+=a}
 // A closed body shows a quarter of its skin to any side.
 return[...all.values()].map(([x,y,z,a])=>[x/a,y/a,z/a,Math.min(a/4,.35)]).filter(l=>l[3]>.0008);
}
export function readTriangles(bytes){
 const b=Buffer.from(bytes),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),P=[],C=[];
 const E=[];const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5122:Int16Array,5121:Uint8Array,5120:Int8Array}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset??0)+(a.byteOffset??0),step=v.byteStride??k*T.BYTES_PER_ELEMENT;
  if(step===k*T.BYTES_PER_ELEMENT)return new T(Uint8Array.from(bin.subarray(o,o+a.count*step)).buffer);const out=new T(a.count*k);for(let i=0;i<a.count;i++)out.set(new T(Uint8Array.from(bin.subarray(o+i*step,o+i*step+k*T.BYTES_PER_ELEMENT)).buffer),i*k);return out};
 if(j.nodes?.some(n=>n.scale&&n.mesh!==undefined))return placed(j,read);
 for(const m of j.meshes)for(const p of m.primitives){const mat=j.materials[p.material],glow=shines(mat);if(OPEN.test(mat.name)&&!glow)continue;const pos=read(p.attributes.POSITION),ix=p.indices===undefined?null:read(p.indices);if(glow){for(let i=0;i<(ix?ix.length:pos.length/3);i++){const v=ix?ix[i]:i;E.push(pos[v*3],pos[v*3+1],pos[v*3+2])}continue}const /* a surface with a picture is white here: stand in for pale stone and wood */c=mat.pbrMetallicRoughness?.baseColorTexture?[.5,.45,.38]:mat.pbrMetallicRoughness?.baseColorFactor??[.6,.6,.6,1],count=ix?ix.length:pos.length/3;for(let i=0;i<count;i++){const v=ix?ix[i]:i;P.push(pos[v*3],pos[v*3+1],pos[v*3+2]);if(i%3===0)C.push(c[0],c[1],c[2])}}
 return{P:new Float32Array(P),C:new Float32Array(C),E};
}
/** A compact model keeps whole numbers and scales them where they stand, with its colours on the corners. What a walker meets (no material) and the garden's trees are left out. */
function placed(j,read){
 const P=[],C=[],E=[],v=new Vector3(),visit=(i,up)=>{const n=j.nodes[i],m=up.clone().multiply(n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation??[0,0,0])),new Quaternion(...(n.rotation??[0,0,0,1])),new Vector3(...(n.scale??[1,1,1]))));if(n.name==='trees')return;
  if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){if(p.material===undefined)continue;const mat=j.materials[p.material],glow=shines(mat);if(OPEN.test(mat.name)&&!glow)continue;const pos=read(p.attributes.POSITION),wide=j.accessors[p.attributes.COLOR_0]?.type==='VEC4'?4:3,own=p.attributes.COLOR_0===undefined?null:read(p.attributes.COLOR_0),most=own instanceof Float32Array?1:own instanceof Uint8Array?255:65535,c=mat.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1],ix=read(p.indices);
   for(let k=0;k<ix.length;k++){const q=ix[k];v.set(pos[q*3],pos[q*3+1],pos[q*3+2]).applyMatrix4(m);if(glow){E.push(v.x,v.y,v.z);continue}P.push(v.x,v.y,v.z);if(k%3===0)for(let e=0;e<3;e++)C.push(c[e]*(own?own[q*wide+e]/most:1))}}
  for(const k of n.children??[])visit(k,m)};
 for(const i of j.scenes[j.scene??0].nodes)visit(i,new Matrix4());return{P:new Float32Array(P),C:new Float32Array(C),E};
}
/** The rooms of an estate with 2 m round them: its garden is far wider than the house and needs no points. */
export function roomsBox(bytes){const b=Buffer.from(bytes),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),x=j.nodes.find(n=>n.extras?.rooms)?.extras,l=x?.rooms.filter(r=>r.use!=='terrace'&&r.rect);if(!l?.length)return null;const top=Math.max(...(x.levels??[{y:0}]).map(q=>q.y));
 return{min:[Math.min(...l.map(r=>r.rect.x0))-2,-.3,Math.min(...l.map(r=>r.rect.z0))-2],max:[Math.max(...l.map(r=>r.rect.x1))+2,top+5,Math.max(...l.map(r=>r.rect.z1))+2]}}
const dirs=n=>Array.from({length:n},(_,i)=>{const y=1-(i+.5)*2/n,r=Math.sqrt(1-y*y),a=i*2.399963;return new Vector3(Math.cos(a)*r,y,Math.sin(a)*r)});
export function bake({P,C,E=[]},rays=RAYS,/** Only this part of the model gets points. */part=null){
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(P,3));g.computeBoundingBox();const bvh=new MeshBVH(g),ix=g.index.array,box=g.boundingBox;if(part){box.min.max(new Vector3(...part.min));box.max.min(new Vector3(...part.max))}const min=box.min.clone().subScalar(.6),size=box.max.clone().addScalar(.6).sub(min);min.y=Math.max(min.y,-.3);
 // three-mesh-bvh reorders triangles through the index, so colours are looked up by first vertex.
 const dim=[size.x,size.y,size.z].map(v=>Math.min(56,Math.max(4,Math.round(v/CELL)))),N=dim[0]*dim[1]*dim[2],sky=new Float32Array(N*4),bounce=new Float32Array(N*3),bad=new Uint8Array(N),D=dirs(rays),ray=new Ray(),n=new Vector3();
 const GROUND=[.12,.13,.07],open=new Float32Array(N),hits=new Int32Array(N+1),H=[],HC=[];
 for(let z=0,i=0;z<dim[2];z++)for(let y=0;y<dim[1];y++)for(let x=0;x<dim[0];x++,i++){
  const ox=min.x+(x+.5)/dim[0]*size.x,oy=Math.max(.06,min.y+(y+.5)/dim[1]*size.y),oz=min.z+(z+.5)/dim[2]*size.z;let backs=0,s=0,lx=0,ly=0,lz=0;
  for(const d of D){ray.origin.set(ox,oy,oz);ray.direction.copy(d);const h=bvh.raycastFirst(ray,DoubleSide),toGround=d.y<-1e-4?-oy/d.y:Infinity;
   if(!h||h.distance>toGround){if(d.y>0){s++;lx+=d.x;ly+=d.y;lz+=d.z}else open[i]++;continue}// open ground is lit by the sky above it
   n.copy(h.face.normal);if(n.dot(d)>0){if(h.distance<1.2)backs++;n.negate()}
   // The place hit, and the point of the grid to read its light at: as far in front of it as the game reads it.
   H.push(h.point.x+n.x*.42,h.point.y+n.y*.42,h.point.z+n.z*.42,n.x,n.y,n.z);HC.push((ix[h.faceIndex*3]/3|0)*3)}
  hits[i+1]=HC.length;bad[i]=backs>rays*.42?1:0;const k=1/rays;open[i]*=k;
  // Light on a surface facing n is (a + b.n): a is a quarter of the sky seen all round, b leans to where it comes from.
  sky[i*4]=s*k;sky[i*4+1]=lx*k*4/3;sky[i*4+2]=ly*k*4/3;sky[i*4+3]=lz*k*4/3}
 const at=(x,y,z)=>x+dim[0]*(y+dim[1]*z),[nx,ny,nz]=dim,step=[1,nx,nx*ny],cell=dim.map((v,q)=>[size.x,size.y,size.z][q]/v),spot=i=>[min.x+(i%nx+.5)*cell[0],Math.max(.06,min.y+((i/nx|0)%ny+.5)*cell[1]),min.z+((i/step[2]|0)+.5)*cell[2]];
 // Which neighbours a point sees: one bit each along x, y and z.
 const sees=new Uint8Array(N);for(let i=0;i<N;i++){const p=spot(i),c=[i%nx,(i/nx|0)%ny,i/step[2]|0];for(let q=0;q<3;q++){if(c[q]+1>=dim[q])continue;ray.origin.set(...p);ray.direction.set(+(q===0),+(q===1),+(q===2));const h=bvh.raycastFirst(ray,DoubleSide);if(!h||h.distance>cell[q])sees[i]|=1<<q}}
 // Points inside a wall take the mean of their open neighbours, or dark would bleed through.
 const mend=(list,inside)=>{const bad=inside.slice();for(let pass=0;pass<3;pass++){const was=bad.slice();for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=at(x,y,z);if(!was[i])continue;let w=0;const S=list.map(([,k])=>new Float64Array(k));for(const[a,b,c]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const j=at(X,Y,Z);if(was[j])continue;w++;list.forEach(([v,k],l)=>{for(let q=0;q<k;q++)S[l][q]+=v[j*k+q]})}if(!w)continue;list.forEach(([v,k],l)=>{for(let q=0;q<k;q++)v[i*k+q]=S[l][q]/w});bad[i]=0}}};
 // Two parts itself, one part each neighbour it sees: takes the grain of the rays out and keeps the step at a wall.
 const calm=(v,k,times)=>{for(let t=0;t<times;t++){const was=v.slice();for(let i=0;i<N;i++){if(bad[i])continue;let w=2;const S=new Float64Array(k);for(let q=0;q<k;q++)S[q]=was[i*k+q]*2;const c=[i%nx,(i/nx|0)%ny,i/step[2]|0];for(let q=0;q<3;q++)for(const way of[1,-1]){const j=i+way*step[q];if(way>0?!(sees[i]&1<<q):c[q]===0||!(sees[j]&1<<q))continue;if(bad[j])continue;w++;for(let e=0;e<k;e++)S[e]+=was[j*k+e]}for(let e=0;e<k;e++)v[i*k+e]=S[e]/w}}};
 // Light straight from the lamps: each is asked for at three points of its height, past whatever stands between. A surface
 // turned to it gets all, one turned away none; half is stored.
 const lamp=new Float32Array(N),shades=lampsOf(E);if(shades.length)for(let i=0;i<N;i++){if(bad[i])continue;const p=spot(i);for(const[d,l]of shades.map(l=>[Math.hypot(l[0]-p[0],l[1]-p[1],l[2]-p[2]),l]).filter(q=>q[0]<LAMP_REACH).sort((a,b)=>a[0]-b[0]).slice(0,LAMPS)){let seen=0;for(const up of d<4?[-.12,0,.12]:[0]){const g=[l[0]-p[0],l[1]+up-p[1],l[2]-p[2]],r=Math.hypot(...g)||1e-6;ray.origin.set(...p);ray.direction.set(g[0]/r,g[1]/r,g[2]/r);const h=bvh.raycastFirst(ray,DoubleSide);if(!h||h.distance>r-.14)seen++}lamp[i]+=seen/(d<4?3:1)*.5*l[3]/Math.max(d*d,.16)}}
 mend([[sky,4],[lamp,1]],bad);
 // What each hit reads: eight points and how much of each, worked out once; and the daylight on it, which does not change.
 const n1=HC.length,from=new Int32Array(n1),part3=new Float32Array(n1*3),day=new Float32Array(n1),far=[1,step[1],step[2]],read=(v,k,h,q)=>{const a=part3[h*3],b=part3[h*3+1],c=part3[h*3+2],i=from[h],o=(x,y,z)=>v[(i+x+y*far[1]+z*far[2])*k+q];return((o(0,0,0)*(1-a)+o(1,0,0)*a)*(1-b)+(o(0,1,0)*(1-a)+o(1,1,0)*a)*b)*(1-c)+((o(0,0,1)*(1-a)+o(1,0,1)*a)*(1-b)+(o(0,1,1)*(1-a)+o(1,1,1)*a)*b)*c};
 for(let h=0;h<n1;h++){let i=0;for(let a=0;a<3;a++){const t=Math.min(dim[a]-1,Math.max(0,(H[h*6+a]-[min.x,min.y,min.z][a])/cell[a]-.5)),o=Math.min(Math.floor(t),dim[a]-2);i+=o*far[a];part3[h*3+a]=t-o}from[h]=i;day[h]=Math.max(0,Math.min(1,read(sky,4,h,0)+read(sky,4,h,1)*H[h*6+3]+read(sky,4,h,2)*H[h*6+4]+read(sky,4,h,3)*H[h*6+5]))}
 const straight=lamp.slice(),next=new Float32Array(N*3),glow=new Float32Array(N);
 for(let pass=0;pass<BOUNCES;pass++){for(let i=0;i<N;i++){let r=0,g=0,b=0,l=0;if(!bad[i])for(let h=hits[i];h<hits[i+1];h++){const a=HC[h],e=day[h];r+=C[a]*(e+read(bounce,3,h,0));g+=C[a+1]*(e+read(bounce,3,h,1));b+=C[a+2]*(e+read(bounce,3,h,2));l+=(C[a]*.5+C[a+1]*.4+C[a+2]*.1)*read(lamp,1,h,0)}
   next[i*3]=r/rays+GROUND[0]*open[i];next[i*3+1]=g/rays+GROUND[1]*open[i];next[i*3+2]=b/rays+GROUND[2]*open[i];glow[i]=straight[i]+l/rays}
  bounce.set(next);lamp.set(glow);mend([[bounce,3],[lamp,1]],bad);calm(bounce,3,1);calm(lamp,1,1)}
 const out=Buffer.alloc(36+N*8);out.write('LMR2',0,'latin1');dim.forEach((v,q)=>out.writeUInt16LE(v,4+q*2));[min.x,min.y,min.z,size.x,size.y,size.z].forEach((v,q)=>out.writeFloatLE(v,12+q*4));const b8=v=>Math.max(0,Math.min(255,Math.round(v*255)));
 for(let i=0;i<N;i++){out[36+i*8]=b8(sky[i*4]);for(let q=1;q<4;q++)out[36+i*8+q]=b8(sky[i*4+q]*.5+.5);for(let q=0;q<3;q++)out[36+i*8+4+q]=b8(bounce[i*3+q]);out[36+i*8+7]=b8(Math.sqrt(lamp[i]))}
 return{file:out,points:N,lamps:shades.length};
}
if(!isMainThread)parentPort.on('message',({from,to,estate})=>{const t=Date.now(),b=readFileSync(from),r=bake(readTriangles(b),RAYS,estate?roomsBox(b):null);writeFileSync(to,r.file);parentPort.postMessage({to,points:r.points,ms:Date.now()-t})});
export async function buildRoomLight(){
 const self=readFileSync(here),jobs=[];let kept=0;const stamps=join(root,'room-light.json'),old=existsSync(stamps)?JSON.parse(readFileSync(stamps,'utf8')):{},now={};
 for(const f of FOLDERS){const dir=join(root,f);if(!existsSync(dir))continue;for(const m of readdirSync(dir)){if(!m.endsWith('.glb')||m.endsWith('-lod1.glb'))continue;const from=join(dir,m),to=from.replace(/\.glb$/,'.light'),key=f+'/'+m;now[key]=createHash('sha256').update(self).update(readFileSync(from)).digest('hex').slice(0,16);if(old[key]===now[key]&&existsSync(to))kept++;else jobs.push({from,to,estate:f==='estates'})}}
 let points=0;const made=jobs.length;await Promise.all(Array.from({length:Math.min(jobs.length,availableParallelism(),8)},()=>new Promise((ok,no)=>{const w=new Worker(here),next=()=>{const j=jobs.shift();if(!j){w.terminate();ok();return}w.postMessage(j)};w.on('message',r=>{points+=r.points;next()});w.on('error',no);next()})));
 mkdirSync(root,{recursive:true});writeFileSync(stamps,JSON.stringify(now,null,1)+'\n');return{made,kept,points};
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(await buildRoomLight());
