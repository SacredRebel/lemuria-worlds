// The horse of the Black Mountain map (Microsoft Rocketbox body, MIT; tack, coat and gaits by Lemuria, L70), moved as it is
// there: the distance it has gone sets the step, so a hoof on the ground stays there at any speed.
import {AnimationMixer,BufferAttribute,BufferGeometry,DoubleSide,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3,type AnimationClip,type Object3D} from 'three';
import type {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {rimAll} from '../../../avatar-pack/rim';

/** The size the map rides it at, and where the bit's rings are on the model as it stands. */
const TALL=1.06,BIT=[.066,1.6,1.27] as const,N=14;
export const HORSE_FILE='/assets/life/horse-ridden.glb';
type Rest='Idle'|'Idle_2'|'Eating';type Clip=Rest|'Walk'|'Trot'|'Canter';
const RESTS:readonly Clip[]=['Idle','Idle_2','Eating'];

export class Horse{
 readonly root=new Group();readonly body:Object3D;readonly mixer:AnimationMixer;rest:Rest='Idle';/** How much higher the back is now than when it stands. */bob=0;
 private readonly acts=new Map<Clip,ReturnType<AnimationMixer['clipAction']>>();private readonly w=new Map<Clip,number>();private readonly stride:Record<string,number>;
 private readonly back:Object3D;private readonly head:Object3D;private readonly restY:number;private readonly bits:Vector3[];private far=0;
 private readonly line=new BufferGeometry();private readonly reins:Mesh;private readonly p=new Vector3();private readonly inv=new Matrix4();
 /** `more`: clips of the land's own horse (grazing), made for the same skeleton. */
 constructor(gltf:GLTF,more:readonly AnimationClip[],shadow:boolean){
  this.body=rimAll(clone(gltf.scene));this.body.scale.setScalar(TALL);this.root.add(this.body);this.body.traverse(o=>{if(o instanceof Mesh){o.castShadow=o.receiveShadow=shadow;o.frustumCulled=false}});
  this.mixer=new AnimationMixer(this.body);this.stride=(gltf.asset.extras as{stride:Record<string,number>}).stride;
  for(const c of[...gltf.animations,...more.filter(m=>m.name==='Eating'||m.name==='Idle_2')]){this.acts.set(c.name as Clip,this.mixer.clipAction(c).play());this.w.set(c.name as Clip,c.name==='Idle'?1:0)}
  this.back=this.body.getObjectByName('Spine1')!;this.head=this.body.getObjectByName('Head')!;this.root.updateMatrixWorld(true);this.restY=this.back.getWorldPosition(this.p).y;
  this.bits=[1,-1].map(s=>this.head.worldToLocal(new Vector3(s*BIT[0],BIT[1],BIT[2]).applyMatrix4(this.body.matrixWorld)));
  // the reins: a light curve from the bit to the rider's hands, redrawn as the head nods
  const ix:number[]=[],at=new Float32Array(4*(N+1)*3),nor=new Float32Array(at.length);for(let r=0;r<2;r++)for(let i=0;i<N;i++){const k=(r*(N+1)+i)*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}for(let i=1;i<nor.length;i+=3)nor[i]=1;
  this.line.setAttribute('position',new BufferAttribute(at,3));this.line.setAttribute('normal',new BufferAttribute(nor,3));this.line.setIndex(ix);
  this.reins=new Mesh(this.line,new MeshStandardMaterial({color:'#3b2315',roughness:.7,side:DoubleSide,/* never in the way of the view: Fade.tsx leaves them alone */userData:{srFade:true}}));this.reins.frustumCulled=false;this.reins.visible=false;this.root.add(this.reins);
  this.move(0,0,0);
 }
 /** `gone` metres this frame at `v` m/s. */
 move(gone:number,v:number,dt:number){
  const ramp=(a:number,b:number)=>Math.max(0,Math.min(1,(v-a)/(b-a))),go=ramp(.05,.5),trot=ramp(1.7,2.4),run=ramp(5,5.8),goal:Partial<Record<Clip,number>>={[this.rest]:1-go,Walk:go*(1-trot),Trot:trot*(1-run),Canter:run};
  let sum=0,step=0,all=0;for(const n of this.w.keys()){const slow=RESTS.includes(n)&&go<.01,k=1-Math.exp(-dt*(slow?3.5:7)),was=this.w.get(n)!,now=was+((goal[n]??0)-was)*k;this.w.set(n,now);all+=now;const s=this.stride[n]??0;if(s){sum+=now;step+=now*s}}
  if(sum>.01)this.far=(this.far+gone/TALL/(step/sum))%1;
  for(const[n,a]of this.acts){const w=this.w.get(n)!/all,long=a.getClip().duration;a.enabled=true;a.setEffectiveWeight(w);if(this.stride[n])a.time=this.far*long;else a.time=w<.004&&n!=='Idle'?0:(a.time+dt)%long}
  this.mixer.update(0);this.root.updateMatrixWorld(true);this.inv.copy(this.root.matrixWorld).invert();this.bob=this.back.getWorldPosition(this.p).applyMatrix4(this.inv).y-this.restY;
 }
 /** The reins end in the rider's own hands (world places); null: nobody holds them. */
 hold(hands:readonly Vector3[]|null){
  this.reins.visible=Boolean(hands);if(!hands)return;const at=this.line.attributes.position as BufferAttribute,p=this.p,h=new Vector3();
  this.bits.forEach((b,r)=>{p.copy(b);this.head.localToWorld(p).applyMatrix4(this.inv);const side=Math.sign(p.x)||1;h.copy(hands[r]).applyMatrix4(this.inv);h.y-=.03;
   for(let i=0;i<=N;i++){const t=i/N,sag=Math.sin(Math.PI*t),x=p.x+(h.x-p.x)*t+side*sag*.09,y=p.y+(h.y-p.y)*t-sag*.09,z=p.z+(h.z-p.z)*t,k=(r*(N+1)+i)*2;at.setXYZ(k,x,y-.009,z);at.setXYZ(k+1,x,y+.009,z)}});at.needsUpdate=true;
 }
 /** Where the four toes are. */
 hooves(){return['L_Finger0','R_Finger0','L_Toe0','R_Toe0'].map(n=>this.body.getObjectByName(n)!.getWorldPosition(new Vector3()))}
 get clip(){let best:Clip='Idle';for(const[n,w]of this.w)if(w>this.w.get(best)!)best=n;return best}
 dispose(){this.line.dispose();(this.reins.material as MeshStandardMaterial).dispose()}
}
