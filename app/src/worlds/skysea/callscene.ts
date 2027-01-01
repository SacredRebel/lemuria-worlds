// What the calls look like: the door home, a post for each call around it, and whatever the present step needs.
import * as THREE from 'three';
import {START,clamp,mix,type CallId,type Land} from './plan';
import {CALLS,isOpen,type Run,type Spot,type Step} from './calls';
import {col,glowMaterial,join,litMaterial,loft,solid} from './shape';
import {buildTideDoor} from './door';
export const HOME_DOOR={x:START.x,z:START.z+11};
/** Two short rows beside the way to the door, in the order the calls are listed. */
export const POSTS=CALLS.map((c,i)=>({id:c.id,x:START.x+(i%2?1:-1)*(5.2+(i>>1)*1.1),z:START.z+9-(i>>1)*4.2}));
const lit=litMaterial(),pale=glowMaterial('#bff3ff'),gold=glowMaterial('#ffe3a6'),dim=glowMaterial('#6b7f86');
/** A living flame on one upright card: a soft body that narrows to a wandering tip, warm at the edge and pale at the heart. */
const flameM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:{value:0}},
 vertexShader:'varying vec2 vU;varying float vP;void main(){vU=uv;vP=modelMatrix[3].x*3.1+modelMatrix[3].z*1.7;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
 fragmentShader:'uniform float uTime;varying vec2 vU;varying float vP;void main(){float y=vU.y,t=uTime*5.+vP,x=(vU.x-.5)*2.+(sin(t+y*5.)*.16+sin(t*1.7+y*9.)*.08)*y;float h=.93+.07*sin(t*1.3),w=.52*pow(max(0.,sin(3.14159*pow(clamp(y/h,0.,1.),.62))),.8);float a=1.-smoothstep(w*.45,w+.05,abs(x));float core=(1.-smoothstep(0.,w*.6+.02,abs(x)))*(1.-smoothstep(.15,.62,y));vec3 c=mix(mix(vec3(1.,.42,.12),vec3(1.,.7,.28),a),vec3(1.,.95,.74),core);gl_FragColor=vec4(c,a*a*smoothstep(0.,.12,y)*.95);}'});
