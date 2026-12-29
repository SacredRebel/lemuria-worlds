// Flying on a dragon, a Pegasus, a unicorn and a giant eagle, on the player's own person. Opened by /avatar?fly (&beast=id). Opened by its own address for now.
// Dragon and eagle with their moves: Mesh2Motion, CC0. Horse: our own (kit/horse.ts), with wings.ts or a horn.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {AnimationMixer,BackSide,BufferAttribute,BufferGeometry,CanvasTexture,Color,ConeGeometry,DoubleSide,Group,InstancedMesh,LoopOnce,Matrix4,Mesh,MeshBasicMaterial,MeshStandardMaterial,Object3D,PerspectiveCamera,Points,PointsMaterial,SkinnedMesh,SRGBColorSpace,Texture,Vector3,type AnimationAction} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {Horse,HORSE_FILE} from '../worlds/living-earth/kit/horse';
// @ts-ignore the kit's own files have no types of their own
import {AT} from '../movement/bones.mjs';
import {PersonBody} from './person-body';
import type {PersonLook} from './people';
import {BEASTS,floor,fly,ISLES,RINGS,start,through,type Beast,type Flight,type Push} from './sky';
import {Wings} from './wings';

const loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
type Mount={root:Object3D;/** Where the rider's feet-origin sits, on the beast. */seat:(out:Matrix4)=>void;mouth:(p:Vector3,d:Vector3)=>void;update:(f:Flight,b:Beast,dt:number,act:boolean)=>void;hold?:(h:Vector3[])=>void;dispose:()=>void};

