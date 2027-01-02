// The physical day of High and Ultra: draws the sky once into a small picture, clouds into another, and takes everything
// else from the same model (atmosphere.ts): sunlight and its shadows, soft light in shade, reflections and haze.
// Low, phones and headsets keep the painted sky in ../Sky.tsx.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {BackSide,ClampToEdgeWrapping,Color,DirectionalLight,Fog,HalfFloatType,LightProbe,LinearFilter,Matrix4,Mesh,NoToneMapping,OrthographicCamera,PlaneGeometry,PMREMGenerator,RepeatWrapping,Scene,ShaderMaterial,SphereGeometry,Vector2,Vector3,Vector4,WebGLRenderTarget,type IUniform} from 'three';
import type {Air} from '../air';
import {lightAt} from '../Sky';
import {AIR,cloudTransmission,daylight,exposureFor,mistAt,openTo,skyLight,SKY_GLSL,SKY_MAP,sunThrough,type Daylight as Day} from './atmosphere';
import {installCascades} from './cascades';
import {finishing} from './finishing';
import type {Profile} from './profiles';
import {off} from './parts';

/** What the finishing pass and the water read. Written here once a frame. */
export type Sun={sky:IUniform;sun:IUniform<Vector3>;light:IUniform<Color>;haze:IUniform<number>;exposure:IUniform<number>;/** Sun and sky on level ground, for light that bounces indoors. */bounce:IUniform<Color>;/** 0 when no sun reaches the ground. */direct:IUniform<number>;
 /** The middle shadow picture and how to find a place in it, for sunbeams. */shade:IUniform;into:IUniform<Matrix4>;/** The hall whose air is lit: middle and floor, then radius; radius 0 is none. */hall:IUniform<Vector4>;/** How high its air reaches. */hallTop:IUniform<number>;/** Morning mist: how thick, a metre, and the height it lies on. */mist:IUniform<Vector2>};
export const newSun=():Sun=>({sky:{value:null},sun:{value:new Vector3(0,1,0)},light:{value:new Color(1,1,1)},haze:{value:1},exposure:{value:1},bounce:{value:new Color(.5,.5,.5)},direct:{value:1},shade:{value:null},into:{value:new Matrix4()},hall:{value:new Vector4(0,0,0,0)},hallTop:{value:0},mist:{value:new Vector2()}});
const EARTH=[.105,.115,.055] as const;
const FLAT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const NOISE=`float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){float y=floor(p.y),f=p.y-y;f=f*f*(3.-2.*f);return mix(n2(p.xz+y*vec2(37.,17.)),n2(p.xz+(y+1.)*vec2(37.,17.)),f);}
`;
const SKY_FRAG=`uniform vec3 uSun,uNight,uEarth,uGrey;uniform float uHaze,uOver,uGain;varying vec2 vUv;
${SKY_GLSL}${SKY_MAP}
void main(){vec3 d=skyDir(vUv),c=skyLight(d,uSun,uHaze)*uGain+uNight;c=c*(1.-uOver*.75)+uGrey;gl_FragColor=vec4(d.y<0.?mix(c,uEarth,smoothstep(0.,-.12,d.y)):c,1.);}`;
/** Real cloud depth: a layer from 1.5 to 2.6 km, marched, with sunlight dying inside it. The picture holds the upper half of the sky. */
const CLOUD_FRAG=(steps:number)=>`uniform vec3 uSun,uLit,uSoft;uniform sampler2D uSky;uniform float uTime,uCover,uRain;varying vec2 vUv;
${NOISE}${SKY_MAP}
float dense(vec3 p,bool fine){vec3 q=p*vec3(.42,1.,.42)+vec3(uTime*.0022,0.,uTime*.0008);float y=(p.y-1.5)/1.1,big=n2(q.xz*.8+3.)*.62+n2(q.xz*1.9+9.)*.38,shape=smoothstep(0.,.16,y)*smoothstep(1.,.25,y),b=big-mix(.66,.24,uCover);if(b<=0.)return 0.;
 float d=b*2.7*shape-(1.-n3(q*vec3(4.2,3.2,4.2)))*.34;if(fine&&d>0.)d-=(1.-n3(q*vec3(12.,8.,12.)+4.))*.17+(1.-n3(q*vec3(31.,20.,31.)))*.07;return max(d,0.)*(1.+uRain*1.5);}
float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){vec2 u=vUv*2.-1.;float rr=dot(u,u);if(rr>1.12){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 d=normalize(vec3(2.*u.x,1.-min(rr,.9985),2.*u.y));
 float a=1.5/max(d.y,.035),b=min(2.6/max(d.y,.035),a+9.),dt=(b-a)/${steps}.,jit=h2(gl_FragCoord.xy),T=1.,c=dot(d,uSun),far=smoothstep(34.,12.,a);vec3 L=vec3(0.);if(far<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float ph=mix(hg(c,.72),hg(c,-.2),.35);
 for(int i=0;i<${steps};i++){vec3 p=d*(a+(float(i)+jit)*dt);float q=dense(p,true);if(q<=.002)continue;float s=0.;for(int k=1;k<4;k++)s+=dense(p+uSun*float(k)*float(k)*.055,false)*(.055*float(2*k-1));
  float y=clamp((p.y-1.5)/1.1,0.,1.),ex=q*9.,t=exp(-ex*dt);
  // Three strengths of the same path stand in for light scattered many times inside the cloud.
  vec3 li=uLit*(ph*exp(-s*9.)+.055*exp(-s*3.2)+.028*exp(-s*1.1))*(1.-.6*exp(-q*14.))*3.1+uSoft*(.32+.68*y)*.3;L+=T*(1.-t)*li;T*=t;if(T<.01)break;}
 vec3 haze=texture2D(uSky,skyUV(normalize(vec3(d.x,max(d.y,.05),d.z)))).rgb;float air=exp(-a*.035);L=mix(haze*(1.-T),L,air);
 gl_FragColor=vec4(L*far,mix(1.,T,far));}`;
