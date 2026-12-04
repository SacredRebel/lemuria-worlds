// copied from playground-app@53bf145996a7ff2b6dd6574c32231d8b2b1644ac (src/lib/playground/higher-self-dress.mjs); accessories made optional
// Higher Self wardrobe and jewellery pass for the animated stock human GLB (no network, no personal data).
// Swaps the body colour texture for the linen texture pass, tunes skin/textile roughness, and fits the
// original Lemuria pendant (on a generated cord) and cuff to the rig as bone-parented rigid accessories.
import {readPilotGlb,higherSelfClipNames} from '../../src/avatar-pack/avatar-pilot.mjs';

const ID=[0,0,0,1];
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const norm=q=>{const l=Math.hypot(...q);return q.map(x=>x/l)};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const vec=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3);
const align=n=>(n+3)&~3;
const r6=x=>Math.round(x*1e6)/1e6;
// column-major 4x4 helpers (glTF layout)
const mmul=(a,b)=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const compose=(t,q,s)=>{const [x,y,z,w]=q,m=[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,t[0],t[1],t[2],1];for(let i=0;i<3;i++)m[i]*=s,m[4+i]*=s,m[8+i]*=s;return m};
function decompose(m){const sx=Math.hypot(m[0],m[1],m[2]),sy=Math.hypot(m[4],m[5],m[6]),sz=Math.hypot(m[8],m[9],m[10]);if(Math.abs(sx-sy)>1e-4*sx||Math.abs(sx-sz)>1e-4*sx)throw Error('Non-uniform joint scale');
 const r=[m[0]/sx,m[1]/sx,m[2]/sx,m[4]/sy,m[5]/sy,m[6]/sy,m[8]/sz,m[9]/sz,m[10]/sz],tr=r[0]+r[4]+r[8];let q;
 if(tr>0){const S=Math.sqrt(tr+1)*2;q=[(r[5]-r[7])/S,(r[6]-r[2])/S,(r[1]-r[3])/S,S/4]}else if(r[0]>r[4]&&r[0]>r[8]){const S=Math.sqrt(1+r[0]-r[4]-r[8])*2;q=[S/4,(r[3]+r[1])/S,(r[6]+r[2])/S,(r[5]-r[7])/S]}else if(r[4]>r[8]){const S=Math.sqrt(1+r[4]-r[0]-r[8])*2;q=[(r[3]+r[1])/S,S/4,(r[7]+r[5])/S,(r[6]-r[2])/S]}else{const S=Math.sqrt(1+r[8]-r[0]-r[4])*2;q=[(r[6]+r[2])/S,(r[7]+r[5])/S,S/4,(r[1]-r[3])/S]}
 q=norm(q);if(q[3]<0)q=q.map(x=>-x);return {translation:[m[12],m[13],m[14]].map(r6),rotation:q.map(r6),scale:[sx,sx,sx].map(r6)}}
const fromTo=(a,b)=>{const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return d>1-1e-9?ID:norm([...c,1+d])};
export const higherSelfVariants={masculine:{stock:'aarav',label:'Higher Self · masculine'},feminine:{stock:'ananya',label:'Higher Self · feminine'}};

function readGlb(bytes){
 const b=new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.length)throw Error('Invalid accessory GLB');
 const j=v.getUint32(12,true);const doc=JSON.parse(new TextDecoder().decode(b.subarray(20,20+j)));const p=20+j;
 return {doc,bin:b.slice(p+8,p+8+doc.buffers[0].byteLength)};
}
function floats(doc,bin,i){const a=doc.accessors[i],bv=doc.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];if(a.componentType!==5126||(bv.byteStride&&bv.byteStride!==4*n))throw Error('Unsupported vertex layout');return new Float32Array(bin.buffer.slice(bin.byteOffset+(bv.byteOffset??0)+(a.byteOffset??0),bin.byteOffset+(bv.byteOffset??0)+(a.byteOffset??0)+a.count*n*4))}

