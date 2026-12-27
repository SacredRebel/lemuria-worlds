// Stored light for the inside of every walk-in building: a grid of points, each asking with rays how much sky it sees, from
// which side, and how much light reaches it after bouncing off walls and floors of their real colours. The game multiplies
// today's sky and sun into it, so one small file serves every hour.
//   <model>.light: 'LMR1', three grid sizes (uint16), a spare, box corner and size (6 float32), then per point
//   4 bytes sky (how much, and its lean along x, y, z) and 4 bytes bounced colour. About one point every 0.9 m.
import {mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';import {join,dirname} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {availableParallelism} from 'node:os';import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {BufferAttribute,BufferGeometry,DoubleSide,Matrix4,Quaternion,Ray,Vector3} from 'three';import {MeshBVH} from 'three-mesh-bvh';
const here=fileURLToPath(import.meta.url),root=join(dirname(here),'../../../assets/export/worlds'),FOLDERS=['village','residences','sacred','drawn','resort','resonance','estates'],CELL=.9,RAYS=72,BOUNCES=3;
/** Light passes these, or they are too fine to matter. */
const OPEN=/glass|water|leaf|chaparral|reed|bloom|lavender|lamp|ember/;
export function readTriangles(bytes){
 const b=Buffer.from(bytes),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),P=[],C=[];
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5122:Int16Array,5121:Uint8Array,5120:Int8Array}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset??0)+(a.byteOffset??0),step=v.byteStride??k*T.BYTES_PER_ELEMENT;
  if(step===k*T.BYTES_PER_ELEMENT)return new T(Uint8Array.from(bin.subarray(o,o+a.count*step)).buffer);const out=new T(a.count*k);for(let i=0;i<a.count;i++)out.set(new T(Uint8Array.from(bin.subarray(o+i*step,o+i*step+k*T.BYTES_PER_ELEMENT)).buffer),i*k);return out};
 if(j.nodes?.some(n=>n.scale&&n.mesh!==undefined))return placed(j,read);
 for(const m of j.meshes)for(const p of m.primitives){const mat=j.materials[p.material];if(OPEN.test(mat.name))continue;const pos=read(p.attributes.POSITION),ix=p.indices===undefined?null:read(p.indices),/* a surface with a picture is white here: stand in for pale stone and wood */c=mat.pbrMetallicRoughness?.baseColorTexture?[.5,.45,.38]:mat.pbrMetallicRoughness?.baseColorFactor??[.6,.6,.6,1],count=ix?ix.length:pos.length/3;for(let i=0;i<count;i++){const v=ix?ix[i]:i;P.push(pos[v*3],pos[v*3+1],pos[v*3+2]);if(i%3===0)C.push(c[0],c[1],c[2])}}
 return{P:new Float32Array(P),C:new Float32Array(C)};
}
/** A compact model keeps whole numbers and scales them where they stand, with its colours on the corners. What a walker meets (no material) and the garden's trees are left out. */
function placed(j,read){
 const P=[],C=[],v=new Vector3(),visit=(i,up)=>{const n=j.nodes[i],m=up.clone().multiply(n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation??[0,0,0])),new Quaternion(...(n.rotation??[0,0,0,1])),new Vector3(...(n.scale??[1,1,1]))));if(n.name==='trees')return;
  if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){if(p.material===undefined)continue;const mat=j.materials[p.material];if(OPEN.test(mat.name))continue;const pos=read(p.attributes.POSITION),wide=j.accessors[p.attributes.COLOR_0]?.type==='VEC4'?4:3,own=p.attributes.COLOR_0===undefined?null:read(p.attributes.COLOR_0),most=own instanceof Float32Array?1:own instanceof Uint8Array?255:65535,c=mat.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1],ix=read(p.indices);
   for(let k=0;k<ix.length;k++){const q=ix[k];v.set(pos[q*3],pos[q*3+1],pos[q*3+2]).applyMatrix4(m);P.push(v.x,v.y,v.z);if(k%3===0)for(let e=0;e<3;e++)C.push(c[e]*(own?own[q*wide+e]/most:1))}}
  for(const k of n.children??[])visit(k,m)};
 for(const i of j.scenes[j.scene??0].nodes)visit(i,new Matrix4());return{P:new Float32Array(P),C:new Float32Array(C)};
}
/** The rooms of an estate with 2 m round them: its garden is far wider than the house and needs no points. */
export function roomsBox(bytes){const b=Buffer.from(bytes),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),x=j.nodes.find(n=>n.extras?.rooms)?.extras,l=x?.rooms.filter(r=>r.use!=='terrace'&&r.rect);if(!l?.length)return null;const top=Math.max(...(x.levels??[{y:0}]).map(q=>q.y));
 return{min:[Math.min(...l.map(r=>r.rect.x0))-2,-.3,Math.min(...l.map(r=>r.rect.z0))-2],max:[Math.max(...l.map(r=>r.rect.x1))+2,top+5,Math.max(...l.map(r=>r.rect.z1))+2]}}
