// The five places and the small things hidden between them. Each place adds its shapes, lamps, floors and walls.
import * as THREE from 'three';
import {PLACES,SHELL,SPIRE,SPOTS,START,clamp,ease,mix,podAngle,rng,spireFloor,type FindId,type Land,type Tree} from './plan';
import {U,col,glowMaterial,join,litMaterial,loft,moved,solid} from './shape';
import {buildStag} from './stag';
type V3=[number,number,number];const TAU=Math.PI*2;
export type Lamp={x:number;y:number;z:number;c:string;size:number;power:number};
export type Post={x:number;z:number;r:number;lo:number;hi:number};
export type Body={x:number;y:number;z:number};
export type Mark={id:FindId;x:number;y:number;z:number;r:number};
export type World=ReturnType<typeof buildPlaces>;
const stone='#b7a9a4',stone2='#8d8389',shellC='#f3ddcf',bone='#f1e6d2',wood='#8a5a44',wood2='#6a4236',brass='#d8a552';

export function buildPlaces(land:Land,trees:Tree[]){
 const group=new THREE.Group(),out=litMaterial(),both=litMaterial({side:THREE.DoubleSide}),inside=litMaterial({water:false,side:THREE.DoubleSide}),amber=glowMaterial('#ffb968'),blue=glowMaterial('#7fdcff');
 const lamps:Lamp[]=[],posts:Post[]=[],marks:Mark[]=[],reactions:Partial<Record<FindId,()=>void>>={},r=rng(21);
 const add=(g:THREE.BufferGeometry,m:THREE.Material=out,shadow=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;group.add(o);return o};
 const lamp=(x:number,y:number,z:number,size=1,c='#ffb45e',power=1)=>lamps.push({x,y,z,c,size,power});
 const G=(x:number,z:number)=>land.height(x,z);
 for(const t of trees)posts.push({x:t.x,z:t.z,r:.45*t.s,lo:-99,hi:99});
 const ticks:((dt:number,time:number,s:{high:boolean;night:number;me:Body})=>void)[]=[];

 // ---- 1. The Listening Spire
 const S=PLACES.spire,Sy=G(S.x,S.z);
 {
  const seg=96,rows=52,H=SPIRE.top+3.2,skin=(y:number)=>mix(14.2,11.4,ease(0,1,y/H)),pos:number[]=[],cl:number[]=[],idx:number[]=[],a0=col(shellC),a1=col('#d79a8c'),a2=col('#8fb7b4');
  for(let k=0;k<=rows;k++)for(let i=0;i<seg;i++){const a=i/seg*TAU,y=k/rows*H,f=Math.cos(a*6-y*.32),q=skin(y)*(1+.045*f);pos.push(Math.sin(a)*q,y-(k?0:2),Math.cos(a)*q);const c=a0.clone().lerp(a1,ease(-.2,-1,f)*.8).lerp(a2,.25+.25*Math.sin(y*.5));cl.push(c.r,c.g,c.b)}
  const door=(i:number,k:number)=>{const m=i>=seg/2?i-seg:i;return m>=-2&&m<2&&k<6};
  for(let k=0;k<rows;k++)for(let i=0;i<seg;i++){if(door(i,k))continue;const A=k*seg+i,B=k*seg+(i+1)%seg;idx.push(A,B,A+seg,B,B+seg,A+seg)}
  const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));shell.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));shell.setIndex(idx);shell.computeVertexNormals();
  add(moved(shell,S.x,Sy,S.z),both);
  // Inner wall, ramp, rooms and rope bridges.
  const W=SPIRE.wall+.35,parts:THREE.BufferGeometry[]=[],ip:number[]=[],ic:number[]=[],ii:number[]=[],w0=col('#c99f92'),w1=col('#8f6a70');
  for(let k=0;k<=36;k++)for(let i=0;i<seg;i++){const a=i/seg*TAU,y=k/36*SPIRE.top;ip.push(Math.sin(a)*W,y,Math.cos(a)*W);const c=w0.clone().lerp(w1,.5+.5*Math.sin(y*2.1+Math.sin(a*8)*.6));ic.push(c.r,c.g,c.b)}
  for(let k=0;k<36;k++)for(let i=0;i<seg;i++){if((i<3||i>=seg-3)&&k<4)continue;const A=k*seg+i,B=k*seg+(i+1)%seg;ii.push(A,A+seg,B,B,A+seg,B+seg)}
  const inner=new THREE.BufferGeometry();inner.setAttribute('position',new THREE.Float32BufferAttribute(ip,3));inner.setAttribute('color',new THREE.Float32BufferAttribute(ic,3));inner.setIndex(ii);parts.push(inner);
  parts.push(solid(new THREE.CircleGeometry(W+.2,48),'#d9b996',{p:[0,.03,0],r:[-Math.PI/2,0,0]}));
  const N=240,rp:number[]=[],rc:number[]=[],ri:number[]=[],ramp0=col('#e7c9ae'),ramp1=col('#b98c7e');
  for(let i=0;i<=N;i++){const a=i/N*SPIRE.turns*TAU,y=SPIRE.rise*a/TAU+.02;for(const[q,dy]of[[SPIRE.ramp,-.45],[SPIRE.ramp,0],[W,0],[W,-.45]]){rp.push(Math.sin(a)*q,y+dy,Math.cos(a)*q);const c=dy?ramp1:ramp0.clone().lerp(ramp1,i%4===0?.45:0);rc.push(c.r,c.g,c.b)}if(i<N)for(let j=0;j<3;j++){const A=i*4+j;ri.push(A,A+4,A+1,A+1,A+4,A+5)}}
  const ramp=new THREE.BufferGeometry();ramp.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));ramp.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));ramp.setIndex(ri);parts.push(ramp);
  // Rope rail along the ramp, open where a bridge leaves it.
  const gap=(a:number)=>SPIRE.pods.some(p=>Math.abs(a-p.y/SPIRE.rise*TAU)<.15);
  for(let i=1;i<150;i++){const a=i/150*SPIRE.turns*TAU,b=(i+1)/150*SPIRE.turns*TAU,y=SPIRE.rise*a/TAU,q=SPIRE.ramp+.08;if(gap(a)||gap(b)||y>SPIRE.top-.4)continue;
   parts.push(solid(new THREE.CylinderGeometry(.035,.045,1,5),wood,{p:[Math.sin(a)*q,y+.5,Math.cos(a)*q]}));const y2=SPIRE.rise*b/TAU;parts.push(loft([[Math.sin(a)*q,y+.98,Math.cos(a)*q],[Math.sin((a+b)/2)*q,(y+y2)/2+.86,Math.cos((a+b)/2)*q],[Math.sin(b)*q,y2+.98,Math.cos(b)*q]],[.022,.022,.022],{sides:4,steps:4,paint:brass}))}
  for(const[k,p]of SPIRE.pods.entries()){
   const b=podAngle(p.y),sx=Math.sin(b),cz=Math.cos(b);
   parts.push(solid(new THREE.CylinderGeometry(p.r,p.r*.86,.22,24),wood,{p:[0,p.y-.11,0]}),solid(new THREE.ConeGeometry(p.r*.86,1.5,24,1,true),wood2,{p:[0,p.y-.97,0],r:[Math.PI,0,0]}));
   for(let i=0;i<8;i++){const a=b+(i+.5)/8*TAU,q=p.r-.12;parts.push(loft([[Math.sin(a)*q,p.y,Math.cos(a)*q],[Math.sin(a)*(q+.12),p.y+1.4,Math.cos(a)*(q+.12)],[Math.sin(a)*q*.75,p.y+2.5,Math.cos(a)*q*.75],[0,p.y+3.1,0]],[.05,.045,.04,.03],{sides:5,steps:10,paint:wood}))}
   parts.push(loft([[0,p.y+2.15,0],[0,p.y+2.5,0],[0,p.y+3.15,0]],[p.r*.98,p.r*.78,0],{sides:20,steps:8,up:[0,0,1],paint:(t)=>col('#c9455d').lerp(col('#f0a184'),t)}));
   const top=k<2?SPIRE.pods[k+1].y-1.7:SPIRE.top;parts.push(loft([[0,p.y+3.1,0],[.04,(p.y+3.1+top)/2,0],[0,top,0]],[.05,.04,.05],{sides:5,steps:6,up:[0,0,1],paint:brass}));
   for(let i=0;i<16;i++){const t=(i+.5)/16,d=mix(p.r-.1,SPIRE.ramp+.1,t);parts.push(solid(new THREE.BoxGeometry(1.5,.06,.24),i%2?wood:wood2,{p:[sx*d,p.y-.3*Math.sin(Math.PI*t)-.03,cz*d],r:[0,b,(r()-.5)*.05]}))}
   for(const s of[1,-1]){const px=cz*s*.8,pz=-sx*s*.8,a=(t:number,h:number):V3=>{const d=mix(p.r-.1,SPIRE.ramp+.1,t);return[sx*d+px,p.y-.3*Math.sin(Math.PI*t)+h-.25*Math.sin(Math.PI*t)*(h?1:0),cz*d+pz]};parts.push(loft([a(0,.95),a(.33,.95),a(.66,.95),a(1,.95)],[.025,.025,.025,.025],{sides:5,steps:10,paint:brass}));for(let i=1;i<6;i++){const t=i/6,q=a(t,0),h=a(t,.95);parts.push(loft([q,h],[.013,.013],{sides:4,steps:1,up:[1,0,0],paint:brass}))}}
   lamp(S.x,Sy+p.y+2.05,S.z,1.3,'#ffb45e',1.3);
  }
  // What people left in the rooms.
  const [p1,p2,p3]=SPIRE.pods.map(p=>p.y);
  const T=(y:number,g:THREE.BufferGeometry,x:number,h:number,z:number)=>{g.translate(x,y+h,z);parts.push(g)};
  T(p1,solid(new THREE.CylinderGeometry(.62,.55,.07,18),'#a9694c'),-.5,.62,-.3);T(p1,solid(new THREE.CylinderGeometry(.07,.16,.6,8),wood2),-.5,.3,-.3);
  for(const[x,z]of[[-.72,-.42],[-.26,-.2]]){T(p1,loft([[0,0,0],[0,.05,0],[0,.13,0]],[.045,.075,.085],{sides:12,steps:5,up:[0,0,1],paint:'#9fd0c9'}),x,.655,z)}
  for(const[x,z]of[[-1.5,-.2],[.3,-.95]])T(p1,solid(new THREE.CylinderGeometry(.24,.2,.4,10),'#c98a63'),x,.2,z);
  T(p2,solid(new THREE.BoxGeometry(.95,.3,2,1),'#8f5f4a'),-1,.15,0);T(p2,solid(new THREE.SphereGeometry(.5,14,8),'#e6d3bb',{s:[.98,.28,2]}),-1,.32,0);for(let i=0;i<7;i++)T(p2,solid(new THREE.BoxGeometry(.3+.05*(i%3),.06,.22),['#2f7f80','#c9455d','#e9b45e','#8fb7b4'][i%4],{r:[0,i*.35,0]}),1.1,.03+i*.06,-.8);
  T(p3,loft([[0,0,0],[0,.75,0],[0,1.05,.0]],[.3,.05,.05],{sides:8,steps:8,up:[0,0,1],paint:brass}),.8,0,-.4);T(p3,loft([[0,0,-.55],[0,.12,.1],[0,.28,.75]],[.07,.09,.12],{sides:12,steps:8,paint:brass}),.8,1.1,-.4);
  for(let i=0;i<9;i++)T(p3,loft([[0,0,0],[.08,.06,.02],[.14,.02,.1],[.1,0,.16]],[.03,.08,.06,0],{sides:8,steps:8,paint:i%2?'#f0a184':'#f3ddcf'}),-1.5+.32*(i%3),.02,-.5+.35*Math.floor(i/3));
  // Top deck: floor with an opening for the ramp, a low wall, ribs and a lantern.
  const dp:number[]=[],dc:number[]=[],di:number[]=[],dk=72;for(let i=0;i<=dk;i++){const a=i/dk*TAU,open=a>TAU*.62&&a<TAU*.999;for(const q of[0,open?SPIRE.ramp-.05:11.6]){dp.push(Math.sin(a)*q,SPIRE.top,Math.cos(a)*q);const c=col(i%2?'#ddbfa5':'#cda98f');dc.push(c.r,c.g,c.b)}if(i<dk){const A=i*2;di.push(A,A+1,A+3,A,A+3,A+2)}}
  const deck=new THREE.BufferGeometry();deck.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));deck.setAttribute('color',new THREE.Float32BufferAttribute(dc,3));deck.setIndex(di);deck.computeVertexNormals();parts.push(deck);
  const im=add(moved(join(parts),S.x,Sy,S.z),inside);im.castShadow=true;
  const crown:THREE.BufferGeometry[]=[solid(new THREE.TorusGeometry(11.5,.32,8,72),'#e9b9a2',{p:[0,SPIRE.top+3.1,0],r:[Math.PI/2,0,0]})];
  for(let i=0;i<9;i++){const a=i/9*TAU+.35;crown.push(loft([[Math.sin(a)*11.4,SPIRE.top+3,Math.cos(a)*11.4],[Math.sin(a+.3)*10.6,SPIRE.top+10,Math.cos(a+.3)*10.6],[Math.sin(a+.75)*5.4,SPIRE.top+17,Math.cos(a+.75)*5.4],[Math.sin(a+1.2)*.7,SPIRE.top+24,Math.cos(a+1.2)*.7]],[.48,.4,.3,.16],{sides:7,steps:18,paint:(t)=>col('#e9b9a2').lerp(col('#fff0df'),t)}))}
  crown.push(loft([[0,SPIRE.top+23,0],[0,SPIRE.top+25,0],[0,SPIRE.top+31,0]],[.9,.6,0],{sides:10,steps:8,up:[0,0,1],paint:'#fff0df'}));
  // The listening horn: a great shell on a post, its mouth turned to the sky.
  crown.push(loft([[0,SPIRE.top,-3],[0,SPIRE.top+1.05,-3]],[.16,.1],{sides:8,steps:2,up:[0,0,1],paint:brass}),loft([[0,SPIRE.top+1.25,-2.35],[0,SPIRE.top+1.15,-2.9],[0,SPIRE.top+1.7,-3.6],[0,SPIRE.top+3,-3.9]],[.06,.13,.34,1.15],{sides:18,steps:18,up:[1,0,0],paint:(t,a)=>col('#f3ddcf').lerp(col('#e2506a'),.3+.3*Math.sin(a*9))}));
  add(moved(join(crown),S.x,Sy,S.z),both);
  marks.push({id:'horn',x:S.x,y:Sy+SPIRE.top+1.2,z:S.z-2.4,r:2.6},{id:'cups',x:S.x-.5,y:Sy+p1+.7,z:S.z-.3,r:2.4});
  // Two hundred round windows, outside and in.
  const win=new THREE.CircleGeometry(.44,14),rim=new THREE.TorusGeometry(.5,.09,6,16),wins=new THREE.InstancedMesh(win,amber,200),winIn=new THREE.InstancedMesh(new THREE.CircleGeometry(.2,10),amber,200),rims=new THREE.InstancedMesh(solid(rim,'#b97468'),both,200),o=new THREE.Object3D();rims.geometry.setAttribute('sway',new THREE.BufferAttribute(new Float32Array(rim.attributes.position.count),1));
  for(let i=0;i<200;i++){const t=i/200,y=5.6+t*29,a=.42+i*2.39996,q=skin(y)*(1+.045*Math.cos(a*6-y*.32));o.scale.setScalar(.75+.5*((i*7)%10)/10);o.position.set(S.x+Math.sin(a)*(q+.12),Sy+y,S.z+Math.cos(a)*(q+.12));o.rotation.set(0,a,0);o.updateMatrix();wins.setMatrixAt(i,o.matrix);rims.setMatrixAt(i,o.matrix);
   o.position.set(S.x+Math.sin(a)*(W-.04),Sy+Math.min(y,34.6),S.z+Math.cos(a)*(W-.04));o.rotation.set(0,a+Math.PI,0);o.updateMatrix();winIn.setMatrixAt(i,o.matrix)}
  group.add(wins,winIn,rims);
  // Door arch and the short passage behind it.
  const arch=[loft([[-2.05,-.6,0],[-2,2.6,0],[-1.2,4.5,0],[0,5.1,0],[1.2,4.5,0],[2,2.6,0],[2.05,-.6,0]],[.42,.4,.38,.44,.38,.4,.42],{sides:8,steps:30,up:[0,0,1],paint:'#e9b9a2'})];arch[0].translate(0,0,14.45);
  for(const s of[1,-1])arch.push(solid(new THREE.BoxGeometry(.3,5,4.6),'#c99f92',{p:[s*2.02,2.4,12.3]}));arch.push(solid(new THREE.BoxGeometry(4.3,.3,4.6),'#c99f92',{p:[0,4.45,12.3]}),solid(new THREE.BoxGeometry(4,.1,5),'#d9b996',{p:[0,-.02,12.6]}));
  add(moved(join(arch),S.x,Sy,S.z),inside);
  for(const s of[1,-1])lamp(S.x+s*2.9,Sy+3.4,S.z+14.9,1.1);lamp(S.x,Sy+SPIRE.top+4.5,S.z,2);lamp(S.x,Sy+SPIRE.top+22.6,S.z,5,'#ffcf8a',2);
  for(let i=0;i<9;i++){const a=i/9*SPIRE.turns*TAU+.6;lamp(S.x+Math.sin(a)*(W-.3),Sy+SPIRE.rise*a/TAU+2.3,S.z+Math.cos(a)*(W-.3),.7,'#ffb45e',.8)}
 }
 // ---- 2. The Ribs: something enormous lay down here
 const R=PLACES.ribs;
 {
  const parts:THREE.BufferGeometry[]=[],paint=(t:number)=>col(bone).lerp(col('#cdb79f'),Math.abs(t-.5)),L=62;
  const spine:V3[]=Array.from({length:12},(_,i)=>{const t=i/11,x=mix(L/2,-L/2-10,t);return[x,mix(13.2,1.2,ease(.45,1,t))+Math.sin(t*3)*1.1,Math.sin(t*2.6)*3]});
  parts.push(loft(spine,[.7,.95,1,1,1,1,.9,.8,.7,.5,.35,.12],{sides:9,steps:66,paint,ripple:(t)=>1+.32*Math.abs(Math.sin(t*66*Math.PI/2))}));
  const curve=new THREE.CatmullRomCurve3(spine.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  for(let i=0;i<11;i++){const t=.05+i*.063,p=curve.getPoint(t),w=[7.5,9.2,10.2,10.6,10.6,10.2,9.6,8.7,7.6,6.4,5][i];for(const s of[1,-1]){
   const gx=R.x+p.x-1.2,gz=R.z+p.z+s*w*.82,gy=G(gx,gz)-G(R.x,R.z);
   parts.push(loft([[p.x,p.y,p.z],[p.x-.2,p.y+.3,p.z+s*w*.55],[p.x-.6,p.y*.62,p.z+s*w*1.05],[p.x-1.2,gy-.6,p.z+s*w*.82]],[.42,.5,.44,.26],{sides:8,steps:20,up:[1,0,0],paint}));posts.push({x:gx,z:gz,r:.55,lo:-99,hi:99})}
   if(i%2===1){lamp(R.x+p.x,G(R.x,R.z)+p.y-3.2,R.z+p.z,1.2);parts.push(loft([[p.x,p.y-.5,p.z],[p.x,p.y-3,p.z]],[.025,.025],{sides:4,steps:1,up:[1,0,0],paint:wood2}))}}
  // The skull: a long beak, a high brow and two hollow eyes.
  const hx=L/2+2;parts.push(loft([[hx-1,12.2,0],[hx+3,10.2,0],[hx+8,6.6,0],[hx+15,3,0],[hx+23,.6,0]],[[1.6,1.6],[4.4,3.4],[4,2.3],[2.3,1.1],[.5,.3]],{sides:18,steps:26,paint}));
  for(const s of[1,-1]){parts.push(loft([[hx+3,8,s*4.4],[hx+7,3.6,s*5.4],[hx+14,.9,s*4],[hx+22,.2,s*1]],[.5,.6,.5,.25],{sides:8,steps:18,paint}));parts.push(solid(new THREE.SphereGeometry(1.05,14,10),'#3a2f3a',{p:[hx+4.6,9.6,s*3.6],s:[1,1,.5]}));for(const q of[4,8,12,16,20])posts.push({x:R.x+hx+q+1,z:R.z+s*mix(5.2,1.2,(q-4)/16),r:1.1,lo:-99,hi:99})}
  add(moved(join(parts),R.x,G(R.x,R.z),R.z),both);
  const sw=curve.getPoint(.05+5*.063),swing=new THREE.Group(),sy=sw.y-.4;swing.position.set(R.x+sw.x,G(R.x,R.z)+sy,R.z+sw.z);
  const seat=new THREE.Mesh(join([solid(new THREE.BoxGeometry(.3,.06,1.1),wood,{p:[0,.72-sy,0]}),...[.5,-.5].map(z=>loft([[0,0,z*.7],[0,.72-sy,z]],[.022,.022],{sides:5,steps:1,up:[1,0,0],paint:brass}))]),both);seat.castShadow=true;swing.add(seat);group.add(swing);
  const push={v:0,a:.12};ticks.push((dt)=>{push.v+=(-push.a*.9-push.v*.06)*dt;push.a+=push.v*dt;if(Math.abs(push.a)<.05&&Math.abs(push.v)<.04)push.v+=.02;swing.rotation.z=push.a});
  marks.push({id:'swing',x:R.x+sw.x,y:G(R.x,R.z)+1,z:R.z+sw.z,r:2.8});reactions.swing=()=>{push.v+=.62};
 }
 // ---- 3. The Still Pool: a mirror that shows another sky
 const P=PLACES.pool,Py=G(P.x+25,P.z)-.42;
 {
  const water=new THREE.Mesh(new THREE.CircleGeometry(21.6,72).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{uTime:U.time,uCam:U.cam},vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform float uTime;uniform vec3 uCam;varying vec3 vW;
#include <common>
float star(vec2 p,float n){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(41.3,289.1))+n)*45758.5);f+=.6*(vec2(fract(h*17.),fract(h*91.))-.5);return step(.62,h)*(1.-smoothstep(0.,max(.001,.13*h),length(f)))*(.7+.3*sin(uTime*(1.+h*2.)+h*60.));}
void main(){vec3 v=normalize(vW-uCam);vec2 c=vW.xz-vec2(${P.x.toFixed(1)},${P.z.toFixed(1)});float d=length(c);vec2 rip=vec2(sin(d*2.2-uTime*1.3),cos(d*1.7-uTime))*.012*smoothstep(0.,6.,d);
vec3 q=normalize(vec3(v.x+rip.x,-v.y,v.z+rip.y));vec2 s=q.xz/(q.y+.22);float axis=(s.x*.7+s.y*.7+.25*sin(s.x*3.))*1.7;float band=exp(-axis*axis);
vec3 col3=mix(vec3(.16,.12,.36),vec3(.012,.02,.09),smoothstep(0.,.7,q.y));col3+=band*vec3(.2,.13,.33)*(.7+.3*sin(s.x*9.+s.y*7.));
col3+=vec3(1.,.95,.86)*(star(s*13.,1.)*1.5+star(s*27.,2.)+star(s*50.,3.)*(.4+band));col3+=vec3(1.,.62,.5)*exp(-q.y*9.)*.7;
// The pool keeps its star field below the surface. At grazing angles it reflects the horizon.
float fr=.02037+.97963*pow(1.-clamp(q.y,0.,1.),5.);
float shore=smoothstep(20.6,21.6,d);
col3=mix(col3,vec3(.85,.72,.66),fr+(1.-fr)*shore*.45);gl_FragColor=vec4(col3,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));water.position.set(P.x,Py,P.z);group.add(water);
  const parts:THREE.BufferGeometry[]=[];for(let i=0;i<34;i++){const a=i/34*TAU+r()*.1,q=22+r()*1.1,s=.7+r()*.8,x=P.x+Math.sin(a)*q,z=P.z+Math.cos(a)*q;parts.push(solid(new THREE.DodecahedronGeometry(s,0),i%3?stone:stone2,{p:[x,G(x,z)+s*.12,z],r:[r()*3,r()*3,0],s:[1,.55,1.1]}))}
  for(let i=0;i<9;i++){const q=20-i*2,x=P.x+q,z=P.z+Math.sin(i*1.3)*.9;parts.push(solid(new THREE.CylinderGeometry(.8,.66,.9,9),stone,{p:[x,Py-.36,z],r:[0,i,0]}))}
  parts.push(solid(new THREE.CylinderGeometry(2.2,2.7,1.2,16),stone,{p:[P.x,Py-.38,P.z]}));
  for(let i=0;i<3;i++){const a=.6+i*TAU/3,x=P.x+Math.sin(a)*27,z=P.z+Math.cos(a)*27;parts.push(loft([[x,G(x,z)-.4,z],[x+.1,G(x,z)+1.6,z],[x,G(x,z)+3.1,z]],[.5,.3,.22],{sides:8,steps:8,up:[1,0,0],paint:stone}));lamp(x,G(x,z)+3.45,z,1.1);posts.push({x,z,r:.6,lo:-99,hi:99})}
  add(join(parts));marks.push({id:'pool',x:P.x,y:Py+.4,z:P.z,r:2.6});
 }
 // ---- 4. The Hollow Shell: dark, curled, and lived in
 const Q=PLACES.shell,Qy=G(Q.x,Q.z),hares:ReturnType<typeof hare>[]=[];
 {
  const paint=(t:number,a:number)=>{const s=Math.sin(a*1+t*26);return col('#f0d3c0').lerp(col('#c9727a'),ease(.1,.9,s)*.65).lerp(col('#7fa9ab'),ease(.55,1,t)*.5)};
  const pts=SHELL.map(p=>[p.x,p.r*.42,p.z] as V3),tube=loft(pts,SHELL.map(p=>p.r),{sides:30,steps:150,paint,ripple:(t,a)=>1+.05*Math.sin(t*120)+(Math.sin(a)>.2?.05*Math.sin(a*12):0)});
  const last=SHELL[48],cap=solid(new THREE.SphereGeometry(last.r*1.02,18,12),'#a7b9b4',{p:[last.x,last.r*.42,last.z]}),lip=loft(Array.from({length:17},(_,i)=>{const a=i/16*Math.PI*1.12-.19,p=SHELL[0],n=SHELL[1],dx=n.x-p.x,dz=n.z-p.z,l=Math.hypot(dx,dz),sx=dz/l,sz=-dx/l;return[p.x+sx*Math.cos(a)*p.r,p.r*.42+Math.sin(a)*p.r,p.z+sz*Math.cos(a)*p.r] as V3}),Array.from({length:17},()=>.62),{sides:9,steps:44,paint:'#f7e4d4'});
  const spikes=Array.from({length:15},(_,i)=>{const p=SHELL[3+i*3],l=Math.hypot(p.x,p.z)||1,h=p.r*1.34;return loft([[p.x,h,p.z],[p.x*1.08,h+p.r*.45,p.z*1.08],[p.x*(1+.24*p.r/l*3),h+p.r*.75,p.z*(1+.24*p.r/l*3)]],[p.r*.2,p.r*.11,0],{sides:8,steps:7,paint:'#f0d3c0'})});
  const crown=loft([[0,7.6,0],[.3,9.6,.2],[.1,13,0],[-.2,17,-.1],[0,21.5,0]],[13.4,10.6,6.6,3,0],{sides:36,steps:60,up:[0,0,1],paint:(t,a)=>col('#f0d3c0').lerp(col('#c9727a'),ease(.2,.95,Math.sin(a+t*24))*.6).lerp(col('#fff3e2'),t*.5),ripple:(t,a)=>1+.09*Math.sin(a+t*24)+.035*Math.sin(a*14)});
  const m=add(moved(join([tube,cap,lip,crown,...spikes]),Q.x,Qy,Q.z),both);m.castShadow=true;
  // Walls: a row of posts along each side of the curl.
  for(let i=0;i<48;i++)for(let j=0;j<2;j++){const a=SHELL[i],b=SHELL[i+1],t=j/2,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),q=mix(a.r,b.r,t),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);for(const s of[1,-1])posts.push({x:Q.x+x+s*dz/l*(q*.95+.55),z:Q.z+z-s*dx/l*(q*.95+.55),r:.95,lo:-99,hi:Qy+q*1.5})}
  posts.push({x:Q.x+last.x,z:Q.z+last.z,r:.5,lo:-99,hi:99});
  const pearl=new THREE.Mesh(new THREE.SphereGeometry(.55,24,18),glowMaterial('#dff4ff'));pearl.position.set(Q.x+last.x,Qy+.95,Q.z+last.z);group.add(pearl);add(moved(loft([[0,-.2,0],[0,.35,0],[0,.55,0]],[.8,.5,.6],{sides:12,steps:6,up:[0,0,1],paint:'#c9727a'}),Q.x+last.x,Qy,Q.z+last.z),inside);
  lamp(pearl.position.x,pearl.position.y,pearl.position.z,3.2,'#a8e4ff',2.2);ticks.push((_,time)=>pearl.scale.setScalar(1+.04*Math.sin(time*1.1)));
  marks.push({id:'pearl',x:pearl.position.x,y:Qy+1,z:pearl.position.z,r:2.6});
  for(const[i,k]of[14,21,28,34,40].entries()){const p=SHELL[k],n=SHELL[k+1],l=Math.hypot(n.x-p.x,n.z-p.z),s=(i%2?1:-1)*p.r*.5,h=hare(Q.x+p.x+(n.z-p.z)/l*s,Qy,Q.z+p.z-(n.x-p.x)/l*s,i);hares.push(h);group.add(h.root);lamps.push(h.lamp)}
  // Glowing caps along the walls so the dark has depth.
  const caps:THREE.BufferGeometry[]=[];for(let i=0;i<70;i++){const k=6+Math.floor(r()*41),p=SHELL[k],n=SHELL[k+1]??p,l=Math.hypot(n.x-p.x,n.z-p.z)||1,s=(r()<.5?1:-1)*p.r*(.72+r()*.13),x=p.x+(n.z-p.z)/l*s,z=p.z-(n.x-p.x)/l*s,h=.12+r()*.34;caps.push(solid(new THREE.SphereGeometry(h*.55,8,5,0,TAU,0,1.6),'#ffffff',{p:[x,h,z],s:[1,.7,1]}))}
  add(moved(join(caps),Q.x,Qy,Q.z),blue,false);
 }
 // ---- 5. The Tide Gate: opens only while the pearl stands overhead
 const T=PLACES.gate,Ty=G(T.x,T.z),gate={open:0,inside:false};
 {
  const parts:THREE.BufferGeometry[]=[],rad=17;
  for(let i=0;i<9;i++){const a=(i+.5)/9*TAU;if(Math.abs(a-Math.PI)<.5)continue;const x=Math.sin(a)*rad,z=Math.cos(a)*rad,h=5+1.8*Math.sin(i*2.3),y=G(T.x+x,T.z+z)-Ty;parts.push(loft([[x,y-1,z],[x*.99,y+h*.5,z*.99],[x*.97,y+h,z*.97]],[[1.1,.6],[1,.5],[.6,.35]],{sides:7,steps:8,up:[-x/rad,0,-z/rad],paint:(t)=>col(stone2).lerp(col('#d8c6b8'),t)}));posts.push({x:T.x+x,z:T.z+z,r:1.15,lo:-99,hi:99})}
  // Door ring faces south; the round room stands behind it.
  parts.push(solid(new THREE.TorusGeometry(3.15,.55,12,48),'#e9d8c2',{p:[0,2.75,0]}),solid(new THREE.TorusGeometry(3.15,.14,8,48),brass,{p:[0,2.75,.52]}));
  const room=8,roomZ=-8.3,shellG=new THREE.SphereGeometry(room+.6,48,22,0,TAU,0,1.72);{const ix=shellG.index!,p=shellG.attributes.position,keep:number[]=[];for(let i=0;i<ix.count;i+=3){const c=[0,1,2].map(j=>ix.getX(i+j)),x=c.reduce((s,k)=>s+p.getX(k),0)/3,y=c.reduce((s,k)=>s+p.getY(k),0)/3,z=c.reduce((s,k)=>s+p.getZ(k),0)/3;if(z>0&&Math.hypot(x,y-2)<2.75)continue;keep.push(...c)}shellG.setIndex(keep)}
  parts.push(solid(shellG,'#b9a79f',{p:[0,.4,roomZ]}));for(let i=0;i<26;i++){const a=.5+i/25*(TAU-1),s=.9+r()*.9;parts.push(solid(new THREE.DodecahedronGeometry(s,0),i%2?stone:stone2,{p:[Math.sin(a)*(room+2.2),.2,roomZ+Math.cos(a)*(room+2.2)],r:[r()*3,r()*3,0]}))}
  parts.push(solid(new THREE.CylinderGeometry(room+.4,room+.4,.2,40),'#cdb6a4',{p:[0,.02,roomZ]}));
  add(moved(join(parts),T.x,Ty,T.z),both);
  const door=new THREE.Group();door.position.set(T.x,Ty+2.75,T.z);const face=[solid(new THREE.CylinderGeometry(2.72,2.72,.4,48),'#a9908a',{r:[Math.PI/2,0,0]}),solid(new THREE.TorusGeometry(1.5,.09,8,40),'#fff3df',{p:[0,0,.24]}),solid(new THREE.SphereGeometry(.62,20,12),'#fff3df',{p:[0,0,.16],s:[1,1,.4]}),...Array.from({length:12},(_,i)=>solid(new THREE.BoxGeometry(.09,.5,.08),brass,{p:[Math.sin(i/12*TAU)*2.2,Math.cos(i/12*TAU)*2.2,.22],r:[0,0,-i/12*TAU]}))];
  const doorMesh=new THREE.Mesh(join(face),both);doorMesh.castShadow=true;door.add(doorMesh);group.add(door);const seal=new THREE.Mesh(new THREE.TorusGeometry(1.5,.05,8,48),glowMaterial('#fff0c8'));seal.position.z=.34;door.add(seal);
  // The names: drawn once by the browser's own text, on a curved wall.
  const cv=document.createElement('canvas');cv.width=2048;cv.height=512;const cx=cv.getContext('2d')!;cx.fillStyle='#6f5a60';cx.fillRect(0,0,2048,512);const a1=['Se','Ma','Io','Tha','Ru','Ele','No','Vi','Ora','Li','Ka','Una','Bre','Do','Fi','Ye'],a2=['lu','ren','mi','sa','vane','dor','li','ta','neth','ro','wen','ka','sil'],a3=['','','a','n','e','is','o'];cx.font='26px Georgia,serif';cx.textAlign='center';const pick=(l:string[])=>l[Math.floor(r()*l.length)];
  for(let y=0;y<12;y++)for(let x=0;x<14;x++){if(y===11&&x===13)continue;cx.fillStyle=`rgba(255,${214+Math.floor(r()*30)},170,${.62+r()*.38})`;cx.fillText(pick(a1)+pick(a2)+pick(a3),73+x*146,46+y*39)}cx.strokeStyle='rgba(255,220,170,.5)';cx.beginPath();cx.moveTo(1920,482);cx.lineTo(2024,482);cx.stroke();
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=THREE.RepeatWrapping;tex.repeat.x=-1;const wall=new THREE.Mesh(new THREE.CylinderGeometry(room-.15,room-.15,3.8,64,1,true,.52,TAU-1.04),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,color:'#d8c3b4'}));wall.position.set(T.x,Ty+2.3,T.z+roomZ);group.add(wall);
  for(let i=0;i<6;i++){const a=.75+i/5*(TAU-1.5);lamp(T.x+Math.sin(a)*(room-1.1),Ty+4.7,T.z+roomZ+Math.cos(a)*(room-1.1),.8)}
  add(moved(loft([[0,-.1,0],[0,.5,0],[0,.62,0]],[1.2,.8,.95],{sides:20,steps:6,up:[0,0,1],paint:'#d8c6b8'}),T.x,Ty,T.z+roomZ),inside);lamp(T.x,Ty+1.5,T.z+roomZ,1.3,'#fff0c8',.3);
  marks.push({id:'names',x:T.x,y:Ty+1.2,z:T.z+roomZ,r:5.5});posts.push({x:T.x,z:T.z+roomZ,r:1.1,lo:-99,hi:99});
  ticks.push((dt,time,s)=>{const d=Math.hypot(s.me.x-T.x,s.me.z-T.z-roomZ);gate.inside=d<room+1.4;const want=s.high||(gate.inside&&gate.open>.2)?1:0;gate.open+=clamp(want-gate.open,-dt*.3,dt*.3);const e=ease(0,1,gate.open);door.position.x=T.x+e*5.5;doorMesh.rotation.z=seal.rotation.z=-e*2.02;seal.scale.setScalar(1+.02*Math.sin(time*2));});
 }
 /** Round walls: the Spire and the room of names. Returns through its argument. */
 const walls=(p:Body,rad:number)=>{
  let dx=p.x-S.x,dz=p.z-S.z,d=Math.hypot(dx,dz);
  if(d<16&&p.y<Sy+60){
   const inDoor=Math.abs(dx)<SPIRE.door-rad*.4&&dz>0&&p.y<Sy+3;
   if(rad>.6){if(d<14.4+rad){const k=(14.4+rad)/Math.max(d,.01);p.x=S.x+dx*k;p.z=S.z+dz*k}}
   else if(!inDoor){if(dz>0&&Math.abs(dx)<1.9&&p.y<Sy+3&&d>9.6&&d<14.9)p.x=S.x+Math.sign(dx)*(SPIRE.door-rad*.4-.01);else if(d>12.2){const k=(14.5+rad)/d;if(d<14.5+rad){p.x=S.x+dx*k;p.z=S.z+dz*k}}else{const lim=SPIRE.wall-rad;if(d>lim){p.x=S.x+dx*lim/d;p.z=S.z+dz*lim/d}}}
  }
  const cz=T.z-8.3;dx=p.x-T.x;dz=p.z-cz;d=Math.hypot(dx,dz);
  if(d<11+rad){const way=gate.open>.75&&Math.abs(dx)<2-rad*.5&&dz>0&&rad<.6;if(!way){if(d>8.3){const k=9.5+rad;if(d<k){p.x=T.x+dx*k/d;p.z=cz+dz*k/d}}else{const k=7.3-rad;if(d>k){p.x=T.x+dx*k/d;p.z=cz+dz*k/d}}}}
 };
 // ---- Between the places
 {
  const parts:THREE.BufferGeometry[]=[],at=(x:number,z:number)=>G(x,z);
  // The first stone, with cut lines.
  const s=SPOTS.stone,sy=at(s.x,s.z);parts.push(loft([[s.x,sy-.5,s.z],[s.x+.05,sy+.9,s.z],[s.x,sy+1.9,s.z-.1]],[[.85,.34],[.75,.3],[.4,.2]],{sides:9,steps:9,up:[0,0,1],paint:(t)=>col(stone2).lerp(col('#dccabb'),t)}));for(let i=0;i<4;i++)parts.push(solid(new THREE.BoxGeometry(.85-.1*(i%3),.035,.05),'#4c4148',{p:[s.x-.04*(i%2),sy+1.35-i*.17,s.z+.3-.0*i]}));posts.push({x:s.x,z:s.z,r:.8,lo:-99,hi:99});marks.push({id:'stone',x:s.x,y:sy+1,z:s.z+.5,r:3});
  // An anchor, and a chain that goes up and does not stop.
  const A=SPOTS.anchor,ay=at(A.x,A.z);parts.push(...[loft([[0,-1,0],[1.2,4,.4],[2.4,9,.8]],[.42,.36,.3],{sides:9,steps:8,up:[0,0,1],paint:'#59636b'}),loft([[-3.6,1.6,-1],[-2.4,-.2,-.5],[0,-1,0],[2.6,-.6,.6],[4,1.2,1.1]],[.1,.42,.5,.42,.1],{sides:9,steps:18,paint:'#59636b'}),solid(new THREE.TorusGeometry(.75,.17,8,20),'#59636b',{p:[2.6,9.8,.85],r:[0,.4,0]}),loft([[.9,7.6,-1],[2.1,7.9,.7],[3.3,8.2,2.4]],[.16,.24,.16],{sides:7,steps:6,paint:'#7a4c44'})].map(g=>moved(g.rotateX(-.12),A.x,ay+1.5,A.z,.5)));posts.push({x:A.x,z:A.z,r:1.4,lo:-99,hi:99});
  const link=join([solid(new THREE.TorusGeometry(.62,.15,7,16),'#6b757c',{s:[.72,1.15,1]})]),chain=new THREE.InstancedMesh(link,out,118),o=new THREE.Object3D(),hook=new THREE.Vector3(2.6,10.75,.85).applyAxisAngle(new THREE.Vector3(1,0,0),-.12).applyAxisAngle(new THREE.Vector3(0,1,0),.5).add(new THREE.Vector3(A.x,ay+1.6,A.z));for(let i=0;i<118;i++){o.position.set(hook.x+Math.sin(i*.05)*1.6,hook.y+i*1.08,hook.z+Math.sin(i*.037)*2.2);o.rotation.set(0,i%2?Math.PI/2:0,0);o.updateMatrix();chain.setMatrixAt(i,o.matrix)}chain.frustumCulled=false;chain.castShadow=true;group.add(chain);marks.push({id:'anchor',x:A.x,y:ay+1.4,z:A.z,r:4.2});
  // A boat on a hilltop.
  const B=SPOTS.boat,by=at(B.x,B.z),hull=loft([[0,.9,-3],[0,.55,-1.9],[0,.42,0],[0,.55,1.9],[0,1.1,3.3]],[[.35,.4],[1,.62],[1.25,.72],[.95,.68],[.05,.35]],{sides:16,steps:22,paint:(t,a)=>col(Math.sin(a)>-.15?'#e9d9bf':'#2f7f80')});{const p=hull.attributes.position,I=hull.index!.array,k:number[]=[];for(let i=0;i<I.length;i+=3){const y=(p.getY(I[i])+p.getY(I[i+1])+p.getY(I[i+2]))/3,z=p.getZ(I[i]);if(y<.86+.05*z*z*.6)k.push(I[i],I[i+1],I[i+2])}hull.setIndex(k)}
  const boat=[hull,solid(new THREE.BoxGeometry(2,.07,.4),wood,{p:[0,.72,-.7]}),solid(new THREE.BoxGeometry(1.9,.07,.4),wood,{p:[0,.72,1]}),loft([[0,.2,.3],[.05,2.6,.3],[.1,4.8,.25]],[.08,.065,.03],{sides:6,steps:5,up:[0,0,1],paint:wood}),loft([[.2,1,-.9],[.3,.95,1.6]],[.035,.035],{sides:5,steps:1,paint:wood})];parts.push(moved(join(boat).rotateZ(.13),B.x,by-.1,B.z,.7,1.35));posts.push({x:B.x,z:B.z,r:2.1,lo:-99,hi:99});
  const mx=B.x+5.4,mz=B.z+4.2,my=at(mx,mz);parts.push(solid(new THREE.CylinderGeometry(.13,.16,1.5,8),wood2,{p:[mx,my+.5,mz]}),loft([[mx,my+1,mz],[mx-1.1,my+.35,mz-.6],[B.x+2.8,by+1.3,B.z+3.4]],[.04,.04,.04],{sides:5,steps:10,paint:brass}));lamp(mx,my+1.5,mz,.8);marks.push({id:'boat',x:mx,y:my+1,z:mz,r:3.4});
  // A bell buoy, aground.
  const Y=SPOTS.buoy,yy=at(Y.x,Y.z),bell=new THREE.Group();const frame=[loft([[0,-.8,0],[0,.3,0],[0,.9,0]],[.9,1.35,1.15],{sides:18,steps:8,up:[0,0,1],paint:(t)=>col(t>.45&&t<.75?'#f3e6d2':'#c9455d')}),solid(new THREE.CylinderGeometry(1.15,1.15,.06,18),'#7a4c44',{p:[0,.9,0]}),...[0,1,2,3].map(i=>{const a=i/4*TAU+.4;return loft([[Math.sin(a)*.95,.9,Math.cos(a)*.95],[Math.sin(a)*.4,3.1,Math.cos(a)*.4]],[.055,.05],{sides:6,steps:2,up:[1,0,.3],paint:'#59636b'})}),solid(new THREE.SphereGeometry(.2,10,8),'#59636b',{p:[0,3.25,0]})];parts.push(moved(join(frame).rotateX(.16),Y.x,yy,Y.z));
  bell.position.set(Y.x,yy+2.72,Y.z+.42);const bm=new THREE.Mesh(join([loft([[0,0,0],[0,-.12,0],[0,-.5,0],[0,-.68,0]],[.05,.2,.27,.4],{sides:16,steps:12,up:[0,0,1],paint:brass}),solid(new THREE.SphereGeometry(.08,8,6),'#59636b',{p:[0,-.7,0]})]),both);bell.add(bm);group.add(bell);posts.push({x:Y.x,z:Y.z,r:1.4,lo:-99,hi:99});marks.push({id:'bell',x:Y.x,y:yy+1.2,z:Y.z,r:3.6});const ring={t:9};reactions.bell=()=>{ring.t=0};ticks.push((dt)=>{ring.t+=dt;bell.rotation.x=.55*Math.exp(-ring.t*.5)*Math.sin(ring.t*5)});
  // A small lighthouse at the edge of the land.
  const L=SPOTS.lamp,ly=at(L.x,L.z);parts.push(...[loft([[0,-1,0],[0,1,0],[0,5,0],[0,6.6,0]],[1.7,1.5,1.05,1],{sides:16,steps:22,up:[0,0,1],paint:(t,a)=>col(Math.sin(t*22+a)>.35?'#c9455d':'#f7ecdc')}),solid(new THREE.CylinderGeometry(1.45,1.3,.2,16),'#7a4c44',{p:[0,6.65,0]}),...[0,1,2,3,4,5].map(i=>solid(new THREE.CylinderGeometry(.05,.05,1.3,5),'#59636b',{p:[Math.sin(i*TAU/6)*.85,7.35,Math.cos(i*TAU/6)*.85]})),solid(new THREE.ConeGeometry(1.25,1,16),'#c9455d',{p:[0,8.45,0]})].map(g=>moved(g,L.x,ly,L.z)));posts.push({x:L.x,z:L.z,r:1.75,lo:-99,hi:99});lamp(L.x,ly+7.35,L.z,3.6,'#ffcf8a',2);const lens=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),amber);lens.position.set(L.x,ly+7.35,L.z);group.add(lens);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,4.2,46,16,1,true).rotateX(-Math.PI/2).translate(0,0,23),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:1}},vertexShader:'varying float vZ;void main(){vZ=position.z/46.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uA;varying float vZ;void main(){gl_FragColor=vec4(vec3(1.,.72,.4)*pow(1.-vZ,1.6)*uA,1.);}'}));beam.position.copy(lens.position);group.add(beam);ticks.push((dt,_,s)=>{beam.rotation.y+=dt*.35;beam.rotation.x=-.06;(beam.material as THREE.ShaderMaterial).uniforms.uA.value=.05+.3*s.night});marks.push({id:'lamp',x:L.x,y:ly+1,z:L.z,r:4});
  // The post where another stag still waits.
  const W=SPOTS.stag,wy=at(W.x,W.z);parts.push(solid(new THREE.CylinderGeometry(.1,.13,1.7,8),wood2,{p:[W.x+1.2,wy+.7,W.z+1.5]}),loft([[W.x+1.2,wy+1.35,W.z+1.5],[W.x+.6,wy+.8,W.z+1.35],[W.x+.05,wy+1.9,W.z+1.25]],[.02,.02,.02],{sides:4,steps:10,paint:'#c9455d'}));lamp(W.x+1.2,wy+1.85,W.z+1.5,.8);
  add(join(parts),both);
  // A few old lanterns mark the worn way from the start to the Spire.
  const way:THREE.BufferGeometry[]=[];for(let i=0;i<7;i++){const z=START.z-26-i*21,x=9*Math.sin(z/34)+(i%2?3.4:-3.4),y=at(x,z);way.push(loft([[x,y-.4,z],[x+.05,y+1.3,z],[x+(i%2?-.35:.35),y+2.2,z]],[.09,.07,.04],{sides:6,steps:7,up:[0,0,1],paint:wood2}));lamp(x+(i%2?-.35:.35),y+1.95,z,.9)}add(join(way));
 }
 const waiting=buildStag({rider:false});waiting.pos.set(SPOTS.stag.x,G(SPOTS.stag.x,SPOTS.stag.z),SPOTS.stag.z);waiting.yaw=.25;waiting.pose(.016,0,land);group.add(waiting.root);posts.push({x:SPOTS.stag.x,z:SPOTS.stag.z,r:.8,lo:-99,hi:99});marks.push({id:'stag',x:SPOTS.stag.x,y:waiting.pos.y+1.2,z:SPOTS.stag.z,r:4});
 ticks.push((dt,time,s)=>{const d=Math.hypot(s.me.x-SPOTS.stag.x,s.me.z-SPOTS.stag.z);if(d>140)return;const a=Math.atan2(s.me.x-SPOTS.stag.x,s.me.z-SPOTS.stag.z)-waiting.yaw;waiting.look=d<16?clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1,1):0;waiting.pose(dt,time,land,0,d>16)});
 ticks.push((dt,time,s)=>{for(const h of hares)h.tick(dt,time,s.me)});

 // ---- Lamps: one draw for every bulb and halo, and a few real lights that move to the nearest ones.
 const n=lamps.length,lp=new Float32Array(n*3),lc=new Float32Array(n*3),ls=new Float32Array(n*2);const fill=()=>{lamps.forEach((l,i)=>lp.set([l.x,l.y,l.z],i*3))};fill();lamps.forEach((l,i)=>{const c=col(l.c);lc.set([c.r,c.g,c.b],i*3);ls.set([l.size,(i*7.31)%6.28],i*2)});
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('color',new THREE.BufferAttribute(lc,3));lg.setAttribute('kind',new THREE.BufferAttribute(ls,2));
 const haloU={uTime:U.time,uScale:{value:600},uNight:{value:0}},halos=new THREE.Points(lg,new THREE.ShaderMaterial({uniforms:haloU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec2 kind;attribute vec3 color;uniform float uTime,uScale,uNight;varying vec3 vC;varying float vF;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z;vF=(.82+.1*sin(uTime*7.+kind.y*9.)+.08*sin(uTime*13.+kind.y*5.))*(1.-smoothstep(170.,420.,d));vC=color*(.55+.6*uNight);v.z+=.3;gl_Position=projectionMatrix*v;gl_PointSize=clamp(uScale*kind.x*2.3/d,2.,420.);}`,
  fragmentShader:`varying vec3 vC;varying float vF;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4)*.6+smoothstep(.13,.06,d)*1.5;gl_FragColor=vec4((vC+smoothstep(.12,.0,d)*.5)*a*vF,1.);
#include <colorspace_fragment>
}`}));halos.frustumCulled=false;group.add(halos);
 const lights=[0,1,2].map(()=>{const l=new THREE.PointLight('#ffb45e',0,19,1.6);group.add(l);return l});
 let clock=0,nearest:Lamp[]=[];
 const light=(dt:number,time:number,me:Body,night:number,on:number)=>{
  clock-=dt;if(clock<0){clock=.2;nearest=lamps.map(l=>({l,d:(l.x-me.x)**2+(l.y-me.y)**2*1.4+(l.z-me.z)**2})).sort((a,b)=>a.d-b.d).slice(0,3).map(e=>e.l)}
  lights.forEach((o,i)=>{const l=nearest[i];if(!l||i>=on){o.intensity=0;return}const d=Math.hypot(l.x-me.x,l.y-me.y,l.z-me.z);o.position.set(l.x,l.y,l.z);o.color.set(l.c);o.intensity=(16+14*night)*l.power*(1-ease(16,27,d))*(.9+.07*Math.sin(time*7+i*2)+.05*Math.sin(time*13.7+i))});
  for(const[i,h]of hares.entries()){const k=lamps.indexOf(h.lamp);lp.set([h.lamp.x,h.lamp.y,h.lamp.z],k*3);void i}lg.attributes.position.needsUpdate=true;haloU.uNight.value=night;
 };
 /** How deep into the dark of the Shell a point is, 0 outside to 1 at the pearl. */
 const dark=(p:Body)=>{if(Math.hypot(p.x-Q.x,p.z-Q.z)>34||p.y>Qy+8)return 0;let best=0,bd=1e9;for(const s of SHELL){const d=Math.hypot(p.x-Q.x-s.x,p.z-Q.z-s.z);if(d<bd){bd=d;best=d<s.r?s.t:0}}return ease(.02,.4,best)};
 const inSpire=(p:Body)=>p.y<Sy+SPIRE.top-1&&Math.hypot(p.x-S.x,p.z-S.z)<11.5;
 const floor=(x:number,z:number,y:number)=>{let h=G(x,z);const a=spireFloor(x-S.x,z-S.z,y-Sy);if(a>-1e8)h=Math.max(h,Sy+a);
  if(Math.hypot(x-P.x,z-P.z)<2.3)h=Math.max(h,Py+.22);else for(let i=0;i<9;i++)if(Math.hypot(x-P.x-20+i*2,z-P.z-Math.sin(i*1.3)*.9)<.95)h=Math.max(h,Py+.09);return h};
 const footing=(p:Body,meadow:number)=>{const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<21.5)return p.y>Py-.05?'stone':'water';if(Math.hypot(p.x-S.x,p.z-S.z)<14.5)return p.y>Sy+1&&Math.hypot(p.x-S.x,p.z-S.z)<SPIRE.ramp&&p.y<Sy+SPIRE.top-1?'wood':'stone';if(Math.hypot(p.x-T.x,p.z-T.z+8.3)<9)return'stone';return meadow>.4?'grass':'sand'} ;
 /** The way into the Hollow Shell, from the open sand to the pearl. */
 const shellPath=[[SHELL[0].x*2-SHELL[6].x,SHELL[0].z*2-SHELL[6].z],...SHELL.filter((_,i)=>i%3===0&&i<46).map(p=>[p.x,p.z])].map(([x,z])=>[Q.x+x,Q.z+z]);
 return{shellPath,group,lamps,posts,marks,hares,gate,waiting,walls,floor,footing,dark,inSpire,light,haloU,spireY:Sy,poolY:Py,
  react(id:FindId){reactions[id]?.()},
  tick(dt:number,time:number,s:{high:boolean;night:number;me:Body}){for(const t of ticks)t(dt,time,s)}};
}

/** A small glowing hare. It sits up and turns its head when someone comes close. */
function hare(x:number,y:number,z:number,i:number){
 const root=new THREE.Group(),skin=new THREE.MeshLambertMaterial({vertexColors:true,emissive:new THREE.Color('#1c7fc4'),emissiveIntensity:.6}),paint=(t:number,a:number)=>col('#4fb6ea').lerp(col('#d5f6ff'),ease(-.2,1,-Math.sin(a))*.8+.1*t);
 const body=new THREE.Mesh(join([loft([[0,.2,-.3],[0,.26,-.18],[0,.27,.04],[0,.27,.2]],[.03,.2,.18,.08],{sides:12,steps:14,paint}),solid(new THREE.SphereGeometry(.07,8,6),'#ffffff',{p:[0,.24,-.33]}),...[1,-1].flatMap(s=>[loft([[.11*s,.18,-.12],[.13*s,.06,-.02],[.12*s,.03,.12]],[.1,.06,.03],{sides:8,steps:6,paint:'#4fb6ea'}),loft([[.06*s,.2,.16],[.06*s,.03,.22]],[.04,.028],{sides:6,steps:3,up:[1,0,0],paint:'#8fdcff'})])]),skin);
 const head=new THREE.Group();head.position.set(0,.34,.2);head.add(new THREE.Mesh(join([loft([[0,.06,-.1],[0,.08,0],[0,.03,.12],[0,.01,.15]],[.05,.095,.055,0],{sides:12,steps:12,paint}),...[1,-1].flatMap(s=>[loft([[.035*s,.14,-.03],[.07*s,.28,-.07],[.08*s,.44,-.12]],[[.02,.03],[.02,.05],0],{sides:8,steps:9,up:[0,0,1],paint:'#a6e8ff'}),solid(new THREE.SphereGeometry(.018,8,6),'#04121c',{p:[.075*s,.09,.045]})])]),skin));
 root.add(body,head);root.position.set(x,y+.03,z);root.rotation.y=i*1.9;root.scale.setScalar(1.35);const lampO:Lamp={x,y:y+.5,z,c:'#5cc8ff',size:.85,power:.32};let up=0,yaw=root.rotation.y,hop=0;const home={x,z};
 return{root,lamp:lampO,get watching(){return up},facing:()=>root.rotation.y+head.rotation.y,
  tick(dt:number,time:number,me:Body){const dx=me.x-root.position.x,dz=me.z-root.position.z,d=Math.hypot(dx,dz),see=d<8.5;up+=((see?1:0)-up)*(1-Math.exp(-dt*3));
   const to=Math.atan2(dx,dz);let q=see?Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw)):Math.sin(time*.4+i)*.5;if(see&&Math.abs(q)>.9){yaw+=Math.sign(q)*dt*2.4;hop+=dt*9}else if(!see&&Math.sin(time*.21+i*1.7)>.97){yaw+=dt*1.6;hop+=dt*9}
   root.rotation.y=yaw;q=clamp(q,-1.1,1.1);head.rotation.y+=(q-head.rotation.y)*(1-Math.exp(-dt*5));head.position.y=.34+.13*up;head.rotation.x=(see?-.12:.25+.08*Math.sin(time*5+i)*(Math.sin(time*.5+i)>0?1:0));body.rotation.x=-.42*up;body.position.y=.03*up+Math.abs(Math.sin(hop))*.09;
   skin.emissiveIntensity=.5+.35*up+.1*Math.sin(time*1.7+i);lampO.y=y+.55+.12*up;lampO.x=home.x;lampO.z=home.z}};
}