const DOME_VERT='varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}';
const DOME_FRAG=`uniform sampler2D uSky,uClouds,uNext;uniform float uBlend;uniform vec3 uSun,uDisc,moon;uniform float uNightly,uPlain,cloud;varying vec3 v;
${NOISE}${SKY_MAP}
void main(){vec3 d=normalize(v);vec3 look=uPlain>.5?d:normalize(vec3(d.x,max(d.y,.003),d.z)),c=texture2D(uSky,skyUV(look)).rgb;
 if(uPlain<.5){float s=dot(d,uSun);c+=uDisc*smoothstep(.999955,.99998,s);
 if(uNightly>.01&&d.y>0.){vec3 a=abs(d);vec2 q=(a.y>a.x&&a.y>a.z?d.xz/a.y+3.:a.x>a.z?d.yz/a.x+9.:d.xy/a.z+17.)*62.,g=floor(q);float r=h2(g);vec2 o=q-g-.5-(vec2(h2(g+11.),h2(g+23.))-.5)*.6;
  c+=vec3(.85,.92,1.)*smoothstep(.94,1.,r)*exp(-dot(o,o)*(90.+110.*h2(g+5.)))*1.2*uNightly*smoothstep(0.,.22,d.y);float m=dot(d,moon);c+=vec3(.86,.92,1.)*uNightly*(smoothstep(.99994,.99997,m)*(1.7+.6*n2(d.xy*190.))+pow(max(m,0.),420.)*.15+pow(max(m,0.),18.)*.02);}}
 if(d.y>.004){vec2 q=d.xz/(1.+d.y)*.5+.5;vec4 k=vec4(0.);/* Four reads soften the grain of the march, most of all low down, where a texel covers much sky. */float e=(1.1+3.*pow(1.-d.y,6.))/float(textureSize(uClouds,0).x);for(int i=0;i<4;i++){vec2 o=q+e*vec2(i<2?-1.:1.,(i&1)==0?-.6:.6);k+=.25*mix(texture2D(uClouds,o),texture2D(uNext,o),uBlend);}c=c*k.a+k.rgb;}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const target=(w:number,h:number,wrap=false)=>new WebGLRenderTarget(w,h,{type:HalfFloatType,depthBuffer:false,stencilBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter,wrapS:wrap?RepeatWrapping:ClampToEdgeWrapping});
/** Frames over which one cloud picture is drawn. */
const STRIPS=48;
const lum=(c:readonly number[])=>c[0]*.2126+c[1]*.7152+c[2]*.0722;

export function Daylight({air,where,profile,sun}:{air:Air;where:()=>{x:number;y:number;z:number};profile:Profile;sun:Sun}){
 const{gl,scene}=useThree(),lamps=useRef<(DirectionalLight|null)[]>([null,null,null]);
 useMemo(()=>installCascades(profile.taps),[profile]);
 const own=useMemo(()=>{
  const quad=new Mesh(new PlaneGeometry(2,2)),flat=new Scene(),eye=new OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;flat.add(quad);
  const sky=target(256,192,true),clouds=[0,1,2].map(()=>target(profile.cloudMap,profile.cloudMap)),v=(x=0,y=0,z=0)=>({value:new Vector3(x,y,z)});sun.sky.value=sky.texture;
  const skyMat=new ShaderMaterial({vertexShader:FLAT,fragmentShader:SKY_FRAG,depthTest:false,depthWrite:false,uniforms:{uSun:v(0,1),uNight:v(),uEarth:v(),uGrey:v(),uHaze:{value:1},uOver:{value:0},uGain:{value:1}}});
  const cloudMat=new ShaderMaterial({vertexShader:FLAT,fragmentShader:CLOUD_FRAG(profile.clouds),depthTest:false,depthWrite:false,uniforms:{uSun:v(0,1),uLit:v(),uSoft:v(),uSky:{value:sky.texture},uTime:{value:0},uCover:{value:0},uRain:{value:0}}});
  const uniforms={uSky:{value:sky.texture},uClouds:{value:clouds[0].texture},uNext:{value:clouds[1].texture},uBlend:{value:0},uSun:v(0,1),uDisc:v(),moon:{value:air.moon},uNightly:{value:0},uPlain:{value:0},cloud:air.cloud};
  const domeMat=new ShaderMaterial({side:BackSide,depthWrite:false,fog:false,vertexShader:DOME_VERT,fragmentShader:DOME_FRAG,uniforms}),ball=new SphereGeometry(50,32,20),dome=new Mesh(ball,domeMat);dome.frustumCulled=false;dome.renderOrder=-1;
  const plain=new Mesh(ball,new ShaderMaterial({side:BackSide,depthWrite:false,vertexShader:DOME_VERT,fragmentShader:DOME_FRAG,uniforms:{...uniforms,uPlain:{value:1}}})),around=new Scene();plain.frustumCulled=false;around.add(plain);
  return{quad,flat,eye,sky,clouds,skyMat,cloudMat,uniforms,dome,plain,around,pmrem:new PMREMGenerator(gl),probe:new LightProbe(),env:null as WebGLRenderTarget|null};
 },[gl,profile,air,sun]);
 useEffect(()=>()=>{own.sky.dispose();own.clouds.forEach(c=>c.dispose());own.skyMat.dispose();own.cloudMat.dispose();(own.dome.material as ShaderMaterial).dispose();(own.plain.material as ShaderMaterial).dispose();own.dome.geometry.dispose();own.quad.geometry.dispose();own.env?.dispose();own.pmrem.dispose();if(scene.environment===own.env?.texture)scene.environment=null},[own,scene]);
 const last=useRef({s:new Vector3(0,-9,0),cloud:-1,rain:-1,env:new Vector3(0,-9,0),envCloud:-9,frame:0,gain:1,envGain:1,strip:0,seen:new Vector3(0,-9,0),seenCloud:-9,day:null as Day|null});
 const t=useMemo(()=>({x:new Vector3(),y:new Vector3(),z:new Vector3(),c:new Vector3(),f:new Vector3(),up:new Vector3(0,1,0),side:new Vector3(1,0,0)}),[]);
 useFrame(({camera},dt)=>{
  if(finishing.idle)return;const l=last.current,w={cloud:air.cloud.value,rain:air.rain.value},moved=l.s.angleTo(air.sun)>.003||Math.abs(l.cloud-w.cloud)>.01||Math.abs(l.rain-w.rain)>.01;l.frame++;
  const draw=(m:ShaderMaterial,to:WebGLRenderTarget,from=0,part=1)=>{const h=to.height;to.scissorTest=part<1;to.scissor.set(0,Math.floor(h*from),to.width,Math.ceil(h*part)+1);const was=gl.getRenderTarget(),tone=gl.toneMapping,auto=gl.shadowMap.autoUpdate;own.quad.material=m;gl.toneMapping=NoToneMapping;gl.shadowMap.autoUpdate=false;gl.setRenderTarget(to);gl.render(own.flat,own.eye);gl.setRenderTarget(was);gl.toneMapping=tone;gl.shadowMap.autoUpdate=auto};
  if(moved||!l.day){
   l.s.copy(air.sun);l.cloud=w.cloud;l.rain=w.rain;
   const painted=lightAt(air.sun.y),clear={cloud:w.cloud,rain:w.rain},dark=Math.min(1,Math.max(0,-air.sun.y/.2)),nl=(painted.top.r+painted.top.g+painted.top.b)/3,night=[painted.top.r,painted.top.g,painted.top.b].map(v=>(v*.35+nl*.55)*.8*dark) as[number,number,number],haze=.95+w.rain*4+w.cloud*.45;
   // The eye's opening is laid on the light itself, not on the finished picture, so lamps, signs and doors keep the brightness
   // they were made with at every hour. Night, stars and moon are already in the picture's units.
   const plain=daylight(air.sun,clear,[0,0,0],EARTH,haze),gain=exposureFor(plain.level),d=l.day=daylight(air.sun,clear,night.map(v=>v*3/gain) as[number,number,number],EARTH,haze);l.gain=gain;
   for(const c of[d.sun,d.sky,...d.soft])for(let k=0;k<3;k++)c[k]*=gain;const over=Math.min(1,Math.max(w.rain*1.25,w.cloud*.45)),u=own.skyMat.uniforms,s0=Math.max(0,air.sun.y),grey=lum(d.sky)/Math.PI*.35*over;
   u.uSun.value.copy(air.sun);u.uNight.value.fromArray(night);u.uHaze.value=haze;u.uGain.value=gain;u.uOver.value=over;u.uGrey.value.set(grey*.97,grey,grey*1.03);u.uEarth.value.fromArray(d.sun.map((v,k)=>(v*s0+d.sky[k])*EARTH[k]/Math.PI));draw(own.skyMat,own.sky);
   own.uniforms.uSun.value.copy(air.sun);own.uniforms.uDisc.value.fromArray(d.sun).multiplyScalar(26);own.uniforms.uNightly.value=Math.min(1,Math.max(0,(-.02-air.sun.y)/.16))*(1-over*.8);
   // Hills, grass and trees around hand warm light back into the shade, and a camera balances for it: less blue, just as bright.
   d.soft.forEach((c,i)=>{const g=lum(c);own.probe.sh.coefficients[i].set(g*1.03+(c[0]-g)*.38,g+(c[1]-g)*.38,g*.95+(c[2]-g)*.38)});
   sun.sun.value.copy(air.sun);sun.haze.value=haze;sun.light.value.fromArray(d.sun);sun.bounce.value.fromArray(d.sun.map((v,k)=>v*s0*.5+d.sky[k]));sun.direct.value=Math.min(1,lum(d.sun)/gain*(1-over*.7));sun.exposure.value=off('open-eye')?(air.sun.y>.02?3.4:1.9):openTo(air.sun.y);
   // Whatever else mirrors the sky (pond, fish, leaves) reads these, in the brightness the painted sky used.
   const az=Math.hypot(air.sun.x,air.sun.z)||1,at=(y:number)=>{return skyLight({x:-air.sun.z/az*Math.sqrt(1-y*y),y,z:air.sun.x/az*Math.sqrt(1-y*y)},air.sun,haze).map((v,k)=>v*gain+night[k]+grey)};
   air.sky.top.fromArray(at(.75));air.sky.low.fromArray(at(.06));air.sky.lit.fromArray(d.sun).multiplyScalar(1/3);air.sky.glow.fromArray(d.sun).multiplyScalar(.12);
  }
  const d=l.day!;
  // Still, clear nights leave mist on low ground; the sun has burnt it off by the time it stands a hand's breadth or two up.
  sun.mist.value.x=off('mist')?0:mistAt(air.now.hour,air.sun.y,air.now.wind,w.cloud);
  const transmission=off('clouds')||off('cloud-shade')?1:cloudTransmission(air.sun,air.time.value,w.cloud);
  // Rebase every frame, even when the sky cache is unchanged. Never compound attenuation.
  sun.light.value.fromArray(d.sun).multiplyScalar(transmission);
  air.sky.lit.fromArray(d.sun).multiplyScalar(transmission/3);

  // Clouds are dear to draw, so the next picture is made a strip a frame while the sky fades from the last one to this one.
  // Only a jump (first frame, sleep till morning, a cut in a film) draws them whole.
  const set=()=>{const u=own.cloudMat.uniforms;u.uSun.value.copy(air.sun.y>-.06?air.sun:air.moon);/* Two kilometres up the sun stays white longer. */if(air.sun.y>-.06)u.uLit.value.fromArray(sunThrough(2,Math.max(air.sun.y,-.02)).map((v,_,a)=>(v*.62+(a[0]*.45+a[1]*.4+a[2]*.15)*.38)*AIR.sun*Math.min(l.gain,7)));else u.uLit.value.set(.12,.14,.19);u.uSoft.value.fromArray(d.sky);u.uTime.value=air.time.value;u.uCover.value=w.cloud;u.uRain.value=w.rain;l.seen.copy(air.sun);l.seenCloud=w.cloud+w.rain},show=()=>{const u=own.uniforms;u.uClouds.value=own.clouds[0].texture;u.uNext.value=own.clouds[1].texture};
  if(l.seen.angleTo(air.sun)>.06||Math.abs(l.seenCloud-w.cloud-w.rain)>.2){set();draw(own.cloudMat,own.clouds[0]);draw(own.cloudMat,own.clouds[1]);l.strip=0;own.uniforms.uBlend.value=0;show()}
  else{if(l.strip===0)set();if(l.strip<STRIPS&&!off('clouds'))draw(own.cloudMat,own.clouds[2],l.strip/STRIPS,1/STRIPS);l.strip++;const u=own.uniforms.uBlend;u.value=Math.min(1,u.value+Math.min(dt,.1)/4);
   if(l.strip>=STRIPS&&u.value>=1){own.clouds.push(own.clouds.shift()!);l.strip=0;u.value=0;show()}}
  if(l.env.angleTo(air.sun)>.03||Math.abs(l.gain/l.envGain-1)>.12||Math.abs(l.envCloud-w.cloud-w.rain*2)>.08){l.env.copy(air.sun);l.envGain=l.gain;l.envCloud=w.cloud+w.rain*2;const auto=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;const e=own.pmrem.fromScene(own.around,0,.1,100);gl.shadowMap.autoUpdate=auto;scene.environment=e.texture;own.env?.dispose();own.env=e}
  own.dome.position.copy(camera.position);
  // Haze is laid over the finished picture (Finish.tsx); the scene's own fog stands aside.
  if(scene.fog instanceof Fog){scene.fog.near=1e6;scene.fog.far=2e6}
  const bySun=air.sun.y>-.045,dir=bySun?air.sun:air.moon,p=where();
  t.z.set(dir.x,Math.max(.035,dir.y),dir.z).normalize();t.x.crossVectors(Math.abs(t.z.y)>.99?t.side:t.up,t.z).normalize();t.y.crossVectors(t.z,t.x);camera.getWorldDirection(t.f);t.f.y*=.3;{const m=lamps.current[1]?.shadow;sun.shade.value=bySun?m?.map?.texture??null:null;if(m)sun.into.value.copy(m.matrix)}
  profile.shadows.forEach(([half,size,every],i)=>{const lamp=lamps.current[i];if(!lamp)return;
   if(i===0){if(bySun)lamp.color.setRGB(d.sun[0],d.sun[1],d.sun[2]);else lamp.color.setRGB(.7,.78,.95);lamp.intensity=bySun?transmission:.42*Math.min(1,(-.045-air.sun.y)/.12)*Math.min(1,Math.max(0,air.moon.y/.12))*(1-w.cloud*.5)*(1-w.rain*.7)}
   const sh=lamp.shadow,due=l.frame%every===i%every||moved||sh.map===null||gl.shadowMap.needsUpdate;sh.autoUpdate=false;if(!due||(sh.map!==null&&off((['near','mid','far'] as const)[i])))return;
   // Near pictures sit ahead of the camera, held to whole texels so edges do not crawl; the player stays inside the first.
   const c=t.c.copy(camera.position).addScaledVector(t.f,half*(i===0?.62:.7));if(i===0&&Math.hypot(p.x-c.x,p.z-c.z)<half*1.6)c.lerp(t.side.set(p.x,p.y+1,p.z),.3);t.side.set(1,0,0);
   const texel=half*2/size,a=Math.round(c.dot(t.x)/texel)*texel,b=Math.round(c.dot(t.y)/texel)*texel,e=c.dot(t.z),deep=i===0?140:i===1?600:5000;
   lamp.target.position.set(0,0,0).addScaledVector(t.x,a).addScaledVector(t.y,b).addScaledVector(t.z,e);lamp.position.copy(lamp.target.position).addScaledVector(t.z,deep*.6);lamp.target.updateMatrixWorld();lamp.updateMatrixWorld();
   const k=sh.camera;if(k.right!==half||k.far!==deep){k.left=k.bottom=-half;k.right=k.top=half;k.near=0;k.far=deep;k.updateProjectionMatrix();sh.radius=1/(2*half);(sh as unknown as{intensity:number}).intensity=deep;sh.bias=-(i===2?2.2:.03+texel*1.2)/deep;sh.normalBias=i===2?1.5:texel*(i===0?2.2:1.6)+.004;sh.mapSize.set(size,size)}
   sh.needsUpdate=true});
 },-1);
 return<><primitive object={own.dome}/><primitive object={own.probe}/>{profile.shadows.map(([half],i)=><directionalLight key={half} ref={o=>{lamps.current[i]=o}} intensity={0} castShadow/>)}</>;
}