const dirs=n=>Array.from({length:n},(_,i)=>{const y=1-(i+.5)*2/n,r=Math.sqrt(1-y*y),a=i*2.399963;return new Vector3(Math.cos(a)*r,y,Math.sin(a)*r)});
export function bake({P,C},rays=RAYS,/** Only this part of the model gets points. */part=null){
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(P,3));g.computeBoundingBox();const bvh=new MeshBVH(g),ix=g.index.array,box=g.boundingBox;if(part){box.min.max(new Vector3(...part.min));box.max.min(new Vector3(...part.max))}const min=box.min.clone().subScalar(.6),size=box.max.clone().addScalar(.6).sub(min);min.y=Math.max(min.y,-.3);
 // three-mesh-bvh reorders triangles through the index, so colours are looked up by first vertex.
 const dim=[size.x,size.y,size.z].map(v=>Math.min(56,Math.max(4,Math.round(v/CELL)))),N=dim[0]*dim[1]*dim[2],sky=new Float32Array(N*4),bounce=new Float32Array(N*3),bad=new Uint8Array(N),D=dirs(rays),ray=new Ray(),n=new Vector3(),d2=new Vector3();
 let seed=7;const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return((seed^seed>>>13)>>>0)/4294967296};
 const GROUND=[.12,.13,.07];
 for(let z=0,i=0;z<dim[2];z++)for(let y=0;y<dim[1];y++)for(let x=0;x<dim[0];x++,i++){
  const ox=min.x+(x+.5)/dim[0]*size.x,oy=Math.max(.06,min.y+(y+.5)/dim[1]*size.y),oz=min.z+(z+.5)/dim[2]*size.z;let backs=0,s=0,lx=0,ly=0,lz=0;const c=[0,0,0];
  for(const d of D){let px=ox,py=oy,pz=oz,dx=d.x,dy=d.y,dz=d.z;const t=[1,1,1];
   for(let b=0;b<=BOUNCES;b++){ray.origin.set(px,py,pz);ray.direction.set(dx,dy,dz);const h=bvh.raycastFirst(ray,DoubleSide),toGround=dy<-1e-4?-py/dy:Infinity;
    if((!h||h.distance>toGround)&&dy<=0){// open ground: lit by the sky above it
     for(let k=0;k<3;k++)c[k]+=t[k]*GROUND[k];break}
    if(!h){if(b===0){s++;lx+=d.x;ly+=d.y;lz+=d.z}else for(let k=0;k<3;k++)c[k]+=t[k];break}
    n.copy(h.face.normal);if(b===0&&n.x*dx+n.y*dy+n.z*dz>0&&h.distance<1.2)backs++;if(n.x*dx+n.y*dy+n.z*dz>0)n.negate();
    const a=(ix[h.faceIndex*3]/3|0)*3;for(let k=0;k<3;k++)t[k]*=C[a+k];
    px=h.point.x+n.x*.004;py=h.point.y+n.y*.004;pz=h.point.z+n.z*.004;const u=rnd()*6.2832,v=rnd()*2-1,r=Math.sqrt(1-v*v);d2.set(Math.cos(u)*r+n.x,Math.sin(u)*r+n.y,v+n.z).normalize();dx=d2.x;dy=d2.y;dz=d2.z}
  }
  bad[i]=backs>rays*.42?1:0;const k=1/rays;
  // Light on a surface facing n is (a + b.n): a is a quarter of the sky seen all round, b leans to where it comes from.
  sky[i*4]=s*k;sky[i*4+1]=lx*k*4/3;sky[i*4+2]=ly*k*4/3;sky[i*4+3]=lz*k*4/3;for(let q=0;q<3;q++)bounce[i*3+q]=c[q]*k}
 // Points inside a wall take the mean of their open neighbours, or dark would bleed through.
 const at=(x,y,z)=>x+dim[0]*(y+dim[1]*z);for(let pass=0;pass<3;pass++){const was=bad.slice();for(let z=0;z<dim[2];z++)for(let y=0;y<dim[1];y++)for(let x=0;x<dim[0];x++){const i=at(x,y,z);if(!was[i])continue;let w=0;const S=[0,0,0,0],B=[0,0,0];for(const[a,b,c]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=dim[0]||Y>=dim[1]||Z>=dim[2])continue;const j=at(X,Y,Z);if(was[j])continue;w++;for(let q=0;q<4;q++)S[q]+=sky[j*4+q];for(let q=0;q<3;q++)B[q]+=bounce[j*3+q]}if(!w)continue;for(let q=0;q<4;q++)sky[i*4+q]=S[q]/w;for(let q=0;q<3;q++)bounce[i*3+q]=B[q]/w;bad[i]=0}}
 const out=Buffer.alloc(36+N*8);out.write('LMR1',0,'latin1');dim.forEach((v,q)=>out.writeUInt16LE(v,4+q*2));[min.x,min.y,min.z,size.x,size.y,size.z].forEach((v,q)=>out.writeFloatLE(v,12+q*4));const b8=v=>Math.max(0,Math.min(255,Math.round(v*255)));
 for(let i=0;i<N;i++){out[36+i*8]=b8(sky[i*4]);for(let q=1;q<4;q++)out[36+i*8+q]=b8(sky[i*4+q]*.5+.5);for(let q=0;q<3;q++)out[36+i*8+4+q]=b8(bounce[i*3+q]);out[36+i*8+7]=255}
 return{file:out,points:N};
}
if(!isMainThread)parentPort.on('message',({from,to,estate})=>{const t=Date.now(),b=readFileSync(from),r=bake(readTriangles(b),RAYS,estate?roomsBox(b):null);writeFileSync(to,r.file);parentPort.postMessage({to,points:r.points,ms:Date.now()-t})});
export async function buildRoomLight(){
 const self=readFileSync(here),jobs=[];let kept=0;const stamps=join(root,'room-light.json'),old=existsSync(stamps)?JSON.parse(readFileSync(stamps,'utf8')):{},now={};
 for(const f of FOLDERS){const dir=join(root,f);if(!existsSync(dir))continue;for(const m of readdirSync(dir)){if(!m.endsWith('.glb')||m.endsWith('-lod1.glb'))continue;const from=join(dir,m),to=from.replace(/\.glb$/,'.light'),key=f+'/'+m;now[key]=createHash('sha256').update(self).update(readFileSync(from)).digest('hex').slice(0,16);if(old[key]===now[key]&&existsSync(to))kept++;else jobs.push({from,to,estate:f==='estates'})}}
 let points=0;const made=jobs.length;await Promise.all(Array.from({length:Math.min(jobs.length,availableParallelism(),8)},()=>new Promise((ok,no)=>{const w=new Worker(here),next=()=>{const j=jobs.shift();if(!j){w.terminate();ok();return}w.postMessage(j)};w.on('message',r=>{points+=r.points;next()});w.on('error',no);next()})));
 mkdirSync(root,{recursive:true});writeFileSync(stamps,JSON.stringify(now,null,1)+'\n');return{made,kept,points};
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(await buildRoomLight());
