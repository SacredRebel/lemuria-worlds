// The white stag: built from tubes, moved by the gait rules in plan.ts. Every hoof is placed on the ground, not animated in air.
import * as THREE from 'three';
import {clamp,ease,gait,hoof,mix,wrap1,type Land} from './plan';
import {U,col,glowMaterial,join,litMaterial,loft,solid} from './shape';
type V3=[number,number,number];
const ivory='#f4ede2',shade='#c4cfc9',horn='#d9c3a0',dark='#3c4149',coral='#c9455d',gold='#e9b45e';
const coat=(_:number,a:number)=>col(ivory).lerp(col(shade),ease(.1,.95,-Math.sin(a))*.75);
const UP=.69,LOW=.7,HIP:V3[]=[[.17,1.24,-.62],[-.17,1.24,-.62],[.16,1.22,.52],[-.16,1.22,.52]];
const lit=litMaterial({side:THREE.DoubleSide}),tipGlow=glowMaterial('#ffd79a');
const mesh=(g:THREE.BufferGeometry,m:THREE.Material=lit)=>{const o=new THREE.Mesh(g,m);o.castShadow=m===lit;return o};

function antler(s:number){
 const main:V3[]=[[.06*s,0,0],[.2*s,.24,-.14],[.42*s,.5,-.2],[.5*s,.82,-.08],[.42*s,1.08,.1]],paint=(t:number)=>col(horn).lerp(col('#fff4dc'),t);
 const tines:[V3,V3,V3][]=[[[.1*s,.1,-.05],[.14*s,.22,.14],[.12*s,.4,.26]],[[.3*s,.37,-.18],[.3*s,.55,-.02],[.24*s,.76,.08]],[[.47*s,.66,-.16],[.62*s,.84,-.2],[.66*s,1.04,-.12]],[[.5*s,.84,-.06],[.62*s,1,.06],[.62*s,1.2,.12]]];
 const parts=[loft(main,[.034,.032,.027,.02,.004],{sides:7,steps:18,paint}),...tines.map(t=>loft(t,[.022,.016,.003],{sides:6,steps:8,paint}))];
 return{g:join(parts),tips:[main[4],...tines.map(t=>t[2])]};
}
export type Stag=ReturnType<typeof buildStag>;
export function buildStag({rider=true,tint=1}:{rider?:boolean;tint?:number}={}){
 const root=new THREE.Group(),torso=new THREE.Group();root.add(torso);
 const body=loft([[0,1.24,-.98],[0,1.29,-.86],[0,1.31,-.6],[0,1.25,-.2],[0,1.2,.2],[0,1.24,.52],[0,1.32,.76],[0,1.36,.86]],[[.05,.08],[.2,.22],[.265,.29],[.255,.27],[.27,.31],[.24,.32],[.15,.22],0],{sides:16,steps:34,paint:coat});
 const haunch=[1,-1].map(s=>loft([[.12*s,1.44,-.72],[.165*s,1.22,-.68],[.165*s,1,-.62],[.165*s,.84,-.61]],[[.04,.1],[.115,.19],[.07,.1],0],{sides:10,steps:8,up:[0,0,1],paint:ivory}));
 const shoulder=[1,-1].map(s=>loft([[.11*s,1.46,.46],[.155*s,1.24,.52],[.155*s,1.02,.52],[.155*s,.88,.52]],[[.03,.08],[.085,.15],[.06,.08],0],{sides:10,steps:8,up:[0,0,1],paint:ivory}));
 torso.add(mesh(join([body,...haunch,...shoulder])));
 // Saddle: a coral blanket with a gold edge, a small seat and a girth.
 const blanket=loft([[0,1.27,-.42],[0,1.25,-.1],[0,1.23,.2]],[[.285,.3],[.29,.31],[.3,.325]],{sides:30,steps:10,paint:(t,a)=>{const s=Math.sin(a);return col(t<.1||t>.9||(s<-.05&&s>-.3)?gold:coral)}});
 const bp=blanket.attributes.position;for(let i=0;i<bp.count;i++)if(bp.getY(i)<1.1){bp.setX(i,Math.sign(bp.getX(i))*Math.min(Math.abs(bp.getX(i)),.2));bp.setY(i,1.1)}blanket.computeVertexNormals();
 torso.add(mesh(join([blanket,loft([[0,1.62,-.42],[0,1.565,-.22],[0,1.55,-.02],[0,1.66,.16]],[[.16,.025],[.18,.05],[.15,.05],[.05,.03]],{sides:12,steps:14,paint:'#7a3f38'}),solid(new THREE.TorusGeometry(.3,.014,5,24),'#7a3f38',{p:[0,1.24,.24],s:[1,1.08,1]})])));
 const tail=new THREE.Group();tail.position.set(0,1.38,-.92);tail.add(mesh(loft([[0,0,0],[0,.03,-.1],[0,-.08,-.2],[0,-.22,-.22]],[.04,.07,.07,.01],{sides:8,steps:10,paint:'#ffffff'})));torso.add(tail);
 // Neck and head hang from joints so they can bob, look and graze.
 const neck=new THREE.Group();neck.position.set(0,1.36,.66);torso.add(neck);
 neck.add(mesh(loft([[0,-.12,-.1],[0,.1,.1],[0,.38,.25],[0,.66,.31],[0,.78,.33]],[[.17,.27],[.145,.21],[.1,.14],[.085,.105],[.07,.08]],{sides:14,steps:18,up:[0,0,-1],paint:(t,a)=>col(ivory).lerp(col(shade),ease(.2,1,-Math.sin(a+Math.PI))*.4*(1-t))}),lit));
 const ruff=loft([[0,.04,.24],[0,.18,.33],[0,.42,.4]],[[.12,.05],[.11,.06],[.03,.02]],{sides:10,steps:8,up:[0,0,1],paint:'#ffffff'});neck.add(mesh(ruff));
 const head=new THREE.Group();head.position.set(0,.76,.32);neck.add(head);
 const face=loft([[0,.03,-.1],[0,.05,.02],[0,.03,.16],[0,-.02,.3],[0,-.055,.4],[0,-.06,.44]],[[.05,.06],[.095,.105],[.083,.088],[.052,.056],[.045,.046],0],{sides:14,steps:22,paint:(t,a)=>t>.9?col(dark):col(ivory).lerp(col(shade),ease(.2,1,-Math.sin(a))*.5)});
 const eyes=[1,-1].map(s=>solid(new THREE.SphereGeometry(.021,10,8),'#1c2026',{p:[.082*s,.065,.09]}));
 const bridle=[solid(new THREE.TorusGeometry(.066,.008,5,18),coral,{p:[0,-.005,.25],s:[.98,1.08,1]}),solid(new THREE.TorusGeometry(.1,.008,5,20),coral,{p:[0,.03,.01],s:[1,1.1,1]})];
 head.add(mesh(join([face,...eyes,...bridle])));
 const ears=[1,-1].map(s=>{const e=new THREE.Group();e.position.set(.075*s,.12,-.03);e.add(mesh(loft([[0,0,0],[.09*s,.07,-.02],[.2*s,.13,-.05]],[[.02,.03],[.02,.055],0],{sides:8,steps:8,up:[0,0,1],paint:(t)=>col(ivory).lerp(col('#e6b6aa'),.4*(1-t))})));head.add(e);return e});
 for(const s of[1,-1]){const a=antler(s),o=mesh(a.g);o.position.set(0,.12,.0);head.add(o);const tips=new THREE.Group();tips.position.copy(o.position);for(const t of a.tips){const b=mesh(new THREE.SphereGeometry(.018,8,6),tipGlow);b.position.set(...t);tips.add(b)}head.add(tips)}
 // Legs: hip group, knee group, hoof group.
 const legs=HIP.map((h,i)=>{const hind=i<2,hip=new THREE.Group(),knee=new THREE.Group(),foot=new THREE.Group();root.add(hip);hip.add(knee);knee.position.y=-UP;knee.add(foot);foot.position.y=-LOW;
  hip.add(mesh(loft([[0,.1,0],[0,-.12,hind?-.01:0],[0,-.42,0],[0,-UP,0]],hind?[[.09,.15],[.085,.13],[.05,.065],[.036,.045]]:[[.075,.11],[.07,.095],[.045,.055],[.037,.042]],{sides:9,steps:12,up:[0,0,1],paint:ivory})));
  knee.add(mesh(loft([[0,.02,0],[0,-.1,0],[0,-.45,0],[0,-LOW+.09,0]],[[.037,.045],[.03,.034],[.023,.026],[.032,.036]],{sides:8,steps:10,up:[0,0,1],paint:(t)=>col(ivory).lerp(col(shade),t)})));
  foot.add(mesh(solid(new THREE.CylinderGeometry(.034,.052,.1,9),dark,{p:[0,.05,.012],s:[1,1,1.2]})));return{hip,knee,foot,h,hind,down:true,x:0,z:0,y:0,bend:hind?-1:1}});
 // The rider: a hooded traveller in sea-green cloth.
 const who=new THREE.Group();who.position.set(0,1.58,-.12);torso.add(who);const cloth='#2f7f80',cloth2='#1f5f66';
 const cloakSway=(t:number,a:number)=>col(cloth).lerp(col(cloth2),.5+.5*Math.sin(a*4+t*3));
 const chest=loft([[0,-.02,.0],[0,.2,.01],[0,.44,.03],[0,.56,.04],[0,.63,.04]],[[.2,.17],[.17,.13],[.185,.12],[.1,.09],[.06,.06]],{sides:14,steps:14,up:[0,0,-1],paint:cloakSway});
 const hood=loft([[0,.58,-.02],[0,.68,-.045],[0,.82,-.03],[0,.91,.02],[0,.93,.06]],[[.1,.1],[.135,.14],[.135,.145],[.08,.09],0],{sides:14,steps:14,up:[0,0,-1],paint:cloth});
 const riderFace=solid(new THREE.SphereGeometry(.098,12,10),'#b98262',{p:[0,.735,.035],s:[.95,1.15,1]});
 const arms=[1,-1].map(s=>loft([[.17*s,.47,.03],[.24*s,.28,.14],[.1*s,.2,.38]],[.055,.055,.035],{sides:8,steps:9,paint:cloth}));
 const legsR=[1,-1].map(s=>loft([[.1*s,.02,.02],[.3*s,-.08,.24],[.32*s,-.46,.16],[.32*s,-.55,.26]],[.09,.08,.05,.035],{sides:8,steps:12,paint:(t)=>col(t>.6?'#6b3f33':'#e8d9bd')}));
 who.add(mesh(join([chest,hood,riderFace,...arms,...legsR])));
 const cape=new THREE.Group();cape.position.set(0,.5,-.08);const capeG=new THREE.PlaneGeometry(.5,.95,8,8);capeG.translate(0,-.47,0);{const p=capeG.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),w=1+(-y)*.55;p.setX(i,p.getX(i)*w);p.setZ(i,-.03-.1*Math.cos(p.getX(i)*3.2)*.5-.035*Math.sin(p.getX(i)*22)*-y)}capeG.computeVertexNormals()}
 cape.add(mesh(solid(capeG,cloth)));who.add(cape);who.visible=rider;
 root.scale.setScalar(1.12);root.traverse(o=>{if((o as THREE.Mesh).isMesh)(o as THREE.Mesh).receiveShadow=true});
 const s={root,torso,neck,head,who,pos:new THREE.Vector3(),yaw:0,speed:0,phase:0,air:0,vy:0,lean:0,graze:0,look:0,pitch:0,seed:Math.random()*10,
  steps:[] as {x:number;z:number;yaw:number;run:number}[],
  /** Poses the whole animal for this moment. `still` animals may graze. */
  pose(dt:number,time:number,land:Land,turn=0,still=false){
   const k=root.scale.x,g=gait(s.speed/k),sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);s.phase=wrap1(s.phase+g.rate*dt);s.steps.length=0;
   const front=land.height(s.pos.x+sn*.7,s.pos.z+cs*.7),back=land.height(s.pos.x-sn*.7,s.pos.z-cs*.7),want=s.air>0?clamp(-s.vy*.045,-.35,.35):-Math.atan2(front-back,1.4);
   s.pitch+=(want-s.pitch)*(1-Math.exp(-dt*9));s.lean+=(clamp(turn*s.speed*.018,-.2,.2)-s.lean)*(1-Math.exp(-dt*5));
   const w=s.phase*Math.PI*2,go=clamp(s.speed/3),bounce=mix(Math.abs(Math.sin(w*2))*.018,Math.max(0,Math.sin(w+.6))*.13,g.run)*go,rock=mix(.012*Math.sin(w*2),.085*Math.sin(w+1.9),g.run)*go;
   root.position.copy(s.pos);root.rotation.y=s.yaw;torso.position.y=bounce-.02*go;torso.rotation.set(0,0,-s.lean);
   const p=s.pitch+rock;torso.position.y+=1.2*(1-Math.cos(p));torso.position.z=-Math.sin(p)*1.2;torso.rotation.x=p;
   for(const[i,l]of legs.entries()){
    const hy=l.h[1]+torso.position.y-Math.sin(p)*l.h[2],hz=l.h[2]*Math.cos(p)+0;l.hip.position.set(l.h[0],hy,hz);
    const f=hoof(s.phase,g,i);let fz=f.z,fy=0;
    if(s.air>0){fz=l.hind?-.42:.38;fy=.42}
    else{const wx=s.pos.x+(sn*(hz+fz)+cs*l.h[0])*k,wz=s.pos.z+(cs*(hz+fz)-sn*l.h[0])*k;fy=(land.height(wx,wz)-s.pos.y)/k+f.y;if(f.down&&!l.down&&s.speed>.4)s.steps.push({x:wx,z:wz,yaw:s.yaw,run:g.run});l.down=f.down}
    const dy=hy-fy,d=clamp(Math.hypot(fz,dy),.35,UP+LOW-.004),dir=Math.atan2(fz,dy),al=Math.acos(clamp((UP*UP+d*d-LOW*LOW)/(2*UP*d),-1,1)),be=Math.acos(clamp((LOW*LOW+d*d-UP*UP)/(2*LOW*d),-1,1));
    const up=dir+l.bend*al,low=dir-l.bend*be;l.hip.rotation.x=-up;l.knee.rotation.x=-(low-up);l.foot.rotation.x=low*.75+(f.down?0:.5*Math.sin(Math.PI*clamp(f.y/.3))*.6);
   }
   s.graze+=((still&&Math.sin(time*.13+s.seed)>.25?1:0)-s.graze)*(1-Math.exp(-dt*1.3));
   const nod=mix(.05*Math.sin(w*2+.8),.13*Math.sin(w+2.6),g.run)*go,breathe=.015*Math.sin(time*1.4+s.seed);
   neck.rotation.x=.12*go+.28*g.run+nod+breathe+s.graze*1.95-p*.45;head.rotation.x=.3-.2*g.run-nod*.8-s.graze*.75+(s.graze>.7?.06*Math.sin(time*6):0);
   neck.rotation.y+=(clamp(s.look+turn*.18,-.8,.8)*(1-s.graze)*.6-neck.rotation.y)*(1-Math.exp(-dt*3));head.rotation.y=neck.rotation.y*.7;
   for(const[i,e]of ears.entries())e.rotation.y=(i?1:-1)*(.15+.5*g.run)+(Math.sin(time*.9+s.seed+i*2.4)>.86?.5*Math.sin(time*16):0);
   tail.rotation.x=-.3*g.run+(Math.sin(time*.7+s.seed)>.8?.4*Math.sin(time*13):.05*Math.sin(time*2));
   cape.rotation.x=.12+clamp(s.speed*.052,0,.95)+.05*Math.sin(time*7)*go;who.rotation.x=.05+.16*g.run-p*.5;who.position.y=1.58+bounce*.25;
  }};
 return s;
}

