// A simple tool in somebody's hands while they do something: a spade, a watering can, a lantern. Plain three.js, so the city, its
// people and the page of activities hold the same ones.
import {BoxGeometry,CylinderGeometry,Group,IcosahedronGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,SphereGeometry,Vector3,type BufferGeometry,type Material,type Object3D} from 'three';
/** How a tool lies in the hands. two: along the line from one hand to the other, its head past the hand named. one: up out of the right fist; on: straight on from the right arm; mid: between the hands; both: one at each hand. */
const HOLD:Record<string,['two'|'one'|'on'|'mid'|'both',('L'|'R')?]>={staff:['two','L'],sword:['on'],shovel:['two','L'],rake:['two','L'],broom:['two','L'],mop:['two','R'],axe:['two','R'],pick:['two','R'],rod:['two','R'],oar:['two','R'],hammer:['one'],driver:['on'],saw:['on'],brush:['on'],knife:['on'],cup:['one'],cloth:['on'],can:['one'],seedling:['one'],lantern:['one'],bowl:['mid'],book:['mid'],box:['mid'],stone:['mid'],drum:['mid'],guitar:['mid'],glow:['both']};
const mats=new Map<string,Material>(),mat=(c:string,rough=.8,metal=0)=>{const k=c+rough+metal;let m=mats.get(k);if(!m)mats.set(k,m=new MeshStandardMaterial({color:c,roughness:rough,metalness:metal}));return m},light=(c:string,opacity=1)=>{const k=c+'*'+opacity;let m=mats.get(k);if(!m)mats.set(k,m=new MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1}));return m};
const WOOD='#8a6239',IRON='#5d6468',shapes=new Map<string,BufferGeometry>(),shape=(k:string,f:()=>BufferGeometry)=>{let g=shapes.get(k);if(!g)shapes.set(k,g=f());return g};
/** Drawn along +y, held at 0. Shapes and materials are shared by everyone: nothing here has to be given back. */
export function makeTool(kind:string):Group{
 const g=new Group(),put=(geo:BufferGeometry,m:Material,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=!(m instanceof MeshBasicMaterial);g.add(o);return o};
 const rod=(long:number,y=0,r=.014)=>put(shape(`p${long}/${r}`,()=>new CylinderGeometry(r,r,long,8)),mat(WOOD),0,y,0),box=(w:number,h:number,d:number,x:number,y:number,z:number,m=mat(IRON,.45,.6))=>put(shape(`b${w}/${h}/${d}`,()=>new BoxGeometry(w,h,d)),m,x,y,z),can=(a:number,b:number,h:number,m:Material,x=0,y=0,z=0,rx=0)=>put(shape(`c${a}/${b}/${h}`,()=>new CylinderGeometry(a,b,h,14)),m,x,y,z,rx),ball=(r:number,m:Material,x=0,y=0,z=0)=>put(shape('s'+r,()=>new SphereGeometry(r,14,10)),m,x,y,z);
 switch(kind){
  case'staff':rod(1.75,.2,.017);break;
  case'sword':rod(.22,.02,.016);box(.09,.02,.03,0,.14,0);box(.006,.74,.04,0,.52,0);break;
  case'shovel':rod(1,.2);box(.19,.27,.02,0,.8,0);break;
  case'rake':rod(1.25,.3);box(.4,.025,.025,0,.93,0);for(let i=-3;i<4;i++)box(.012,.012,.09,i*.06,.93,.05);break;
  case'broom':case'mop':rod(1.2,.25);can(.13,.035,.24,mat('#c9a45a',1),0,.93,0);break;
  case'axe':rod(.72,.2);box(.03,.11,.16,0,.5,.06);break;
  case'pick':rod(.8,.25);box(.03,.035,.5,0,.62,0);break;
  case'rod':rod(2.3,.95,.008);break;
  case'oar':rod(1.7,.35,.018);box(.15,.4,.02,0,1.35,0,mat(WOOD));break;
  case'hammer':rod(.3,.08);box(.035,.04,.12,0,.22,.01);break;
  case'driver':rod(.1,.04,.016);box(.008,.16,.008,0,.17,0);break;
  case'saw':rod(.1,.04,.02);box(.004,.48,.1,0,.32,0);break;
  case'brush':rod(.2,.09);box(.1,.09,.025,0,.23,0,mat('#5fd3b4'));break;
  case'knife':rod(.1,.04);box(.004,.17,.035,0,.17,0);break;
  case'cup':can(.038,.03,.1,mat('#c7744a'),0,.05,0);break;
  case'cloth':box(.16,.12,.02,0,.08,0,mat('#e8e2cf'));break;
  case'can':can(.09,.1,.18,mat('#4f8f7c'),0,-.14,.06);can(.012,.018,.24,mat('#4f8f7c'),0,-.1,.24,.9);break;
  case'seedling':rod(.16,.06,.006);for(const i of[-1,1]){const o=ball(.05,mat('#5c9a4a'),i*.035,.14,0);o.scale.set(.35,1,.2);o.rotation.z=-i*.8}break;
  case'lantern':rod(.12,-.05,.008);can(.055,.07,.15,light('#ffdf9a'),0,-.2,0);can(.075,.03,.05,mat('#b98d3e',.4,.7),0,-.1,0);can(.075,.075,.02,mat('#b98d3e',.4,.7),0,-.285,0);break;
  case'bowl':can(.09,.05,.06,mat('#c7744a'));break;
  case'book':for(const i of[-1,1]){const o=box(.15,.02,.22,i*.072,.012,0,mat('#f6efdc',.95));o.rotation.z=i*.14;const c=box(.16,.008,.235,i*.077,-.002,0,mat('#3b4a7a',.7));c.rotation.z=i*.14}break;
  case'box':box(.34,.26,.26,0,0,0,mat(WOOD,.9));break;
  case'stone':box(.36,.26,.28,0,0,0,mat('#e8dcc0',.85));break;
  case'drum':can(.17,.12,.42,mat('#8a5a3a'),0,-.24,.03);can(.175,.175,.02,mat('#efe2c4'),0,-.03,.03);for(let i=0;i<8;i++){const a=i/8*6.283;put(shape('p.4/.005',()=>new CylinderGeometry(.005,.005,.4,5)),mat('#efe2c4'),.155*Math.sin(a),-.24,.03+.155*Math.cos(a))}break;
  case'guitar':{const b=can(.15,.15,.08,mat('#c98a4a',.5),.02,-.06,.02,Math.PI/2);b.scale.set(1,1,1.1);can(.11,.11,.078,mat('#c98a4a',.5),-.17,-.02,.02,Math.PI/2);can(.04,.04,.084,mat('#2a1c14'),-.06,-.045,.02,Math.PI/2);box(.52,.045,.03,-.48,.05,.03,mat('#4a2f1f')).rotation.z=-.16;box(.13,.075,.03,-.78,.1,.03,mat('#4a2f1f')).rotation.z=-.16;break}
  case'glow':put(shape('i',()=>new IcosahedronGeometry(.035)),light('#fff6d8'));ball(.1,light('#7fe3d0',.28));break;
 }return g;
}
const R=new Vector3(),L=new Vector3(),E=new Vector3(),d=new Vector3(),w=new Vector3();
export type Arms={hands:[Object3D,Object3D];arms:[Object3D,Object3D]};
/** The hands and lower arms of a person's skeleton, left first; null for a body without them. */
export function armsOf(body:Object3D):Arms|null{const f:Record<string,Object3D>={};body.traverse(o=>{const m=/(Left|Right)(Hand|ForeArm)$/.exec(o.name);if(m&&!f[m[1]+m[2]])f[m[1]+m[2]]=o});return f.LeftHand&&f.RightHand&&f.LeftForeArm&&f.RightForeArm?{hands:[f.LeftHand,f.RightHand],arms:[f.LeftForeArm,f.RightForeArm]}:null}
/** Puts the tool where the hands are now (world places; the tool's parent stands at the origin). `other`: the second one, for a tool in each hand. */
export function holdTool(kind:string,a:Arms,T:Object3D,other?:Object3D|null){
 const h=HOLD[kind];if(other)other.visible=h?.[0]==='both';if(!h){T.visible=false;return}T.visible=true;
 a.hands[1].getWorldPosition(R);a.hands[0].getWorldPosition(L);a.arms[1].getWorldPosition(E);d.copy(R).sub(E).normalize();R.addScaledVector(d,.07);a.arms[0].getWorldPosition(E);w.copy(L).sub(E).normalize();L.addScaledVector(w,.07);
 if(h[0]==='two'){const A=h[1]==='L'?R:L,B=h[1]==='L'?L:R;d.copy(B).sub(A).normalize();T.position.copy(B)}
 else if(h[0]==='mid'){T.position.copy(R).add(L).multiplyScalar(.5);d.set(0,1,0)}
 else{T.position.copy(R);if(h[0]==='both'){const s=1+.18*Math.sin(performance.now()/160);T.scale.setScalar(s);if(other){other.position.copy(L);other.scale.setScalar(s)}return}if(h[0]==='one'){if(kind==='lantern'||kind==='can')d.set(0,1,0);else{w.set(1,0,0);d.cross(w).normalize()}}}
 T.scale.setScalar(1);T.quaternion.setFromUnitVectors(w.set(0,1,0),d);
 if(kind==='book'){/* open towards whoever holds it */w.copy(L).sub(R);T.rotateY(Math.atan2(-w.z,w.x));T.rotateX(.5)}
}
