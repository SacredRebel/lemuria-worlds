// Everything that moves because of what the players do: gates, dials, beams, carried pieces, lit lanterns and drawn stars.
// Each frame it reads the state of the missions and shows it. It keeps no state of its own that matters.
import * as THREE from 'three';
import {dressed,lightMaterial,NOISE,SUN,U} from './materials';
import {beamYaw,GATES,TRIANGLE,type Run,type Step} from './gates';
import {COUNCIL,dice,DRAFTS,ease,figure as fig,ISLES,local,marks,TAU,turnTo,type Land,type V3} from './plan';
import {figure,type Figure} from './hero';
import type {Models} from './world3d';
import {starDir} from './sky';
export type Scene3={run:Run;/** Gates already open. */open:number;t:number;dt:number;clock:number;me:V3;speed:number;echo:V3|null;land:Land;cam:THREE.Camera;hand:THREE.Object3D;hint:boolean;finale:number;won:boolean};
const Y=new THREE.Vector3(0,1,0),A=new THREE.Vector3(),B=new THREE.Vector3(),Q=new THREE.Quaternion(),M=new THREE.Matrix4(),S=new THREE.Vector3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const between=(a:THREE.Vector3,b:THREE.Vector3,r:number)=>{const l=a.distanceTo(b);S.copy(b).sub(a).normalize();Q.setFromUnitVectors(Y,S);return M.compose(new THREE.Vector3().addVectors(a,b).multiplyScalar(.5),Q,new THREE.Vector3(r,Math.max(.001,l),r))};
export function makeStage(scene:THREE.Scene,models:Models){
 const root=new THREE.Group();root.name='stage';scene.add(root);const {props}=models,own=(n:string)=>props.get(n)!.clone(true),at=(o:THREE.Object3D,p:V3,yaw=0)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=yaw;return o};
 const isle:THREE.Group[]=ISLES.map(()=>{const g=new THREE.Group();root.add(g);return g});
 const step=(n:number,id:string)=>{const m=GATES[n-1],i=m.steps.findIndex(s=>s.id===id);return{n,i,s:m.steps[i] as Step}};
 // ---- the twelve gates
 const gates=Array.from({length:12},(_,i)=>{const m=marks(i,'gate')[0],mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:U.time,k:{value:0},seed:{value:i}},vertexShader:'varying vec2 p;void main(){p=position.xy/4.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,k,seed;varying vec2 p;${NOISE}
void main(){float r=length(p),a=atan(p.y,p.x);float sw=a+2.6*(1.-r)*(1.-r)+uTime*.12;vec2 q=vec2(cos(sw),sin(sw))*r;float n=fbm(vec3(q*2.6,uTime*.12+seed)),m=fbm(vec3(q*6.,uTime*.2-seed));
vec3 c=mix(vec3(.04,.08,.36),vec3(.16,.36,.95),n*1.3);c+=vec3(1.3,.72,.30)*pow(m,2.4)*1.6;vec2 g=floor(q*22.);float s=step(.965,h31(vec3(g,seed)))*smoothstep(.5,.0,length(fract(q*22.)-.5));c+=vec3(1.2,1.1,.9)*s*(1.+sin(uTime*3.+h31(vec3(g,1.))*30.));
float rim=smoothstep(.72,1.,r);c+=vec3(1.5,.95,.42)*rim*rim*(.6+.8*k);float edge=1.-smoothstep(.985,1.,r);float open=smoothstep(r-.25,r+.05,k*1.35);c*=mix(1.,.45+.75*fbm(vec3(q*3.4,uTime*.1+4.)),.9);gl_FragColor=vec4(c*(.18+.62*open*k+.12*k),edge*(.08+.86*open*k+.35*rim*(.15+k)));}`}),o=new THREE.Mesh(new THREE.CircleGeometry(4.05,56),mat);o.position.set(m.x-ISLES[i].x,m.y-.34+4.85-ISLES[i].y,m.z-ISLES[i].z);o.rotation.y=m.yaw;o.renderOrder=5;
  isle[i].position.set(ISLES[i].x,ISLES[i].y,ISLES[i].z);isle[i].add(o);return{mat,o,k:0}});isle[COUNCIL].position.set(0,ISLES[COUNCIL].y,0);
 const place=(i:number,o:THREE.Object3D,p:V3,yaw=0)=>{isle[i].add(o);o.position.set(p.x-ISLES[i].x,p.y-ISLES[i].y,p.z-ISLES[i].z);o.rotation.set(0,yaw,0,'YXZ');return o};
 // ---- lanterns, seeds, tablets, pieces
 const halo=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color('#ffc46a')}},vertexShader:'varying vec2 vU;void main(){vU=uv-.5;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*(c+vec4(position.xy*s,0.,0.));}',fragmentShader:'uniform vec3 c;varying vec2 vU;void main(){float r=length(vU)*2.;float a=exp(-r*r*7.)*.8+exp(-r*3.4)*.35;gl_FragColor=vec4(c*a*(1.-smoothstep(.75,1.,r)),1.);}'}),pane=new THREE.PlaneGeometry(1,1),ball=new THREE.SphereGeometry(1,16,12);
 ball.setAttribute('color',new THREE.BufferAttribute(new Float32Array(ball.attributes.position.count*3).fill(1),3));
 const flame=(i:number,p:V3,r=.17,h=2.4)=>{const g=new THREE.Group(),b=new THREE.Mesh(ball,dressed('glow')),q=new THREE.Mesh(pane,halo);b.scale.setScalar(r);q.scale.setScalar(h);q.renderOrder=6;g.add(b,q);place(i,g,p);return g};
 const lanterns=marks(0,'lantern').map(p=>flame(0,p));
 const seeds=marks(1,'seed').map(p=>place(1,own('seed'),p)),seedGlow=marks(1,'seed').map(p=>flame(1,p,.02,1.7));
 const sprouts=marks(1,'planter').map((p,i)=>{const g=new THREE.Group();for(const m of models.flora.get('blossom')??[]){const c=m.clone();c.applyMatrix4(new THREE.Matrix4());g.add(c)}place(1,g,{...p,y:p.y-.1},i*1.7);return g});
 const tablets=marks(4,'tablet').map(p=>place(4,own('tablet'),p,p.yaw+Math.PI));
 const solids=marks(7,'piece').map((p,i)=>place(7,own('solid'+i),p)),sockets=marks(7,'socket'),pieces=marks(7,'piece');
 const spans=marks(11,'spanpiece').map(p=>place(11,own('spanpiece'),p,p.yaw)),spanAt=marks(11,'spanpiece');
 const chimes=marks(8,'chime').map(p=>flame(8,{...p,y:p.y+1.1},.02,3));
 // ---- dials
 const hub=marks(3,'rings')[0],rings=[0,1,2].map(i=>place(3,own('ring'+i),hub,ISLES[3].yaw)),ringV=[0,0,0];
 const phaseM=()=>new THREE.ShaderMaterial({uniforms:{map:{value:models.moon},p:{value:0}},vertexShader:'varying vec2 vU;varying vec3 n;void main(){vU=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;uniform float p;varying vec2 vU;varying vec3 n;void main(){float a=(1.-p)*3.14159;vec3 l=vec3(sin(a),.0,cos(a));float d=smoothstep(-.05,.35,dot(normalize(n),l));vec3 c=texture2D(map,vU).rgb;gl_FragColor=vec4(c*(vec3(1.5,1.42,1.25)*d+vec3(.06,.08,.2))+vec3(.1,.16,.4)*pow(1.-max(n.z,0.),3.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const globe=(i:number,p:V3,r:number)=>{const o=own('globe');const m:THREE.ShaderMaterial=phaseM();o.traverse(q=>{if((q as THREE.Mesh).isMesh)(q as THREE.Mesh).material=m});o.scale.setScalar(r);place(i,o,p);return{o,m}};
 const moons=marks(5,'phase').map(p=>globe(5,{...p,y:p.y+1.75},.62)),moonV=[0,0,0,0,0],bigMoon=globe(5,marks(5,'moon')[0],3.1);bigMoon.m.uniforms.p.value=.82;
 const lens=marks(6,'lens')[0],mAt=marks(6,'mirror'),mirrors=mAt.map(p=>place(6,own('mirror'),p)),mirV=[0,0,0,0];
 const sun=marks(10,'orrery')[0],orbits=[0,1,2,3].map(i=>place(10,own('orbit'+i),sun)),orbV=[0,0,0,0];
 const merk=place(7,own('merkaba'),marks(7,'merkaba')[0]);
 // ---- light: beams, threads, hoops
 const rod=new THREE.CylinderGeometry(1,1,1,10,1,true),beamM=lightMaterial('#ffd79a',.55),beams=new THREE.InstancedMesh(rod,beamM,64);beams.frustumCulled=false;beams.renderOrder=7;root.add(beams);let bn=0;const beam=(a:THREE.Vector3,b:THREE.Vector3,r:number)=>{if(bn<64)beams.setMatrixAt(bn++,between(a,b,r))};
 const lineM=lightMaterial('#ffdf9e',1.5),lines=new THREE.InstancedMesh(rod,lineM,96);lines.frustumCulled=false;lines.renderOrder=7;root.add(lines);
 const starG=new THREE.CylinderGeometry(.62,.62,.05,18),stoneM=lightMaterial('#9cc4ff',.7),stones=new THREE.InstancedMesh(starG,stoneM,40);stones.frustumCulled=false;stones.renderOrder=6;root.add(stones);const hot=lightMaterial('#ffd27a',1.7),stonesHot=new THREE.InstancedMesh(starG,hot,40);stonesHot.frustumCulled=false;stonesHot.renderOrder=6;root.add(stonesHot);
 const figures=[[1,'lamp','star'],[10,'heron','star'],[10,'crown','crown']].map(([n,id,name])=>({...step(n as number,id as string),stars:marks((n as number)-1,name as string),f:fig(id as string)}));
 const hoopG=new THREE.TorusGeometry(3.1,.11,8,56),hoopM=lightMaterial('#ffd38a',1.6),hoopDim=lightMaterial('#86b4ff',.7),hoops=Array.from({length:6},()=>{const o=new THREE.Mesh(hoopG,hoopM);o.renderOrder=7;o.visible=false;root.add(o);return o});
 const pillarG=new THREE.CylinderGeometry(.16,.30,1,14,1,true);pillarG.translate(0,.5,0);const pillars=new THREE.InstancedMesh(pillarG,lightMaterial('#ffc878',.9,{fade:'column'}),12);pillars.frustumCulled=false;pillars.renderOrder=8;root.add(pillars);
 const plates=[...marks(3,'plate').map(p=>({n:4,i:3,p})),...marks(11,'plate').map(p=>({n:12,i:11,p}))].map(q=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.04,28),lightMaterial('#ffcf7d',0));place(q.i,m,{...q.p,y:q.p.y+.04});m.renderOrder=6;return{...q,m:m.material as THREE.ShaderMaterial}});
 const tones=[...marks(11,'tone'),...marks(11,'pipe'),...marks(11,'harp'),...marks(11,'bell')],glowing=tones.map((p,i)=>{const o=new THREE.Mesh(i<8?new THREE.CylinderGeometry(.62,.62,.05,20):new THREE.CylinderGeometry(i<16?.75:1.6,i<16?.75:1.6,i<16?7:.05,20,1,i<16),lightMaterial(i<8?'#8fc2ff':'#ffd590',0));place(11,o,{...p,y:p.y+(i<8?.04:0)});o.renderOrder=6;return{m:o.material as THREE.ShaderMaterial,v:0}});
 // ---- the Council answers every gate with a light
 const towers=marks(COUNCIL,'tower'),towerLight=towers.map(p=>flame(COUNCIL,p,.5,7)),seats=marks(COUNCIL,'seat'),seatLight=seats.map(p=>flame(COUNCIL,{...p,y:p.y+2.2},.26,2.6)),hearth=marks(COUNCIL,'hearth')[0],fire=flame(COUNCIL,{...hearth,y:hearth.y+.7},.6,9);
 // ---- people
 const cast=(['#ffe2b8','#d8f3d0','#cfe0ff','#ffe9a8','#e8d3ff','#dfe6ff','#ffd2a6','#d2f5f0','#c9ecff','#e5d4ff','#ffd9cf','#fdf0c4'] as const).map((robe,i)=>{const m=marks(i,'keeper')[0],f=figure(models.hero,{robe,cape:'#5a3f8f',wings:false,size:1.16});root.add(f.o);return{f,m,yaw:m.yaw+Math.PI*.5}});
 let echo:Figure|null=null;
 // ---- bright creatures of the high air
 const kiteSrc=props.get('kite')!,kites=Array.from({length:11},(_,i)=>{const o=kiteSrc.clone(true),r=dice(i*97+5);o.scale.setScalar(1.6+r()*2.2);root.add(o);return{o,r:95+r()*120,h:104+r()*46,a:r()*TAU,v:(.035+r()*.03)*(i%2?1:-1),w:r()*9}});
 // ---- rising air, drifting light, small bursts, soft cloud at the island rims
 const dr=dice(3),DN=DRAFTS.length*90,dp=new Float32Array(DN*3),dc=new Float32Array(DN*4);for(let i=0;i<DN;i++){const d=DRAFTS[Math.floor(i/90)],a=dr()*TAU,r=Math.sqrt(dr())*d.r;dp.set([a,r,dr()],i*3);dc.set([d.x,d.y,d.z,d.top-d.y+3],i*4)}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('d',new THREE.BufferAttribute(dc,4));const live={value:DRAFTS.map(()=>0)};void live;
 const wind=new THREE.Points(dg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.time,h:{value:800},low:{value:0}},vertexShader:'attribute vec4 d;uniform float uTime,h;varying float a;void main(){float t=fract(position.z+uTime*(.10+.05*fract(position.z*17.)));float an=position.x+t*5.+uTime*.3;vec3 p=vec3(d.x+sin(an)*position.y,d.y+t*d.w-1.,d.z+cos(an)*position.y);a=smoothstep(0.,.12,t)*smoothstep(1.,.75,t);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(h*.11/-v.z,1.,14.);if(d.y<-900.)gl_Position=vec4(9.);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.58)*exp(-r*r*4.)*a*.9,1.);}'}));wind.frustumCulled=false;wind.renderOrder=8;root.add(wind);
 const MN=360,mp=new Float32Array(MN*3);for(let i=0;i<MN*3;i++)mp[i]=dr();const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));const eye={value:new THREE.Vector3()},hv={value:800};
 const motes=new THREE.Points(mg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.time,eye,h:hv},vertexShader:'uniform float uTime,h;uniform vec3 eye;varying float a;void main(){vec3 b=vec3(44.,24.,44.);vec3 p=position*b+vec3(sin(uTime*.2+position.y*40.)*1.5+uTime*.35,sin(uTime*.31+position.x*50.)*.8+uTime*.1,cos(uTime*.23+position.z*60.));p=mod(p-eye,b)-b*.5;a=(1.-smoothstep(12.,21.,length(p)))*(.4+.6*abs(sin(uTime*.9+position.x*90.)));vec4 v=viewMatrix*vec4(p+eye,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(h*.055/-v.z,1.,9.);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.82,.52)*exp(-r*r*4.5)*a*.8,1.);}'}));motes.frustumCulled=false;motes.renderOrder=8;root.add(motes);
 const BN=420,bp=new Float32Array(BN*3).fill(-9999),bv=new Float32Array(BN*4),bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(bp,3));bg.setAttribute('v',new THREE.BufferAttribute(bv,4));let bi=0;
 const sparks=new THREE.Points(bg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.time,h:hv},vertexShader:'attribute vec4 v;uniform float uTime,h;varying float a;void main(){float t=uTime-v.w;a=t<0.||t>2.2?0.:pow(1.-t/2.2,1.5);vec3 p=position+v.xyz*(1.-exp(-t*2.2))/2.2+vec3(0.,.35*t-.4*t*t,0.);vec4 q=viewMatrix*vec4(p,1.);gl_Position=a>0.?projectionMatrix*q:vec4(9.);gl_PointSize=clamp(h*.12/-q.z,1.,16.);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.4,.95,.5)*exp(-r*r*4.)*a*1.6,1.);}'}));sparks.frustumCulled=false;sparks.renderOrder=9;root.add(sparks);
 const WN=78,wq=new THREE.InstancedBufferGeometry();wq.index=pane.index;wq.setAttribute('position',pane.attributes.position);wq.setAttribute('uv',pane.attributes.uv);const wa=new Float32Array(WN*4),wi=new Float32Array(WN*2);for(let i=0;i<WN;i++){const I=ISLES[i%13],a=dr()*TAU,r=I.r*(.98+dr()*.5);wa.set([I.x+Math.sin(a)*r,I.y-9-dr()*34,I.z+Math.cos(a)*r,16+dr()*26],i*4);wi.set([dr()*50,i%13],i*2)}wq.setAttribute('p',new THREE.InstancedBufferAttribute(wa,4));wq.setAttribute('k',new THREE.InstancedBufferAttribute(wi,2));wq.instanceCount=WN;const sunk={value:new Array(13).fill(0)};
 const wisps=new THREE.Mesh(wq,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uSun:U.sun,sunk},vertexShader:'attribute vec4 p;attribute vec2 k;uniform float uTime;uniform float sunk[13];varying vec2 vU;varying float vK,vA;varying vec3 vD;void main(){vU=uv-.5;vK=k.x;vec3 c=p.xyz+vec3(sin(uTime*.03+k.x)*5.,0.,cos(uTime*.026+k.x)*5.);vec4 v=viewMatrix*vec4(c,1.);vD=normalize(c-cameraPosition);float dz=-v.z;vA=smoothstep(12.,34.,dz)*(1.-smoothstep(330.,520.,dz))*(sunk[int(k.y)]>1.?0.:1.);v.xy+=position.xy*vec2(p.w*1.9,p.w);gl_Position=projectionMatrix*v;}',fragmentShader:`uniform float uTime;uniform vec3 uSun;varying vec2 vU;varying float vK,vA;varying vec3 vD;${NOISE}
void main(){float n=fbm(vec3(vU*4.2+vK,uTime*.03+vK));float r=length(vU*vec2(1.,1.25))*2.;float a=smoothstep(.22,.75,n*1.25*(1.-r*r*.9))*(1.-smoothstep(.7,1.,r));float s=pow(max(dot(vD,uSun),0.),2.);float up=.5+vU.y*1.1+(n-.5)*.8;vec3 c=mix(vec3(.30,.30,.66),mix(vec3(.72,.66,.90),vec3(1.2,.74,.46),s),clamp(up,0.,1.));gl_FragColor=vec4(c,a*vA*.62);}`}));wisps.frustumCulled=false;wisps.renderOrder=4.5;root.add(wisps);
 // ---- the three bright ones, joined once they are found
 const tri=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(TRIANGLE.map(s=>starDir(s).multiplyScalar(4600))),new THREE.LineBasicMaterial({color:'#ffd894',transparent:true,opacity:0,depthTest:false}));tri.renderOrder=-6;tri.frustumCulled=false;root.add(tri);
 const spin=(v:number,to:number,dt:number)=>v+turnTo(v,to)*Math.min(1,dt*3.4),V=(p:V3)=>new THREE.Vector3(p.x,p.y,p.z);
 return{root,cast,
  burst(p:V3,n=46,s=3.2){const t=U.time.value;for(let i=0;i<n;i++){const a=dr()*TAU,u=dr()*2-1,q=Math.sqrt(1-u*u),k=s*(.4+dr());bp.set([p.x,p.y,p.z],bi*3);bv.set([Math.cos(a)*q*k,u*k+.8,Math.sin(a)*q*k,t],bi*4);bi=(bi+1)%BN}bg.attributes.position.needsUpdate=bg.attributes.v.needsUpdate=true},
  /** An instrument was played: it shines for a moment. */
  flash(n:number){if(glowing[n])glowing[n].v=1.5},
  update(w:Scene3,height:number){
   const{run,t,dt}=w,cur=run.step,doneStep=(q:{n:number;i:number})=>q.n<=w.open||(run.mission.n===q.n&&run.index>q.i),has=(q:{n:number;i:number},k:number)=>doneStep(q)||(run.mission.n===q.n&&run.index===q.i&&run.has(k)),is=(q:{n:number;i:number})=>run.mission.n===q.n&&run.index===q.i&&!doneStep(q);
   hv.value=height;(wind.material as THREE.ShaderMaterial).uniforms.h.value=height;w.cam.getWorldPosition(eye.value);
   ISLES.forEach((I,i)=>{const s=w.land.sunk[i];sunk.value[i]=s;isle[i].visible=s<150;isle[i].position.y=I.y-s});
   gates.forEach((g,i)=>{const n=i+1,to=n<=w.open?1:run.mission.n===n&&cur?.id==='gate'?.42+.08*Math.sin(t*2.4):.06;g.k+=(to-g.k)*Math.min(1,dt*1.2);g.mat.uniforms.k.value=g.k;g.o.visible=Math.hypot(ISLES[i].x-w.me.x,ISLES[i].z-w.me.z)<520});
   // things that wait to be lit, gathered, planted and carried
   const L=ST.light;lanterns.forEach((o,i)=>{o.visible=has(L,i);o.children[1].scale.setScalar(2.4+.12*Math.sin(t*9+i*2))});
   seeds.forEach((o,i)=>{const v=!has(ST.seeds,i);o.visible=seedGlow[i].visible=v;o.rotation.y=t*.8+i;o.children.forEach(c=>c.position.y);o.position.y=marksY.seed[i]-ISLES[1].y+.09*Math.sin(t*1.7+i)});
   sprouts.forEach((o,i)=>{const to=has(ST.sow,i)?1:0,s=o.scale.x+((to?.62:.001)-o.scale.x)*Math.min(1,dt*1.1);o.scale.setScalar(s);o.visible=s>.01});
   tablets.forEach((o,i)=>{o.visible=!has(ST.tablets,i);o.position.y=marksY.tablet[i]-ISLES[4].y+.05*Math.sin(t*1.4+i)});
   chimes.forEach((o,i)=>{o.visible=has(ST.chimes,i)});
   const carry=(list:THREE.Object3D[],q:{n:number;i:number},home:V3[],to:V3[],I:number,scale:number)=>list.forEach((o,i)=>{const held=is(q)&&run.carry===i,placed=has(q,i),p=held?null:placed?to[i]:home[i];o.visible=true;if(held){if(o.parent!==w.hand){w.hand.add(o);o.position.set(0,.05,.1);o.rotation.set(0,0,0);o.scale.setScalar(scale*.62)}o.rotation.y=t*.7;return}if(o.parent!==isle[I]){isle[I].add(o)}o.scale.setScalar(scale);o.position.set(p!.x-ISLES[I].x,p!.y-ISLES[I].y+(I===7?.35+.08*Math.sin(t*1.3+i):0),p!.z-ISLES[I].z);if(I===7)o.rotation.set(.1,t*.35+i,0)});
   carry(solids,ST.solids,pieces,sockets,7,1);carry(spans,ST.bridge,spanAt,spanAt,11,1);spans.forEach((o,i)=>{if(has(ST.bridge,i))o.visible=false});
   merk.rotation.y=t*(doneStep(ST.centre)?.5:.05);merk.position.y=marksY.merk-ISLES[7].y+.15*Math.sin(t*.6);
   // dials
   const dial=(q:{n:number;i:number;s:Step},j:number)=>is(q)?run.dials()[j]:doneStep(q)?0:(q.s as Extract<Step,{kind:'align'}>).start[j];
   rings.forEach((o,j)=>{const free=doneStep(ST.rings);ringV[j]=free?ringV[j]+dt*(.16+.09*j)*(j%2?-1:1):spin(ringV[j],dial(ST.rings,j)/8*TAU,dt);o.rotation.set(free?ringV[j]*.7*(j+1)*.4:0,ISLES[3].yaw,-ringV[j],'YXZ')});
   moons.forEach((g,j)=>{const v=doneStep(ST.phases)?j:(dial(ST.phases,j)+j)%5;moonV[j]+=(v/4-moonV[j])*Math.min(1,dt*4);g.m.uniforms.p.value=moonV[j];g.o.rotation.y=t*.05;g.o.position.y=marksY.phase[j]-ISLES[5].y+1.75+.06*Math.sin(t*1.1+j)});bigMoon.o.rotation.y=t*.03;
   bn=0;const lv=V(lens);mirrors.forEach((o,j)=>{const p=mAt[j],home=Math.atan2(lens.x-p.x,lens.z-p.z);mirV[j]=spin(mirV[j],dial(ST.mirrors,j)/8*TAU,dt);const y=home+mirV[j];o.rotation.set(-.12*Math.cos(mirV[j]),y,0,'YXZ');
     const awake=run.mission.n===7||w.open>=7;if(!awake||w.land.sunk[6]>1)return;A.set(p.x,p.y,p.z);beam(A,B.copy(A).addScaledVector(SUN,46),.07);const hit=Math.abs(Math.sin(mirV[j]/2))<.06;if(hit)beam(A,lv,.10);else beam(A,B.set(p.x+Math.sin(y)*13,p.y+.3,p.z+Math.cos(y)*13),.05)});
   if(doneStep(ST.lens))beam(lv,B.copy(lv).setY(lv.y+170),.5);
   orbits.forEach((o,j)=>{const free=doneStep(ST.hand);orbV[j]=free?orbV[j]+dt*(.20/(j+1)):spin(orbV[j],dial(ST.orbits,j)/8*TAU,dt);o.rotation.set(0,ISLES[10].yaw+Math.PI+orbV[j],0)});
   for(const q of[ST.beam,ST.hand])if(is(q)&&q.s.kind==='sync'){const s=q.s,y=beamYaw(s,w.clock),sp=s.spots[0],r=Math.hypot(sp.x-s.centre.x,sp.z-s.centre.z)+.4;A.set(s.centre.x,s.centre.y-(q===ST.beam?1.4:0),s.centre.z);B.set(s.centre.x+Math.sin(y)*r,sp.y+.15,s.centre.z+Math.cos(y)*r);beam(A,B,.16);beam(A,B,.42)}
   // the Council hears every gate
   towerLight.forEach((o,i)=>{o.visible=i<w.open;if(o.visible&&(i>=w.open-1||w.won)){const T0=towers[i];beam(A.set(T0.x,T0.y,T0.z),B.set(T0.x,T0.y+60,T0.z),.18)}});
   const F=w.won?1:w.finale;seatLight.forEach((o,i)=>{o.visible=F>(i+.5)/13;if(o.visible&&!w.won){const p=seats[i];beam(A.set(p.x,p.y+2.2,p.z),B.set(hearth.x,hearth.y+.8,hearth.z),.05+.03*Math.sin(t*3+i))}});fire.visible=F>.02;fire.children[0].scale.setScalar(.2+.6*F);fire.children[1].scale.setScalar(3+8*F+.3*Math.sin(t*5));if(w.won)beam(A.set(hearth.x,hearth.y+1,hearth.z),B.set(hearth.x,hearth.y+320,hearth.z),1.1);
   for(let i=bn;i<64;i++)beams.setMatrixAt(i,ZERO);beams.instanceMatrix.needsUpdate=true;
   // walked constellations, on the floor and again above it
   let ln=0,sn=0,hn=0;for(const f of figures){const on=is(f),fin=doneStep(f);if((!on&&!fin)||w.land.sunk[f.n-1]>1||Math.hypot(f.stars[0].x-w.me.x,f.stars[0].z-w.me.z)>260)continue;const c=f.stars.reduce((a,p)=>({x:a.x+p.x/f.stars.length,z:a.z+p.z/f.stars.length}),{x:0,z:0}),lift=f.f.id==='crown'?34:24;
     f.f.edges.forEach((e,k)=>{if(!has(f,k)||ln>90)return;const a=f.stars[e[0]],b=f.stars[e[1]];if(!(fin&&f.f.id==='heron'&&run.mission.n===10&&!run.done))lines.setMatrixAt(ln++,between(A.set(a.x,a.y+.1,a.z),B.set(b.x,b.y+.1,b.z),.05));if(fin)lines.setMatrixAt(ln++,between(A.set(c.x+(a.x-c.x)*2.2,a.y+lift,c.z+(a.z-c.z)*2.2),B.set(c.x+(b.x-c.x)*2.2,b.y+lift,c.z+(b.z-c.z)*2.2),.09))});
     if(on){const go=run.targets(w.me);f.stars.forEach((p,i)=>{const hotOne=i===run.from||(run.from>=0&&go.includes(p));M.compose(A.set(p.x,p.y+.06,p.z),Q.identity(),S.setScalar(hotOne?1+.1*Math.sin(t*5):.82));if(hotOne)stonesHot.setMatrixAt(hn++,M);else stones.setMatrixAt(sn++,M)});if(run.from>=0){const p=f.stars[run.from];lines.setMatrixAt(ln++,between(A.set(p.x,p.y+.1,p.z),B.set(w.me.x,w.me.y+.75,w.me.z),.025))}}}
   for(let i=ln;i<96;i++)lines.setMatrixAt(i,ZERO);for(let i=sn;i<40;i++)stones.setMatrixAt(i,ZERO);for(let i=hn;i<40;i++)stonesHot.setMatrixAt(i,ZERO);lines.instanceMatrix.needsUpdate=stones.instanceMatrix.needsUpdate=stonesHot.instanceMatrix.needsUpdate=true;
   hoops.forEach((o,i)=>{const r=cur?.kind==='rings'?cur.rings:null;o.visible=Boolean(r&&i<r.length&&i>=run.ring);if(!r||!o.visible)return;const p=r[i],q=r[i+1]??r[i-1],b4=r[i-1]??r[i+1];o.position.set(p.x,p.y,p.z);A.set(q.x-b4.x,q.y-b4.y,q.z-b4.z).normalize();if(i===0)A.set(0,1,0);o.quaternion.setFromUnitVectors(B.set(0,0,1),A);o.material=i===run.ring?hoopM:hoopDim;o.scale.setScalar(i===run.ring?1+.04*Math.sin(t*4):.9)});
   for(const p of plates){const act=run.mission.n===p.n&&cur?.kind==='pair';const on=act&&(Math.hypot(w.me.x-p.p.x,w.me.z-p.p.z)<1.5||(w.echo&&Math.hypot(w.echo.x-p.p.x,w.echo.z-p.p.z)<1.5));p.m.uniforms.k.value=on?1.5:act?.45+.2*Math.sin(t*3):0}
   glowing.forEach(g=>{g.v=Math.max(0,g.v-dt*1.5);g.m.uniforms.k.value=g.v*g.v});
   // where to go
   let pn=0;if(w.hint&&cur&&cur.kind!=='rings'&&cur.kind!=='trace'){for(const p of run.targets(w.me)){if(pn>=12)break;const d=Math.hypot(p.x-w.me.x,p.z-w.me.z);M.compose(A.set(p.x,p.y+(cur.kind==='talk'||cur.kind==='riddle'?2.7:cur.kind==='tend'?.3:.1),p.z),Q.identity(),S.set(1,5+Math.min(26,d*.2),1).multiplyScalar(1));pillars.setMatrixAt(pn++,d<2?ZERO:M)}}for(let i=pn;i<12;i++)pillars.setMatrixAt(i,ZERO);pillars.instanceMatrix.needsUpdate=true;
   cast.forEach((c,i)=>{const near=w.land.sunk[i]<.01&&Math.hypot(c.m.x-w.me.x,c.m.z-w.me.z)<110;c.f.o.visible=near;if(!near)return;const d=Math.hypot(c.m.x-w.me.x,c.m.z-w.me.z),to=d<11?Math.atan2(w.me.x-c.m.x,w.me.z-c.m.z):c.m.yaw+Math.PI*.5;c.yaw+=turnTo(c.yaw,to)*Math.min(1,dt*3);c.f.pose({x:c.m.x,y:c.m.y,z:c.m.z,yaw:c.yaw,speed:0,act:d<6&&d>4.6?'wave':'idle'},dt)});
   if(w.echo){if(!echo){echo=figure(models.hero,{ghost:true,wings:false});root.add(echo.o)}echo.o.visible=true;echo.pose({...w.echo,yaw:0,speed:0,act:'idle'},dt)}else if(echo)echo.o.visible=false;
   for(const k of kites){const a=k.a+t*k.v,s=Math.sign(k.v);k.o.position.set(Math.sin(a)*k.r,k.h+Math.sin(t*.21+k.w)*9,Math.cos(a)*k.r);k.o.rotation.set(-.06*Math.cos(t*.21+k.w),a+s*Math.PI/2,-s*.24,'YXZ')}
   tri.position.copy(eye.value);(tri.material as THREE.LineBasicMaterial).opacity=doneStep(ST.sight)?.35:0;
   // rising air is only there on land that is there
   if(key!==w.land.sunk.map(s=>+(s<.01)).join('')){key=w.land.sunk.map(s=>+(s<.01)).join('');DRAFTS.forEach((d,j)=>{for(let i=j*90;i<j*90+90;i++)dc[i*4+1]=w.land.sunk[d.isle]<.01?d.y:-999});dg.attributes.d.needsUpdate=true}
  }};
}
let key='';
const ys=(i:number,n:string)=>marks(i,n).map(p=>p.y),marksY={seed:ys(1,'seed'),tablet:ys(4,'tablet'),phase:ys(5,'phase'),merk:ys(7,'merkaba')[0]};
const S0=(n:number,id:string)=>{const m=GATES[n-1],i=m.steps.findIndex(s=>s.id===id);if(i<0)throw Error(id);return{n,i,s:m.steps[i]}};
const ST={light:S0(1,'light'),seeds:S0(2,'seeds'),sow:S0(2,'sow'),sight:S0(3,'sight'),rings:S0(4,'rings'),tablets:S0(5,'tablets'),phases:S0(6,'phases'),beam:S0(6,'beam'),mirrors:S0(7,'mirrors'),lens:S0(7,'lens'),solids:S0(8,'solids'),centre:S0(8,'centre'),chimes:S0(9,'chimes'),orbits:S0(11,'orbits'),hand:S0(11,'hand'),bridge:S0(13,'bridge')};
void ease;void local;
export type Stage=ReturnType<typeof makeStage>;