export function buildCallScene(scene:THREE.Scene,land:Land,topY:number){
 const G=(x:number,z:number)=>land.height(x,z),group=new THREE.Group();scene.add(group);
 const door=buildTideDoor({answered:true});door.root.position.set(HOME_DOOR.x,G(HOME_DOOR.x,HOME_DOOR.z),HOME_DOOR.z);group.add(door.root);
 const posts=POSTS.map(p=>{const g=new THREE.Group();g.position.set(p.x,G(p.x,p.z),p.z);g.add(new THREE.Mesh(join([loft([[0,-.3,0],[.03,.7,0],[0,1.25,0]],[.13,.09,.07],{sides:8,steps:8,up:[0,0,1],paint:'#7a4c44'}),loft([[0,1.2,0],[0,1.3,0],[0,1.5,0]],[.08,.26,.32],{sides:14,steps:8,up:[0,0,1],paint:'#d8c6b8'})]),lit));const ball=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),dim);ball.position.y=1.62;g.add(ball);g.traverse(o=>{o.castShadow=true});group.add(g);return{id:p.id,ball}});
 const setPosts=(done:readonly CallId[])=>{for(const p of posts){const c=CALLS.find(q=>q.id===p.id)!;p.ball.material=done.includes(p.id)?gold:isOpen(c,done)?pale:dim}};setPosts([]);
 // Light columns over the places to go: easy to see from far off, thin when close.
 const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0}},vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uTime;varying vec2 vU;varying float vD;void main(){float a=pow(max(1.-vU.y,0.),1.7)*(.75+.25*sin(vU.y*24.-uTime*2.2));gl_FragColor=vec4(vec3(1.,.86,.62)*a*mix(.16,.6,smoothstep(8.,70.,vD)),1.);}'});
 const beamG=new THREE.CylinderGeometry(.5,.5,34,14,1,true).translate(0,17,0),ringG=new THREE.RingGeometry(.86,1,48).rotateX(-Math.PI/2),ringM=new THREE.MeshBasicMaterial({color:'#ffe3b8',transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide});
 const beams=Array.from({length:6},()=>{const g=new THREE.Group(),b=new THREE.Mesh(beamG,beamM),r=new THREE.Mesh(ringG,ringM);r.position.y=.12;b.frustumCulled=false;g.add(b,r);g.visible=false;group.add(g);return{g,r}});
 // Props of the present step.
 let props=new THREE.Group(),things:{o:THREE.Object3D;hot?:THREE.Object3D;i:number}[]=[],shown='';group.add(props);
 const mesh=(parts:THREE.BufferGeometry[],m:THREE.Material=lit)=>{const o=new THREE.Mesh(join(parts),m);o.castShadow=true;return o};
 const flame=(s=1)=>{const f=new THREE.Mesh(new THREE.PlaneGeometry(.42,.7).translate(0,.2,0),flameM);f.scale.setScalar(s);f.name='flame';return f};
 const bowl=()=>{const g=new THREE.Group();g.add(mesh([loft([[0,-.3,0],[0,.75,0],[0,.95,0]],[.12,.08,.12],{sides:8,steps:6,up:[0,0,1],paint:'#7a4c44'}),loft([[0,.9,0],[0,1,0],[0,1.22,0]],[.1,.34,.44],{sides:16,steps:8,up:[0,0,1],paint:'#c9a06a'})]));return g};
 const make=(look:string)=>{
  if(look==='pod')return mesh([loft([[0,0,0],[0,.18,0],[0,.5,.04],[0,.72,.1]],[.05,.22,.2,.02],{sides:10,steps:12,up:[0,0,1],paint:(t)=>col('#e2506a').lerp(col('#ffd1a6'),t)}),...[0,1,2].map(k=>loft([[0,.6,.08],[Math.sin(k*2.1)*.2,.85,Math.cos(k*2.1)*.2]],[.02,.05],{sides:5,steps:3,up:[1,0,.2],paint:'#fff0df'}))]);
  if(look==='shoot')return mesh(Array.from({length:9},(_,k)=>{const a=k*2.4,r=.12+.05*k;return loft([[Math.sin(a)*r,-.1,Math.cos(a)*r],[Math.sin(a)*r*1.3,.7+.1*(k%3),Math.cos(a)*r*1.3],[Math.sin(a)*r*2.3,1.2+.14*(k%4),Math.cos(a)*r*2.3]],[.05,.045,.008],{sides:6,steps:8,up:[1,0,.3],paint:(t)=>col('#1f7f6a').lerp(col('#8fe0a8'),t)})}));
  if(look==='shard')return mesh([solid(new THREE.TorusGeometry(.6,.13,8,14,1.7),'#e9b45e')],gold);
  return null};
 const build=(s:Step|null)=>{
  props.traverse(o=>(o as THREE.Mesh).geometry?.dispose?.());group.remove(props);props=new THREE.Group();group.add(props);things=[];if(!s)return;
  const put=(o:THREE.Object3D|null,p:Spot,i:number,hot?:THREE.Object3D)=>{if(!o)return;o.position.set(p.x,G(p.x,p.z),p.z);props.add(o);things.push({o,hot,i})};
  if(s.kind==='tend')s.spots.forEach((p,i)=>put(make(s.look),p,i));
  else if(s.kind==='light'){const b=bowl(),f=flame(.95);f.position.y=1.3;b.add(f);put(b,s.source,-1);s.spots.forEach((p,i)=>{const q=bowl(),h=flame(.85);h.position.y=1.28;q.add(h);put(q,p,i,h)})}
  else if(s.kind==='pair')s.spots.forEach((p,i)=>put(mesh([solid(new THREE.CylinderGeometry(1.5,1.7,.22,28),'#d8c6b8',{p:[0,.06,0]}),solid(new THREE.TorusGeometry(1.15,.07,8,32),'#e9b45e',{p:[0,.19,0],r:[Math.PI/2,0,0]})]),p,i));
  else if(s.kind==='ride')s.rings.forEach((p,i)=>{const a=s.rings[(i+1)%s.rings.length],b=s.rings[(i+s.rings.length-1)%s.rings.length],o=new THREE.Mesh(new THREE.TorusGeometry(3.6,.13,10,44),new THREE.MeshBasicMaterial({color:'#ffd79a',transparent:true}));o.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);put(o,p,i);o.position.y+=2.9});
 };
 const v=new THREE.Vector3(),hand=flame(.42),glow=new THREE.PointLight('#ffb45e',0,14,1.6);hand.visible=false;group.add(hand,glow);
 return{group,setPosts,door,
  update(dt:number,time:number,run:Run|null,me:{x:number;y:number;z:number;yaw:number;riding:boolean}){
   door.tick(time,1-clamp((Math.hypot(me.x-HOME_DOOR.x,me.z-HOME_DOOR.z)-3)/12));beamM.uniforms.uTime.value=flameM.uniforms.uTime.value=time;
   const s=run?.step??null,key=run&&s?run.call.id+s.id:'';if(key!==shown){shown=key;build(s)}
   const to=run?.targets()??[];beams.forEach((b,i)=>{const p=to[i];b.g.visible=Boolean(p);if(!p||!s)return;const r='r'in s?s.r:s.kind==='ride'?.01:2;b.g.position.set(p.x,p.top?topY:G(p.x,p.z),p.z);b.r.scale.setScalar(clamp(r,.01,20)*(1+.03*Math.sin(time*2.4)))});
   if(run&&s)for(const t of things){
    const has=t.i>=0&&run.has(t.i);
    if(s.kind==='tend')t.o.visible=s.look==='shoot'?has:!has;
    if(s.kind==='tend'&&s.look!=='shoot'){t.o.rotation.y=time*.7+t.i;t.o.position.y=G(t.o.position.x,t.o.position.z)+(s.look==='shard'?1.1:.35)+.12*Math.sin(time*1.6+t.i)}
    if(s.kind==='light'){if(t.hot)t.hot.visible=has}
    if(s.kind==='pair'){const on=run.held>0;t.o.position.y=G(t.o.position.x,t.o.position.z)-(on?.05*Math.sin(time*20)*.3:0)}
    if(s.kind==='ride'){const n=run.ring,m=(t.o as THREE.Mesh).material as THREE.MeshBasicMaterial;t.o.visible=t.i>=n&&t.i<n+3;m.opacity=t.i===n?1:.35;const k=t.i===n?1+.04*Math.sin(time*5):.85;t.o.scale.setScalar(k)}
   }
   const carry=Boolean(run?.flame);hand.visible=carry;if(carry){v.set(me.x+Math.cos(me.yaw)*-.5+Math.sin(me.yaw)*.8,me.y+(me.riding?2.3:1.12),me.z+Math.sin(me.yaw)*.5+Math.cos(me.yaw)*.8);hand.position.copy(v);glow.position.copy(v)}glow.intensity=mix(glow.intensity,carry?22:0,1-Math.exp(-dt*6));
  }};
}