/** A beast with its own skeleton and clips. */
async function wild(kind:'dragon'|'eagle'):Promise<Mount>{
 const bird=kind==='eagle',names=bird?['idle','walk','take-off','flap','glide','land']:['idle','walk','take-off','fly-flap','fly-glide','land','fire-breath'],from=bird?'bird':'dragon',size=bird?1.9:1.75;
 const[model,...clips]=await Promise.all([loader().loadAsync(`/assets/beasts/${kind}.glb`),...names.map(n=>loader().loadAsync(`/assets/moves/animals/${from}-${n}.glb`))]),root=new Group(),body=model.scene;body.scale.setScalar(size);root.add(body);
 body.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.frustumCulled=false;const m=o.material as MeshStandardMaterial;if(m.map){const old=m.map;/* brown wings for the eagle, more light in the dragon's scales */m.map=repaint(old,(r,g,b)=>bird?g<r*.45?[r*.62+.05,r*.42+.035,r*.26+.02]:[r,g,b]:[Math.pow(r,.68),Math.pow(g,.72)*.95,Math.pow(b,.68)]);old.dispose()}}});const mixer=new AnimationMixer(body),acts=new Map<string,AnimationAction>(names.map((n,i)=>[n.replace('fly-',''),mixer.clipAction(clips[i].animations[0])])),w=new Map<string,number>();for(const[n,a]of acts){a.play();a.setEffectiveWeight(0);w.set(n,n==='idle'?1:0)}
 const back=body.getObjectByName('spine_1')!,head=body.getObjectByName('head')!,tip=body.getObjectByName('mouth_upper_tip')??head,inv=new Matrix4(),p=new Vector3(),sole=new Vector3();const feet:Object3D[]=[];body.traverse(o=>{if(/toes/i.test(o.name))feet.push(o)});let once:{n:string;t:number}|null=null,mode='ground',up=0;
 body.updateMatrixWorld(true);const restBack=back.getWorldPosition(p).y+.4;
 return{root,update(f,b,dt,act){
   if(f.mode!==mode){mode=f.mode;once={n:mode==='air'?'take-off':'land',t:0};acts.get(once.n)!.time=mode==='air'?0:acts.get('land')!.getClip().duration*.45}
   if(act&&!once&&acts.has('fire-breath')){once={n:'fire-breath',t:0};acts.get('fire-breath')!.time=0}
   if(once){once.t+=dt;const a=acts.get(once.n)!,long=a.getClip().duration;if(a.time>=long-.25||once.n==='take-off'&&once.t>.7)once=null}
   const fire=once?.n==='fire-breath',goal:Record<string,number>={};if(once&&!(fire&&mode==='air'))goal[once.n]=1;else if(mode==='ground'){const k=Math.min(1,f.v/.8);goal.walk=k;goal.idle=1-k}else{goal.flap=Math.min(1,f.beat*1.5);goal.glide=1-goal.flap}
   if(fire&&mode==='air')once!.t>1.2&&(once=null);
   for(const[n,a]of acts){const g=goal[n]??0,k=w.get(n)!+(g-w.get(n)!)*(1-Math.exp(-dt*(once?9:5)));w.set(n,k);a.setEffectiveWeight(k);a.setEffectiveTimeScale(n==='flap'?.75+f.beat*.7:n==='walk'?Math.max(.4,f.v/b.trot):1);if(['take-off','land','fire-breath'].includes(n)){a.setLoop(LoopOnce,1);a.clampWhenFinished=true;a.paused=false;a.enabled=true}}
   // the clips carry the body off its place: it is held where it stands, on the ground by its lowest foot, in the air by its back
   mixer.update(dt);body.position.set(0,0,0);root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();back.getWorldPosition(p).applyMatrix4(inv);let low=Infinity;for(const o of feet)low=Math.min(low,o.getWorldPosition(sole).applyMatrix4(inv).y);const lift=mode==='air'?restBack-p.y:-low;up+=(lift-up)*(1-Math.exp(-dt*7));body.position.set(-p.x,up,-p.z)},
  seat(out){root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();back.getWorldPosition(p).applyMatrix4(inv);out.makeTranslation(0,p.y+(bird?.1:.16)-.86,p.z+(bird?.1:.15))},
  mouth(o,d){tip.getWorldPosition(o);head.getWorldPosition(p);d.copy(o).sub(p).normalize()},
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(body);body.traverse(o=>{if(o instanceof SkinnedMesh)o.skeleton.dispose();if(o instanceof Mesh){o.geometry.dispose();(o.material as MeshStandardMaterial).map?.dispose();(o.material as MeshStandardMaterial).dispose()}})}};
}
/** The model's own picture with its colours changed, point by point: every hair and shade of it stays. */
function repaint(map:Texture,to:(r:number,g:number,b:number)=>readonly[number,number,number]){const im=map.image as ImageBitmap,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d')!;g.drawImage(im,0,0);const px=g.getImageData(0,0,c.width,c.height),d=px.data;for(let i=0;i<d.length;i+=4){const o=to(d[i]/255,d[i+1]/255,d[i+2]/255);d[i]=o[0]*255;d[i+1]=o[1]*255;d[i+2]=o[2]*255}g.putImageData(px,0,0);const t=new CanvasTexture(c);t.flipY=map.flipY;t.colorSpace=SRGBColorSpace;t.wrapS=map.wrapS;t.wrapT=map.wrapT;t.anisotropy=4;return t}
const white=(tint:readonly number[])=>(r:number,g:number,b:number)=>{const k=.66+.36*Math.pow(Math.max(r,g,b),.5);return[k*tint[0],k*tint[1],k*tint[2]] as const};
/** Mane and tail, the darkest part of the horse's second mesh. */
function hair(m:Mesh,unicorn:boolean){const g=m.geometry=m.geometry.clone(),c=g.attributes.color,p=g.attributes.position,out=new Float32Array(c.count*3),k=new Color(),bow=['#f7b6d8','#c9a7f2','#9fc6fb','#a5ecd9'].map(x=>new Color(x));
 for(let i=0;i<c.count;i++){k.setRGB(c.getX(i),c.getY(i),c.getZ(i));const l=k.r+k.g+k.b;if(l<.065){const shade=.72+l*4.3;if(unicorn){const u=Math.abs(p.getZ(i)*1.5+p.getY(i)*2.2)%4,a=Math.floor(u);k.lerpColors(bow[a],bow[(a+1)%4],u-a)}else k.set('#f4ecdc');k.multiplyScalar(shade)}out.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new BufferAttribute(out,3));return g}
async function horse(kind:'pegasus'|'unicorn'):Promise<Mount>{
 const gltf=await loader().loadAsync(HORSE_FILE),h=new Horse(gltf,[],true),root=new Group();root.add(h.root);const own:{dispose:()=>void}[]=[];
 h.body.traverse(o=>{if(o instanceof Mesh&&(o.material as MeshStandardMaterial).name==='Coat'){const m=(o.material as MeshStandardMaterial).clone();if(m.map){m.map=repaint(m.map,white(kind==='unicorn'?[1,.96,.99]:[1,.99,.97]));own.push(m.map)}m.color.set('#ffffff');o.material=m;own.push(m)}else if(o instanceof Mesh&&(o.material as MeshStandardMaterial).name==='Tack')own.push(hair(o,kind==='unicorn'))});
 const wings=kind==='pegasus'?new Wings():null,back=h.body.getObjectByName('Spine2')??h.body.getObjectByName('Spine1')!,head=h.body.getObjectByName('Head')!,inv=new Matrix4(),p=new Vector3();root.updateMatrixWorld(true);
 if(wings){root.add(wings.root);own.push(wings)}
 const horn=new Group();if(kind==='unicorn'){const m=new MeshStandardMaterial({color:'#ffe9b0',emissive:'#ffcf6a',emissiveIntensity:.55,roughness:.3,metalness:.5}),g=new ConeGeometry(.032,.44,7,12);
  // a twisted horn
  const a=g.attributes.position as BufferAttribute;for(let i=0;i<a.count;i++){const y=a.getY(i),t=y*11,x=a.getX(i),z=a.getZ(i);a.setXYZ(i,x*Math.cos(t)-z*Math.sin(t),y,x*Math.sin(t)+z*Math.cos(t))}g.computeVertexNormals();const c=new Mesh(g,m);c.position.y=.2;horn.add(c);own.push(g,m);horn.position.set(0,2.02,1.13).applyMatrix4(new Matrix4());horn.rotation.x=.72;root.add(horn);root.updateMatrixWorld(true);head.attach(horn)}
 let far=0,lift=0;const seatZ=.02;
 return{root,update(f,_,dt){h.root.position.y+=((f.mode==='air'?lift:0)-h.root.position.y)*Math.min(1,dt*12);if(f.mode==='ground')h.move(f.v*dt,f.v,dt);else{far=kind==='unicorn'?Math.min(9.5,Math.max(6,f.v*.6)):6.4+f.beat*1.5;h.move(far*dt*(kind==='unicorn'?1:.55),far,dt)}
   lift=wings?.move(f.mode==='air'?1:0,f.mode==='air'?Math.max(.12,f.beat):0,dt)??0;
   if(wings){root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();back.getWorldPosition(p).applyMatrix4(inv);wings.root.position.set(0,p.y+.1,p.z+.12)}},
  seat(out){out.makeTranslation(0,.77+h.bob+h.root.position.y,seatZ)},mouth(o,d){(kind==='unicorn'?horn:head).getWorldPosition(o);d.set(0,0,1).applyQuaternion(root.quaternion);if(kind==='unicorn'){horn.localToWorld(o.set(0,.42,0))}},hold:hands=>h.hold(hands),
  dispose(){h.dispose();for(const o of own)o.dispose();gltf.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();(o.material as MeshStandardMaterial).map?.dispose();(o.material as MeshStandardMaterial).dispose()}})}};
}
export const mountOf=(id:string)=>id==='dragon'||id==='eagle'?wild(id):horse(id as 'pegasus'|'unicorn');