export function dressHigherSelf(pilotBytes,{bodyColorPng,pendant,cuff}){
 const {doc:d,bin}=readPilotGlb(pilotBytes);
 if(d.animations?.map(a=>a.name).join()!==higherSelfClipNames.join())throw Error('Expected Higher Self motion clips');
 if(d.asset?.extras?.higherSelf)throw Error('Already dressed');
 const png=new Uint8Array(bodyColorPng);
 if(png.length<64||png[0]!==0x89||png[1]!==0x50||png[2]!==0x4e||png[3]!==0x47)throw Error('Linen texture must be PNG');
 const body=d.materials.findIndex(m=>/_body$/.test(m.name)),head=d.materials.findIndex(m=>/_head$/.test(m.name));
 if(body<0||head<0)throw Error('Stock materials missing');
 const bodyImage=d.textures[d.materials[body].pbrMetallicRoughness.baseColorTexture.index].source;
 // Compact buffer: drop the replaced texture bytes, keep every other view byte-for-byte.
 const chunks=[],remap=new Map();let offset=0;
 const push=bytes=>{const at=offset;chunks.push(bytes);offset+=bytes.length;const pad=align(offset)-offset;if(pad){chunks.push(new Uint8Array(pad));offset+=pad}return at};
 const views=[];
 d.bufferViews.forEach((bv,i)=>{if(i===d.images[bodyImage].bufferView)return;const s=bv.byteOffset??0;remap.set(i,views.push({...bv,byteOffset:push(bin.subarray(s,s+bv.byteLength))})-1)});
 d.bufferViews=views;
 for(const a of d.accessors){if(a.bufferView!==undefined)a.bufferView=remap.get(a.bufferView);if(a.sparse){a.sparse.indices.bufferView=remap.get(a.sparse.indices.bufferView);a.sparse.values.bufferView=remap.get(a.sparse.values.bufferView)}}
 if(d.accessors.some(a=>(a.bufferView===undefined&&!a.sparse)||(a.sparse&&(a.sparse.indices.bufferView===undefined||a.sparse.values.bufferView===undefined))))throw Error('Buffer view remap failed');
 d.images.forEach((im,i)=>{if(i!==bodyImage)im.bufferView=remap.get(im.bufferView)});
 const view=(bytes,target)=>d.bufferViews.push({buffer:0,byteOffset:push(bytes),byteLength:bytes.length,...(target?{target}:{})})-1;
 d.images[bodyImage]={name:'higher_self_linen_color',mimeType:'image/png',bufferView:view(png)};
 d.materials[body]={...d.materials[body],name:d.materials[body].name+'_linen',pbrMetallicRoughness:{...d.materials[body].pbrMetallicRoughness,metallicFactor:0,roughnessFactor:0.9}};
 d.materials[head]={...d.materials[head],pbrMetallicRoughness:{...d.materials[head].pbrMetallicRoughness,metallicFactor:0,roughnessFactor:0.62}};

 // Bind-space rig for fitting: accessories are placed where the skinned surface is, then expressed
 // in joint space through the inverse bind matrix so they follow every animation clip.
 const index=Object.fromEntries(d.nodes.map((n,i)=>[n.name,i]));
 const skin=d.skins[0];
 const attach=(joint,world)=>decompose(mmul(ibm(joint),world));
 // Body surface samples (bind space, metres) from the body primitive.
 const prim=d.meshes[0].primitives.find(p=>p.material===body); const binNow=()=>{const out=new Uint8Array(offset);let at=0;for(const c of chunks){out.set(c,at);at+=c.length}return out};
 const binData=binNow(),positions=floats(d,binData,prim.attributes.POSITION),ibms=floats(d,binData,skin.inverseBindMatrices);
 const ibm=joint=>{const j=skin.joints.indexOf(index[joint]);if(j<0)throw Error('Joint '+joint+' missing');return Array.from(ibms.subarray(j*16,j*16+16))};
 const invAffine=m=>{const s2=m[0]*m[0]+m[1]*m[1]+m[2]*m[2],r=[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1].map((x,i)=>i===15?1:x/s2);const t=[m[12],m[13],m[14]];r[12]=-(r[0]*t[0]+r[4]*t[1]+r[8]*t[2]);r[13]=-(r[1]*t[0]+r[5]*t[1]+r[9]*t[2]);r[14]=-(r[2]*t[0]+r[6]*t[1]+r[10]*t[2]);return r};
 const bindPos=joint=>{const m=invAffine(ibm(joint));return [m[12],m[13],m[14]]};
 const headPrim=d.meshes[0].primitives.find(p=>p.material===head),headPositions=floats(d,binData,headPrim.attributes.POSITION),skinPositions=Float32Array.from([...positions,...headPositions]);
 const surface=(y,band,pred)=>{let best=null;for(let i=0;i<positions.length;i+=3){const x=positions[i],yy=positions[i+1],z=positions[i+2];if(Math.abs(yy-y)<band&&pred(x,z)&&(!best||pred.score(x,z)>pred.score(best[0],best[2])))best=[x,yy,z]}if(!best)throw Error('Surface sample failed');return best};
 const front=(x0,y,band=.012)=>{const pred=(x,z)=>Math.abs(x-x0)<.02&&z>0;pred.score=(x,z)=>z;return surface(y,band,pred)[2]};
 const neck=bindPos('Neck'),chest=bindPos('Spine2');
 const pendantY=neck[1]-0.15,pendantZ=front(0,pendantY)+0.007;
 const accessoryMaterial=m=>d.materials.push({...m,name:'Lemuria champagne gold',extras:{source:'public/assets/avatars/lemuria accessory generator v1'}})-1;
 function importMesh(bytes,name){
  const {doc:a,bin:ab}=readGlb(bytes),p=a.meshes[0].primitives[0],mat=accessoryMaterial(a.materials[p.material]);
  const copy=i=>{const x=a.accessors[i],bv=a.bufferViews[x.bufferView];const s=(bv.byteOffset??0);return d.accessors.push({...x,bufferView:view(ab.slice(s,s+bv.byteLength),bv.target),byteOffset:x.byteOffset})-1};
  const attributes=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,copy(i)]));
  const mesh=d.meshes.push({name,primitives:[{attributes,indices:copy(p.indices),material:mat}]})-1;
  const pos=floats(a,ab,p.attributes.POSITION);let inner=Infinity;for(let i=0;i<pos.length;i+=3)inner=Math.min(inner,Math.hypot(pos[i],pos[i+2]));
  return {mesh,inner,material:mat};
 }
 const addNode=(joint,node)=>{const i=d.nodes.push(node)-1;(d.nodes[index[joint]].children??=[]).push(i);return i};
 // Accessories are optional: Lemuria's pendant and cuff wait for the owner's redistribution approval.
 const withAccessories=Boolean(pendant&&cuff);let fit={};
 if(withAccessories){
 const pend=importMesh(pendant,'Lemuria pendant');
 addNode('Spine2',{name:'HigherSelf_Pendant',mesh:pend.mesh,...attach('Spine2',compose([0,pendantY,pendantZ],ID,1.15))});
 // Cord: closed loop resting on the neck base and dipping to the pendant bail; rigid on the upper chest.
 const ringY=neck[1]-0.035,seg=64,sides=6,radius=0.0013,pts=[];
 const ring=[];
 for(let k=0;k<seg;k++){
  const th=k/seg*Math.PI*2,c=Math.cos(th),s=Math.sin(th);
  const dip=Math.max(0,c)**3,y=ringY+(pendantY+0.03-ringY)*dip;
  const src=dip<0.25?headPositions:skinPositions,ys=dip<0.25?Math.max(y,neck[1]-0.01):y;let r=0;for(let i=0;i<src.length;i+=3){const x=src[i],yy=src[i+1],z=src[i+2]-chest[2];if(Math.abs(yy-ys)>0.02||Math.abs(x)>0.16)continue;const along=x*s+z*c,across=Math.abs(x*c-z*s);if(across<0.03&&along>r)r=along}
  ring.push({c,s,y,r});
 }
 // Fill sparse samples from neighbours, then smooth so the cord drapes instead of following every facet.
 if(ring.filter(p=>p.r>0.03).length<seg/2)throw Error('Neck fit failed');
 for(let k=0;k<seg;k++)if(!(ring[k].r>0.03)){let a=1,b=1;while(!(ring[(k-a+seg)%seg].r>0.03))a++;while(!(ring[(k+b)%seg].r>0.03))b++;ring[k].r=(ring[(k-a+seg)%seg].r*b+ring[(k+b)%seg].r*a)/(a+b)}
 const smooth=ring.map((_,k)=>{let t=0;for(let o=-3;o<=3;o++)t=Math.max(t,ring[(k+o+seg)%seg].r*(1-Math.abs(o)*0.02));return t});
 for(let k=0;k<seg;k++){const {c,s,y}=ring[k],r=smooth[k];pts.push([s*(r+0.004),y,chest[2]+c*(r+0.004)])}
 const cp=[],cn=[],ci=[];
 for(let k=0;k<seg;k++){
  const a=pts[(k+seg-1)%seg],b=pts[(k+1)%seg],p=pts[k],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],tl=Math.hypot(...t),T=t.map(x=>x/tl);
  let n=[-T[2]*0,1,0];const dt=n[0]*T[0]+n[1]*T[1]+n[2]*T[2];n=[n[0]-dt*T[0],n[1]-dt*T[1],n[2]-dt*T[2]];const nl=Math.hypot(...n);n=n.map(x=>x/nl);
  const bnm=[T[1]*n[2]-T[2]*n[1],T[2]*n[0]-T[0]*n[2],T[0]*n[1]-T[1]*n[0]];
  for(let j=0;j<sides;j++){const ang=j/sides*Math.PI*2,o=[0,1,2].map(q=>Math.cos(ang)*n[q]+Math.sin(ang)*bnm[q]);cp.push(...p.map((x,q)=>r6(x+radius*o[q])));cn.push(...o.map(r6))}
  for(let j=0;j<sides;j++){const a0=k*sides+j,a1=k*sides+(j+1)%sides,b0=((k+1)%seg)*sides+j,b1=((k+1)%seg)*sides+(j+1)%sides;ci.push(a0,b0,a1,a1,b0,b1)}
 }
 const f32=a=>new Uint8Array(new Float32Array(a).buffer),u16=a=>new Uint8Array(new Uint16Array(a).buffer);
 const mins=[0,1,2].map(q=>Math.min(...cp.filter((_,i)=>i%3===q))),maxs=[0,1,2].map(q=>Math.max(...cp.filter((_,i)=>i%3===q)));
 // Cord vertices are authored in bind space and placed under Spine2 with the inverse joint transform.
 const cordPos=d.accessors.push({bufferView:view(f32(cp),34962),componentType:5126,count:cp.length/3,type:'VEC3',min:mins,max:maxs})-1;
 const cordNrm=d.accessors.push({bufferView:view(f32(cn),34962),componentType:5126,count:cn.length/3,type:'VEC3'})-1;
 const cordIdx=d.accessors.push({bufferView:view(u16(ci),34963),componentType:5123,count:ci.length,type:'SCALAR'})-1;
 const cordMesh=d.meshes.push({name:'Lemuria pendant cord',primitives:[{attributes:{POSITION:cordPos,NORMAL:cordNrm},indices:cordIdx,material:pend.material}]})-1;
 addNode('Spine2',{name:'HigherSelf_PendantCord',mesh:cordMesh,...attach('Spine2',compose([0,0,0],ID,1))});
 // Cuff: sized from the forearm surface just above the left wrist, aligned with the bind-pose forearm axis.
 const elbow=bindPos('LeftForeArm'),wrist=bindPos('LeftHand'),fl=Math.hypot(...wrist.map((x,q)=>x-elbow[q])),axis=wrist.map((x,q)=>(x-elbow[q])/fl),centre=wrist.map((x,q)=>x-axis[q]*0.04),radii=[];let rad=0;
 for(let i=0;i<positions.length;i+=3){const v=[positions[i]-centre[0],positions[i+1]-centre[1],positions[i+2]-centre[2]],along=v[0]*axis[0]+v[1]*axis[1]+v[2]*axis[2];if(Math.abs(along)>0.02)continue;const rr=Math.hypot(v[0]-along*axis[0],v[1]-along*axis[1],v[2]-along*axis[2]);if(rr<0.09)radii.push(rr)}
 // 80th percentile: hug the sleeve hem instead of its widest flare
 radii.sort((x,y)=>x-y);rad=radii[Math.floor(radii.length*0.8)]??0;
 if(!(rad>0.02))throw Error('Wrist fit failed');
 const cuffMesh=importMesh(cuff,'Lemuria cuff'),cuffScale=r6((rad+0.004)/cuffMesh.inner);
 addNode('LeftForeArm',{name:'HigherSelf_Cuff',mesh:cuffMesh.mesh,...attach('LeftForeArm',compose(centre,fromTo([0,1,0],axis),cuffScale))});
 fit={pendantY:r6(pendantY),cuffScale,wristRadius:r6(rad)};
 }
 d.buffers=[{byteLength:offset}];
 d.asset.generator='Lemuria Higher Self dress pass v1';
 d.asset.extras={...d.asset.extras,higherSelf:{version:1,wardrobe:'Linen colour and weave texture pass over stock garment geometry (not new fitted garments)',accessories:withAccessories?['pendant on cord (Spine2)','cuff (LeftForeArm)']:[],motion:higherSelfClipNames,fit}};
 if(d.accessors.length>512||d.nodes.length>256||d.images.length>16)throw Error('Higher Self budget exceeded');
 const json=JSON.stringify(d);if(/[^\x00-\x7f]/.test(json))throw Error('Non-ASCII metadata');
 const data=binNow(),jl=align(json.length),total=28+jl+data.length,out=new Uint8Array(total),v=new DataView(out.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,total,true);v.setUint32(12,jl,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);v.setUint32(20+jl,data.length,true);v.setUint32(24+jl,0x004e4942,true);out.set(data,28+jl);
 return out;
}