/** Prints left in the sand; each one is gone after twenty seconds. */
export const PRINT_LIFE=20;
export function buildPrints(land:Land,most=260){
 const shape=[-1,1].flatMap(s=>{const o:number[]=[];const pts=[[.012,-.075],[.055,-.06],[.062,.02],[.03,.085],[.012,.05]];for(let i=1;i<4;i++)for(const q of[pts[0],pts[i],pts[i+1]])o.push(q[0]*s,0,q[1]);return o});
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(shape,3));
 const at=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4),tilt=new THREE.InstancedBufferAttribute(new Float32Array(most*3).fill(-1e6),3);at.setUsage(THREE.DynamicDrawUsage);tilt.setUsage(THREE.DynamicDrawUsage);g.setAttribute('at',at);g.setAttribute('tilt',tilt);g.instanceCount=most;
 const m=new THREE.ShaderMaterial({uniforms:{uTime:U.time},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  vertexShader:`attribute vec4 at;attribute vec3 tilt;uniform float uTime;varying float vA;void main(){float age=uTime-tilt.z;vA=age<0.||age>${PRINT_LIFE.toFixed(1)}?0.:1.-smoothstep(${(PRINT_LIFE*.45).toFixed(1)},${PRINT_LIFE.toFixed(1)},age);vec3 p=position*1.35;float c=cos(at.w),s=sin(at.w);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);p.y=.03+p.x*tilt.x+p.z*tilt.y;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+p,1.);if(vA<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:'varying float vA;void main(){gl_FragColor=vec4(.25,.14,.11,vA*.36);}'});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;let n=0;
 return{mesh,add(x:number,z:number,yaw:number,time:number){const s=land.slope(x,z);at.setXYZW(n,x,land.height(x,z),z,yaw);tilt.setXYZ(n,s.x,s.z,time);at.needsUpdate=tilt.needsUpdate=true;n=(n+1)%most},
  alive:(time:number)=>{let c=0;for(let i=0;i<most;i++){const a=time-tilt.getZ(i);if(a>=0&&a<PRINT_LIFE)c++}return c}};
}