const N=380;
/** Fire, or starlight: one cloud of points. */
class Breath{
 readonly points:Points;private at=new Float32Array(N*3);private col=new Float32Array(N*4);private v=new Float32Array(N*3);private life=new Float32Array(N);private next=0;private owed=0;private c=new Color();
 constructor(){const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(this.at,3));g.setAttribute('color',new BufferAttribute(this.col,4));const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')!,r=x.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);this.points=new Points(g,new PointsMaterial({size:1.5,map:new CanvasTexture(c),vertexColors:true,transparent:true,depthWrite:false}));this.points.frustumCulled=false;this.points.visible=false}
 step(dt:number,on:boolean,p:Vector3,d:Vector3,speed:number,fire:boolean){
  this.owed+=on?dt*(fire?300:55):0;(this.points.material as PointsMaterial).size=fire?1.5:.42;while(this.owed>=1){this.owed--;const i=this.next=(this.next+1)%N,s=fire?.16:.9,k=fire?18:3;for(let a=0;a<3;a++){const e=d.getComponent(a);this.at[i*3+a]=p.getComponent(a)+e*.2;this.v[i*3+a]=(e+(Math.random()-.5)*2*s)*k*(.75+Math.random()*.5)+e*speed}this.life[i]=1}
  let any=false;for(let i=0;i<N;i++){if(this.life[i]<=0)continue;any=true;this.life[i]-=dt*(fire?1.25:.8);const l=Math.max(0,this.life[i]);for(let a=0;a<3;a++)this.at[i*3+a]+=this.v[i*3+a]*dt;this.v[i*3+1]+=dt*(fire?5:-2);if(fire)this.c.setRGB(.35+l*.65,.015+l*l*.42,l*l*l*l*l*.12);else this.c.setHSL(i/N,.8,.72);this.col.set([this.c.r,this.c.g,this.c.b,fire?Math.min(1,l*1.5):l],i*4)}
  this.points.visible=any;const g=this.points.geometry;g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true}
 dispose(){this.points.geometry.dispose();(this.points.material as PointsMaterial).map?.dispose();(this.points.material as PointsMaterial).dispose()}
}
const T=70,BOW=['#ff6b6b','#ffb35c','#ffe66b','#7be08a','#66c7f2','#9d8bf0'];
/** The rainbow under the unicorn's hooves. */
class Rainbow{
 readonly mesh:Mesh;private pts:{p:Vector3;s:Vector3;t:number}[]=[];private g=new BufferGeometry();private at=new Float32Array(T*7*3);private al=new Float32Array(T*7*4);
 constructor(){const ix:number[]=[];for(let i=0;i<T-1;i++)for(let k=0;k<6;k++){const a=i*7+k;ix.push(a,a+7,a+1,a+1,a+7,a+8)}this.g.setIndex(ix);this.g.setAttribute('position',new BufferAttribute(this.at,3));this.g.setAttribute('color',new BufferAttribute(this.al,4));this.mesh=new Mesh(this.g,new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false}));this.mesh.frustumCulled=false}
 step(dt:number,on:boolean,p:Vector3,side:Vector3){
  for(const q of this.pts)q.t+=dt;this.pts=this.pts.filter(q=>q.t<2.6);const last=this.pts.at(-1);if(on&&(!last||last.p.distanceTo(p)>.8)){this.pts.push({p:p.clone(),s:side.clone(),t:0});if(this.pts.length>T-1)this.pts.shift()}
  const n=this.pts.length,c=new Color();for(let i=0;i<T;i++){const q=i<n?this.pts[i]:{p,s:side,t:on?0:9},a=Math.max(0,1-q.t/2.6)*.85*Math.min(1,i/6);for(let k=0;k<7;k++){const j=i*7+k,u=(k/6-.5)*1.7;this.at[j*3]=q.p.x+q.s.x*u;this.at[j*3+1]=q.p.y+q.s.y*u-.02;this.at[j*3+2]=q.p.z+q.s.z*u;c.set(BOW[Math.min(5,k)]);this.al.set([c.r,c.g,c.b,a],j*4)}}
  this.mesh.visible=n>1;this.g.attributes.position.needsUpdate=true;this.g.attributes.color.needsUpdate=true}
 dispose(){this.g.dispose();(this.mesh.material as MeshBasicMaterial).dispose()}
}
/** The islands, the sea, the clouds and the rings. */
function Land({rings}:{rings:MutableRefObject<Set<number>>}){
 const g=useMemo(()=>{const root=new Group(),grass=new MeshStandardMaterial({color:'#7fa35a',roughness:1}),rock=new MeshStandardMaterial({color:'#8d7c68',roughness:1,flatShading:true}),leaf=new MeshStandardMaterial({color:'#4e7d48',roughness:1,flatShading:true}),bark=new MeshStandardMaterial({color:'#6d4c33'}),r=(n:number)=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
  const trees:[number,number,number,number][]=[];for(const[n,i]of ISLES.entries()){const S=48,K=12,at:number[]=[],ix:number[]=[];for(let a=0;a<=K;a++)for(let s=0;s<S;s++){const d=a/K*i.r,t=s/S*Math.PI*2,x=i.x+Math.cos(t)*d,z=i.z+Math.sin(t)*d;at.push(x,a===K?i.y-.05:floor(x,z)??i.y,z)}for(let a=0;a<K;a++)for(let s=0;s<S;s++){const A=a*S+s,B=a*S+(s+1)%S;ix.push(A,B,A+S,B,B+S,A+S)}const land=new BufferGeometry();land.setAttribute('position',new BufferAttribute(new Float32Array(at),3));land.setIndex(ix);land.computeVertexNormals();const top=new Mesh(land,grass);top.receiveShadow=true;root.add(top);
   const c=new ConeGeometry(i.r,i.r*1.05,26,6),p=c.attributes.position as BufferAttribute;for(let k=0;k<p.count;k++){const y=p.getY(k),j=y>i.r*.5?1:.8+r(Math.round(p.getX(k)*9)+Math.round(p.getZ(k)*7)+Math.round(y*5)+n)*.35;p.setXYZ(k,p.getX(k)*j,y,p.getZ(k)*j)}c.computeVertexNormals();const under=new Mesh(c,rock);under.rotation.x=Math.PI;under.position.set(i.x,i.y-i.r*.525-.06,i.z);root.add(under);
   for(let k=0;k<(n?9:16);k++){const a=r(n*50+k)*Math.PI*2,d=(.62+r(n*70+k+9)*.3)*i.r;trees.push([i.x+Math.cos(a)*d,i.z+Math.sin(a)*d,.8+r(k+n*9)*.8,n])}}
  const o=new Object3D(),crown=new InstancedMesh(new ConeGeometry(1.5,4.4,7),leaf,trees.length),stem=new InstancedMesh(new ConeGeometry(.24,2.4,6),bark,trees.length);trees.forEach(([x,z,s],k)=>{const y=floor(x,z)!;o.scale.setScalar(s);o.position.set(x,y+3.4*s,z);o.updateMatrix();crown.setMatrixAt(k,o.matrix);o.position.y=y+1.1*s;o.updateMatrix();stem.setMatrixAt(k,o.matrix)});crown.castShadow=true;root.add(crown,stem);
  return root},[]);
 useEffect(()=>()=>{g.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();(o.material as MeshStandardMaterial).dispose()}})},[g]);
 const clouds=useRef<InstancedMesh>(null),hoops=useRef<Group>(null);useEffect(()=>{const o=new Object3D(),r=(n:number)=>{const s=Math.sin(n*91.7)*4375.5;return s-Math.floor(s)};for(let i=0;i<150;i++){const c=Math.floor(i/6),a=r(c)*Math.PI*2,d=70+r(c+40)*210;o.position.set(Math.cos(a)*d+(r(i+7)-.5)*22,(c%3?8:62)+r(c+80)*26+(r(i)-.5)*3,-50+Math.sin(a)*d+(r(i+3)-.5)*14);o.scale.set(9+r(i)*8,3+r(i+5)*2.5,7+r(i+2)*5);o.updateMatrix();clouds.current!.setMatrixAt(i,o.matrix)}clouds.current!.instanceMatrix.needsUpdate=true},[]);
 useFrame((_,dt)=>{hoops.current?.children.forEach((h,i)=>{h.rotation.z+=dt*.5;h.scale.setScalar(h.scale.x+((rings.current.has(i)?.001:1)-h.scale.x)*Math.min(1,dt*5))})});
 return<><primitive object={g}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,0,-50]}><circleGeometry args={[900,48]}/><meshStandardMaterial color="#4f9fae" roughness={.35} metalness={.1}/></mesh>
  <mesh scale={850} position={[0,-60,-50]}><sphereGeometry args={[1,24,16]}/><shaderMaterial side={BackSide} depthWrite={false} fog={false} vertexShader="varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}" fragmentShader="varying float h;void main(){float t=clamp(h*1.7,0.,1.);vec3 a=vec3(1.,.87,.74),b=vec3(.62,.83,.93),c=vec3(.25,.5,.78);gl_FragColor=vec4(t<.3?mix(a,b,t/.3):mix(b,c,(t-.3)/.7),1.);}"/></mesh>
  <instancedMesh ref={clouds} args={[undefined,undefined,150]} frustumCulled={false}><icosahedronGeometry args={[1,2]}/><meshStandardMaterial color="#ffffff" emissive="#ffe9dc" emissiveIntensity={.32} roughness={1} transparent opacity={.9}/></instancedMesh>
  <group ref={hoops}>{RINGS.map((r,i)=>{const n=RINGS[(i+1)%RINGS.length],p=RINGS[(i+RINGS.length-1)%RINGS.length];return<mesh key={i} position={[r[0],r[1],r[2]]} rotation={[0,Math.atan2(n[0]-p[0],n[2]-p[2]),0]}><torusGeometry args={[5,.16,10,48]}/><meshStandardMaterial color="#ecd08f" emissive="#e6b85a" emissiveIntensity={.7}/></mesh>})}</group></>;
}
type Keys=Push&{act:boolean;look:number;tilt:number};
function Ride({look,beast,keys,rings,say}:{look:PersonLook;beast:Beast;keys:MutableRefObject<Keys>;rings:MutableRefObject<Set<number>>;say:(s:{v:number;h:number;air:boolean;rings:number})=>void}){
 const{scene,camera}=useThree(),f=useRef(start()),mount=useRef<Mount|null>(null),rider=useRef<PersonBody|null>(null),holder=useMemo(()=>new Group(),[]),breath=useMemo(()=>new Breath(),[]),bow=useMemo(()=>new Rainbow(),[]),sun=useRef<Object3D>(null),manual=useRef(false),told=useRef(0),fixed=useRef<number[]|null>(null);
 const v=useMemo(()=>({eye:new Vector3(0,24,30),at:new Vector3(),a:new Vector3(),b:new Vector3(),side:new Vector3(),m:new Matrix4(),h:[new Vector3(),new Vector3()],first:true}),[]);
 useEffect(()=>{scene.add(holder,breath.points,bow.mesh);return()=>{scene.remove(holder,breath.points,bow.mesh);breath.dispose();bow.dispose()}},[scene,holder,breath,bow]);
 useEffect(()=>{let on=true;v.first=true;void mountOf(beast.id).then(m=>{if(!on){m.dispose();return}mount.current=m;m.root.rotation.order='YXZ';scene.add(m.root)},e=>console.warn('The beast could not load: '+e.message));return()=>{on=false;const m=mount.current;mount.current=null;if(m){scene.remove(m.root);m.dispose()}}},[beast,scene,v]);
 useEffect(()=>{let on=true;void PersonBody.make(look,true,['idle'],true).then(async b=>{if(!on){b.dispose();return}await b.kit?.moves.need('mount-idle');if(!on){b.dispose();return}b.setDetail('near');b.kit?.play('mount-idle',{hold:true});holder.add(b.group);holder.matrixAutoUpdate=false;rider.current=b});return()=>{on=false;rider.current?.dispose();rider.current=null}},[look,holder]);
 const step=(dt:number)=>{const m=mount.current,b=rider.current,k=keys.current,s=f.current;if(!m)return;fly(s,k,beast,dt);m.root.position.set(s.x,s.y,s.z);m.root.rotation.set(-s.pitch,s.yaw,s.roll);m.root.updateMatrixWorld(true);m.update(s,beast,dt,k.act);m.root.updateMatrixWorld(true);
  if(b){m.seat(v.m);holder.matrix.multiplyMatrices(m.root.matrixWorld,v.m);holder.matrixWorldNeedsUpdate=true;holder.updateMatrixWorld(true);b.update(dt,{speed:0,planted:false});if(m.hold){const bones=(b.kit!.rig.bones as Object3D[]);holder.updateMatrixWorld(true);m.hold([bones[AT.LeftHand].getWorldPosition(v.h[0]),bones[AT.RightHand].getWorldPosition(v.h[1])])}}
  m.mouth(v.a,v.b);const fire=beast.id==='dragon';breath.step(dt,k.act&&beast.id!=='eagle',v.a,v.b,s.v,fire);v.side.set(1,0,0).applyQuaternion(m.root.quaternion);bow.step(dt,beast.id==='unicorn'&&s.mode==='air',v.a.set(s.x,s.y,s.z),v.side);
  RINGS.forEach((r,i)=>{if(!rings.current.has(i)&&through(s,r))rings.current.add(i)});
  const cam=camera as PerspectiveCamera,big=beast.id==='dragon'||beast.id==='eagle',yaw=s.yaw+k.look,back=(big?9:5.6)+s.v*.09,e=v.a.set(s.x-Math.sin(yaw)*back*Math.cos(k.tilt),s.y+(big?3.6:2.9)+Math.sin(k.tilt)*back-s.pitch*2,s.z-Math.cos(yaw)*back*Math.cos(k.tilt)),g=floor(e.x,e.z);if(g!==null&&e.y>g-3)e.y=Math.max(e.y,g+.8);
  if(fixed.current){const o=fixed.current;cam.position.set(o[0],o[1],o[2]).applyQuaternion(m.root.quaternion.clone().setFromAxisAngle(new Vector3(0,1,0),s.yaw)).add(m.root.position);cam.lookAt(s.x,s.y+(o[3]??1.4),s.z)}
  else{const j=v.first?1:1-Math.exp(-dt*5);v.first=false;v.eye.lerp(e,j);v.at.set(s.x+Math.sin(s.yaw)*4,s.y+1.7+s.pitch*4,s.z+Math.cos(s.yaw)*4);cam.position.copy(v.eye);cam.up.set(0,1,0);cam.lookAt(v.at);cam.rotateZ(-s.roll*.22);const fov=50+Math.min(18,s.v*.5);if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}}
  if(sun.current){sun.current.position.set(s.x+30,s.y+60,s.z+24);const t=(sun.current as unknown as {target:Object3D}).target;t.position.set(s.x,s.y,s.z);t.updateMatrixWorld()}
  told.current+=dt;if(told.current>.2){told.current=0;say({v:s.v,h:s.y,air:s.mode==='air',rings:rings.current.size})}};
 useEffect(()=>{(window as {__sky?:object}).__sky={ready:()=>!!mount.current&&!!rider.current,flight:f.current,keys:keys.current,hold:(on:boolean)=>{manual.current=on},step,cam:(c:number[]|null)=>{fixed.current=c}}});
 useFrame((_,dt)=>{if(!manual.current)step(Math.min(dt,.05))});
 return<directionalLight ref={sun as never} intensity={2.3} color="#fff1dc" castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={140} shadow-bias={-.0006}/>;
}
const KEY:Record<string,keyof Push|'act'|'l'|'r'|'f'|'b'>={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'up',KeyC:'down',ShiftLeft:'fast',ShiftRight:'fast',KeyF:'act'};
export default function Skyride({look}:{look:PersonLook}){
 const[id,setId]=useState(()=>{const q=new URLSearchParams(window.location.search).get('beast');return BEASTS.some(b=>b.id===q)?q!:'dragon'}),beast=BEASTS.find(b=>b.id===id)!,keys=useRef<Keys>({x:0,z:0,up:false,down:false,fast:false,act:false,look:0,tilt:.12}),rings=useRef(new Set<number>()),[s,say]=useState({v:0,h:0,air:false,rings:0}),box=useRef<HTMLDivElement>(null),down=useRef(new Set<string>());
 const read=()=>{const d=down.current,k=keys.current,on=(n:string)=>[...d].some(c=>(KEY[c]??c)===n);k.x=(on('r')?1:0)-(on('l')?1:0);k.z=(on('b')?1:0)-(on('f')?1:0);k.up=on('up');k.down=on('down');k.fast=on('fast');k.act=on('act')};
 useEffect(()=>{const a=(e:KeyboardEvent)=>{if(!KEY[e.code]||e.ctrlKey||e.metaKey)return;if(e.type==='keydown'){down.current.add(e.code);e.preventDefault()}else down.current.delete(e.code);read()},off=()=>{down.current.clear();read()};window.addEventListener('keydown',a);window.addEventListener('keyup',a);window.addEventListener('blur',off);return()=>{window.removeEventListener('keydown',a);window.removeEventListener('keyup',a);window.removeEventListener('blur',off)}},[]);
 const drag=useRef<number[]|null>(null),hand=(n:string,label:string)=><button key={n} type="button" aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);down.current.add(n);read()}} onPointerUp={()=>{down.current.delete(n);read()}} onPointerCancel={()=>{down.current.delete(n);read()}} className="pointer-events-auto min-h-14 min-w-14 touch-none select-none rounded-full border border-[#ecd08f]/60 bg-[#081c1a]/60 px-3 text-sm text-[#f8f2e2] active:scale-95">{label}</button>;
 return<section aria-label="Flying" className="space-y-3" data-testid="skyride">
  <div className="flex flex-wrap gap-2" role="group" aria-label="Who to fly on">{BEASTS.map(b=><button key={b.id} type="button" aria-pressed={b.id===id} onClick={e=>{setId(b.id);e.currentTarget.blur()}} className="min-h-11 rounded-lg border px-4 text-sm aria-pressed:bg-stone-800 aria-pressed:text-white">{b.name}</button>)}<span className="self-center text-sm text-muted-foreground">{beast.line}</span></div>
  <div ref={box} className="relative h-[72dvh] min-h-[340px] touch-none overflow-hidden rounded-2xl border bg-[#a9d3e4]" onPointerDown={e=>{if(e.target instanceof HTMLCanvasElement){drag.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={e=>{const d=drag.current;if(!d)return;keys.current.look-=(e.clientX-d[0])*.006;keys.current.tilt=Math.max(-.35,Math.min(1.1,keys.current.tilt+(e.clientY-d[1])*.004));drag.current=[e.clientX,e.clientY]}} onPointerUp={()=>{drag.current=null}}>
   <Canvas shadows dpr={[1,1.5]} camera={{fov:50,near:.2,far:1200,position:[0,24,30]}}><fog attach="fog" args={['#cfe3e6',120,620]}/><hemisphereLight args={['#eaf6ff','#7d8a62',1.25]}/><Land rings={rings}/><Ride look={look} beast={beast} keys={keys} rings={rings} say={say}/></Canvas>
   <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-[#081c1a]/75 px-3 py-2 text-sm text-[#f8f2e2]" role="status"><b>{beast.name}</b> · {s.air?`${Math.round(s.h)} m up`:'on the ground'} · {Math.round(s.v*3.6)} km/h · rings {s.rings}/{RINGS.length}</div>
   {document.fullscreenEnabled&&<button type="button" onClick={e=>{e.currentTarget.blur();void(document.fullscreenElement?document.exitFullscreen():box.current?.requestFullscreen())}} className="absolute right-3 top-3 min-h-11 rounded-xl bg-[#081c1a]/75 px-3 text-sm text-[#f8f2e2]">Full screen</button>}
   <div className="pointer-events-none absolute bottom-3 left-3 flex gap-2 [@media(pointer:fine)]:hidden">{hand('KeyA','Left')}{hand('KeyW','Go')}{hand('KeyD','Right')}</div><div className="pointer-events-none absolute bottom-3 right-3 flex gap-2 [@media(pointer:fine)]:hidden">{hand('Space','Up')}{hand('KeyC','Down')}{hand('ShiftLeft','Fast')}{beast.id!=='eagle'&&hand('KeyF',beast.id==='dragon'?'Fire':'Light')}</div>
  </div>
  <p className="text-sm">W go · A D turn · <b>Space</b> take off and climb · C dive and land · Shift fast{beast.id==='dragon'?' · F fire':beast.id==='eagle'?'':' · F light'} · drag to look round. Fly through the gold rings.</p>
 </section>;
}
