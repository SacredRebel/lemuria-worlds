// A pair of feathered wings for our own horse: three joints a side, real rows of feathers, folded along the flank on the ground. Trial.
import {BufferAttribute,BufferGeometry,Color,DoubleSide,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3,Euler,Quaternion} from 'three';
/** One feather, lying in the wing's plane: long along -z, a little arched. */
function feather(at:number[],nor:number[],col:number[],m:Matrix4,long:number,wide:number,a:Color,b:Color){
 const N=6,p=new Vector3(),n=new Vector3(0,1,0).transformDirection(m),rows=[...Array(N+1)].map((_,i)=>{const u=i/N,w=wide*Math.pow(Math.sin(Math.PI*Math.min(.97,.14+u*.83)),.65)*.5;return[u,w] as const}),c=new Color();
 const put=(u:number,w:number,s:number)=>{p.set(s*w,.012*Math.sin(u*Math.PI)*long-(s===0?0:.006),-u*long).applyMatrix4(m);at.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);c.lerpColors(a,b,u*u).multiplyScalar(s===0?1:.9);col.push(c.r,c.g,c.b)};
 for(let i=0;i<N;i++){const[u,w]=rows[i],[v,x]=rows[i+1];for(const s of[-1,1]){const quad:[number,number,number][]=[[u,w,0],[v,x,0],[v,x,s],[u,w,0],[v,x,s],[u,w,s]];/* both halves face up */for(const q of s<0?quad:quad.reverse())put(...q)}}
}
const SPAN=[.62,.95,.5],EULER=new Euler(),TURN=new Quaternion(),ONE=new Vector3(1,1,1);
function segment(k:0|1|2,side:1|-1,root:Color,tip:Color){
 const at:number[]=[],nor:number[]=[],col:number[]=[],L=SPAN[k],m=new Matrix4(),row=(n:number,long:(u:number)=>number,wide:number,fan:(u:number)=>number,y:number,z:number)=>{for(let i=0;i<n;i++){const u=(i+.5)/n;feather(at,nor,col,m.compose(new Vector3(side*u*L,y+(i%3)*.004,z),TURN.setFromEuler(EULER.set(0,-side*fan(u),0)),ONE),long(u),wide,root,tip)}};
 if(k===2)row(10,u=>1.35-.35*u,.27,u=>.25+1.15*u,0,.02);else row(k?11:7,u=>k?.95+.3*u:.8+.12*u,.25,u=>k?.05+.18*u:.02,0,.02);
 row(k===2?7:k?12:8,u=>k===2?.6-.1*u:.5,.2,u=>k===2?.2+.9*u:.05+.12*u,.03,.05);row(k===2?7:k?14:9,()=>.26,.16,u=>k===2?.2+.7*u:.05,.052,.075);
 // the leading edge: a soft tapered arm
 const ring=8,r0=k===0?.075:k===1?.055:.04,r1=k===0?.055:k===1?.04:.012,q=(i:number,e:number)=>{const a=i/ring*Math.PI*2,r=e?r1:r0;return[side*e*L,Math.sin(a)*r+.012,Math.cos(a)*r+.06,Math.sin(a),Math.cos(a)]};
 for(let i=0;i<ring;i++)for(const[a,e]of[[i,0],[i+1,0],[i+1,1],[i,0],[i+1,1],[i,1]]){const[x,y,z,ny,nz]=q(a,e);at.push(x,y,z);nor.push(0,ny,nz);col.push(root.r,root.g,root.b)}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(at),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(nor),3));g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));return g;
}
export class Wings{
 readonly root=new Group();private joints:Group[][]=[];private readonly mat=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.75,emissive:'#ffffff',emissiveIntensity:.16});private phase=0;private open=0;
 constructor(root='#fffaf0',tip='#d9e6f2'){for(const side of[1,-1] as const){const js:Group[]=[];let up:Group=this.root;for(const k of[0,1,2] as const){const j=new Group();j.position.x=k?side*SPAN[k-1]:side*.17;const mesh=new Mesh(segment(k,side,new Color(root),new Color(tip)),this.mat);mesh.castShadow=true;mesh.frustumCulled=false;j.add(mesh);up.add(j);js.push(j);up=j}this.joints.push(js)}}
 /** open: 0 folded … 1 spread; beat: 0 gliding … 1 beating hard. Returns how far the body is lifted by the stroke. */
 move(open:number,beat:number,dt:number){
  this.open+=(open-this.open)*(1-Math.exp(-dt*5));const o=this.open,e=o*o*(3-2*o);this.phase+=dt*(3+beat*7.5);const s=Math.sin(this.phase),lag=Math.sin(this.phase-.7),late=Math.sin(this.phase-1.35),A=.1+beat*.72;
  for(const[i,js]of this.joints.entries()){const d=i?-1:1,shut=1-e;
   // the wrist trails the arm: that is what makes a wing look soft
   js[0].rotation.set(-shut*1.28-Math.cos(this.phase)*.22*beat*e,d*shut*1.38,d*(e*(.12+s*A)+shut*.15),'YXZ');js[1].rotation.set(0,d*shut*.12-d*e*.08*beat*Math.max(0,lag),d*(e*(lag*A*.55-.05)-shut*.1));js[2].rotation.set(0,d*(e*.12+shut*.1),d*e*(late*A*.6-.04));
   js[0].scale.set(1-.45*shut,1,1-.35*shut)}
  return -s*beat*e*.09}
 dispose(){this.root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()});this.mat.dispose()}
}
