// The finishing pass of High and Ultra, in linear light: occlusion, short screen shadows, haze over distance, exposure,
// glow, film response and edge smoothing. Loaded only when it is used.
import {forwardRef,useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Bloom,EffectComposer,N8AO,SMAA,ToneMapping} from '@react-three/postprocessing';
import {Effect,EffectAttribute,ToneMappingMode} from 'postprocessing';
import {HalfFloatType,Matrix4,Mesh,NearestFilter,OrthographicCamera,PerspectiveCamera,PlaneGeometry,Scene,ShaderMaterial,Uniform,Vector2,Vector3,Vector4,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three';
import {AIR,SKY_MAP} from './atmosphere';
import {finishing} from './finishing';
import type {Sun} from './Daylight';
import type {Profile} from './profiles';
import {off} from './parts';

const v=(q:readonly number[])=>`vec3(${q.map(n=>n.toFixed(6)).join()})`;
const FRAG=(steps:number,shafts:number)=>`${shafts?'uniform sampler2D uBeams;uniform vec4 uHall;':''}uniform sampler2D uSky,uMeter;uniform vec3 uSunDir,uEye,uLight;uniform float uHaze,uExpose,uDirect,uSteps;uniform vec2 uMist;uniform mat4 uView,uWorld,uBack,uProj;
${SKY_MAP}
vec3 seat(vec2 uv,float d){vec4 q=uBack*vec4(vec3(uv,d)*2.-1.,1.);return q.xyz/q.w;}
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
 vec3 c=inputColor.rgb;
 if(depth<.9999999){
  vec3 p=seat(uv,depth);float far=length(p);
  ${steps?`// What the shadow picture is too coarse for: grass on soil, stones, sills. A short walk toward the sun through the depth picture.
  if(uDirect>.05&&far<45.){vec3 s=normalize((uView*vec4(uSunDir,0.)).xyz);float len=.10+far*.018,jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),hit=0.;
   for(int i=0;i<${steps};i++){vec3 q=p+s*len*(float(i)+jit)/${steps.toFixed(1)};vec4 k=uProj*vec4(q,1.);vec2 w=k.xy/k.w*.5+.5;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)break;float gap=seat(w,readDepth(w)).z-q.z;if(gap>.006+far*.0016&&gap<.07+far*.02){hit=1.-float(i)/${steps.toFixed(1)};break;}}
   c*=1.-hit*.42*uDirect*smoothstep(45.,25.,far);}`:''}
  // Haze: the air between here and there takes light away and glows with the sky behind it. It thins with height.
  vec3 d=(uWorld*vec4(p/far,0.)).xyz;float km=far*.001,h0=max(uEye.y+190.,0.)*.001,rise=d.y*km,H=.55,thin=abs(rise)>1e-4?H*(1.-exp(-rise/H))/rise:1.,low=exp(-h0/H)*thin;
  vec3 take=exp(-km*(${v(AIR.rayleigh)}*1.6+vec3(.0185*uHaze*low+.004)));vec3 glow=texture2D(uSky,skyUV(normalize(vec3(d.x,max(d.y,.035),d.z)))).rgb;c=c*take+glow*(1.-take);
  // Morning mist: a shallow layer that lies over the lowest ground and the lake, and thins within a few metres of height. Its
  // edge is uneven, as cold air pools, and toward the sun it glows, because droplets send light mostly onward.
  if(uMist.x>0.){float lie=uEye.y-uMist.y,up=d.y*far,deepM=9.,through=abs(up)>.01?deepM*(exp(-max(lie,-30.)/deepM)-exp(-max(lie+up,-30.)/deepM))/up:exp(-max(lie,-30.)/deepM);
   vec3 at=uEye+d*far;float pool=.72+.28*sin(at.x*.021+1.7*sin(at.z*.013))*sin(at.z*.017+1.3*sin(at.x*.011)),m=1.-exp(-uMist.x*pool*through*max(far-4.,0.));
   float on=max(dot(d,uSunDir),0.);c=mix(c,glow*.82+uLight*uDirect*(.012+.10*pow(on,10.)),min(m,.82));}
 }
 ${shafts?SHAFTS:''}
 float seen=texture2D(uMeter,vec2(.5)).r;// uExpose is how far the eye may open beyond the open-air setting, which already lies in the light (Daylight.tsx).
 // In the open it meets the light half way, so noon still looks brighter than shade. In a room it opens further: an eye that has come in from
 // the sun sees the room, not a cellar, and a photographer would open the lens the same two stops.
 float gain=clamp(pow(.17/max(seen,.002),.5)${off('open-eye')?'':'*pow(max(1.,.08/max(seen,.002)),.33)'},.75,uExpose);
 // A trace of grain hides the steps an eight-bit screen would show in a clear sky.
 gain*=1.+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.014;outputColor=vec4(c*gain,inputColor.a);
}`;
/** How much of the light one metre of a hall's air scatters: incense and dust, not smoke. */
const DUST=.02;
/** Sunbeams: dust in the air of a hall, lit where the sun comes in. The line of sight is followed through the hall's air, a drum, and the
 * shadow picture says at each step whether the sun gets there. Dust sends light mostly onward (Henyey and Greenstein 1941), and some of it every way. */
const BEAMS=(n:number)=>`uniform sampler2D uDepth,uShade;uniform mat4 uInto,uWorld,uBack;uniform vec4 uHall;uniform vec3 uEye,uSunDir;uniform float uHallTop;varying vec2 vUv;
#include <packing>
void main(){vec4 e=uBack*vec4(vUv*2.-1.,min(texture2D(uDepth,vUv).r,.99999)*2.-1.,1.);vec3 to=e.xyz/e.w;float end=length(to),sum=0.;vec3 d=(uWorld*vec4(to/end,0.)).xyz;vec2 o=uEye.xz-uHall.xz;float a=max(dot(d.xz,d.xz),1e-5),b=dot(o,d.xz),k=b*b-a*(dot(o,o)-uHall.w*uHall.w);
 if(k>0.){k=sqrt(k);vec2 y=(vec2(uHall.y,uHall.y+uHallTop)-uEye.y)/(abs(d.y)<1e-4?1e-4:d.y);float t0=max(max((-b-k)/a,min(y.x,y.y)),0.),t1=min(min((-b+k)/a,max(y.x,y.y)),end);
  if(t1>t0){vec2 g=mod(floor(gl_FragCoord.xy),2.);float dt=(t1-t0)/${n}.,jit=(g.x*2.+abs(g.x-g.y)+.5)*.25;/* four neighbours stand a quarter step apart, and the blend takes all four alike */
   for(int i=0;i<${n};i++){vec4 q=uInto*vec4(uEye+d*(t0+(float(i)+jit)*dt),1.);sum+=step(q.z-.0004,unpackRGBAToDepth(texture2D(uShade,q.xy)));}
   float h=.62;sum*=dt*mix(1.,(1.-h*h)/pow(1.+h*h-2.*h*dot(d,uSunDir),1.5),.6)*.0796*${DUST};}}
 gl_FragColor=vec4(sum,end,0.,1.);}`;
/** The beams are worked out in a picture a quarter as wide and laid over the full one. Neighbours that lie at another distance count little, so light does not spill over an edge. */
const SMALLER=4;
const SHAFTS=`if(uHall.w>0.&&uDirect>.05){float end=length(seat(uv,min(depth,.99999))),sum=0.,all=1e-4;vec2 t=1./vec2(textureSize(uBeams,0));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=texture2D(uBeams,uv+vec2(float(x),float(y))*t).rg;float w=float((2-abs(x))*(2-abs(y)))*exp(-abs(q.g-end)/(.2+.06*end));sum+=q.r*w;all+=w;}c+=uLight*uDirect*sum/all;}`;
/** Haze and exposure. The meter reads the picture before this pass, a few hundred points, and settles over about a second like an eye. */
class AirEffect extends Effect{
 private a=new WebGLRenderTarget(1,1,{type:HalfFloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false});private b=this.a.clone();private first=true;private beams:WebGLRenderTarget|null=null;private march:ShaderMaterial|null=null;private quad:Mesh;
 private flat=new Scene();private eye=new OrthographicCamera(-1,1,1,-1,0,1);
 private meter=new ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uIn:{value:null},uWas:{value:null},uK:{value:1}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D uIn,uWas;uniform float uK;void main(){float s=0.,w=0.;for(int y=0;y<12;y++)for(int x=0;x<20;x++){vec2 u=(vec2(float(x),float(y))+.5)/vec2(20.,12.),q=(u-.5)*vec2(1.3,1.5);float k=exp(-dot(q,q)*2.)*(u.y>.72?.55:1.);float l=dot(min(texture2D(uIn,u).rgb,vec3(6.)),vec3(.2126,.7152,.0722));s+=log(max(l,.0008))*k;w+=k;}/* An eye shuts against bright light in under half a second and takes two to open in the dark. */float now=exp(s/w),was=texture2D(uWas,vec2(.5)).r,k=uK>=1.?1.:1.-exp(-uK*(now>was?4.5:1.3));gl_FragColor=vec4(mix(was,now,k),0.,0.,1.);}'});
 /** Held while tiles of one still are drawn, so every tile is exposed alike. */held=false;
 constructor(readonly cam:PerspectiveCamera,steps:number,shafts:number){
  super('AirEffect',FRAG(steps,shafts),{attributes:EffectAttribute.DEPTH,uniforms:new Map<string,Uniform>([['uSky',new Uniform(null)],['uMeter',new Uniform(null)],['uSunDir',new Uniform(new Vector3())],['uEye',new Uniform(new Vector3())],['uLight',new Uniform(new Vector3())],['uHaze',new Uniform(1)],['uExpose',new Uniform(1)],['uDirect',new Uniform(1)],['uSteps',new Uniform(0)],['uMist',new Uniform(new Vector2())],['uWorld',new Uniform(new Matrix4())],['uView',new Uniform(new Matrix4())],['uBack',new Uniform(new Matrix4())],['uProj',new Uniform(new Matrix4())],...(shafts?[['uBeams',new Uniform(null)],['uHall',new Uniform(new Vector4(0,0,0,0))]] as [string,Uniform][]:[])])});
  const q=this.quad=new Mesh(new PlaneGeometry(2,2),this.meter);q.frustumCulled=false;this.flat.add(q);
  if(shafts){this.beams=new WebGLRenderTarget(1,1,{type:HalfFloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false});const u=this.uniforms;
   this.march=new ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uDepth:{value:null},uShade:{value:null},uInto:{value:new Matrix4()},uHallTop:{value:0},uHall:u.get('uHall')!,uEye:u.get('uEye')!,uSunDir:u.get('uSunDir')!,uWorld:u.get('uWorld')!,uBack:u.get('uBack')!},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:BEAMS(shafts)});u.get('uBeams')!.value=this.beams.texture}
 }
 override setDepthTexture(t:Texture){if(this.march)this.march.uniforms.uDepth.value=t}
 override update(gl:WebGLRenderer,input:WebGLRenderTarget,dt=.016){
  const u=this.uniforms,c=this.cam;u.get('uView')!.value.copy(c.matrixWorldInverse);u.get('uWorld')!.value.copy(c.matrixWorld);u.get('uBack')!.value.copy(c.projectionMatrixInverse);u.get('uProj')!.value.copy(c.projectionMatrix);u.get('uEye')!.value.setFromMatrixPosition(c.matrixWorld);
  if(!this.held){const m=this.meter.uniforms;m.uIn.value=input.texture;m.uWas.value=this.a.texture;m.uK.value=this.first?1:Math.min(Math.max(dt,0),.5);this.first=false;const was=gl.getRenderTarget(),auto=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;gl.setRenderTarget(this.b);gl.render(this.flat,this.eye);gl.setRenderTarget(was);gl.shadowMap.autoUpdate=auto;[this.a,this.b]=[this.b,this.a]}
  u.get('uMeter')!.value=this.a.texture;
  if(this.march&&this.beams&&u.get('uHall')!.value.w>0&&u.get('uDirect')!.value>.05){this.beams.setSize(Math.max(1,Math.ceil(input.width/SMALLER)),Math.max(1,Math.ceil(input.height/SMALLER)));const was=gl.getRenderTarget(),auto=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;this.quad.material=this.march;gl.setRenderTarget(this.beams);gl.render(this.flat,this.eye);this.quad.material=this.meter;gl.setRenderTarget(was);gl.shadowMap.autoUpdate=auto}
 }
 follow(s:Sun){const u=this.uniforms;u.get('uSky')!.value=s.sky.value as Texture;u.get('uSunDir')!.value.copy(s.sun.value);u.get('uHaze')!.value=s.haze.value;u.get('uMist')!.value.copy(s.mist.value);u.get('uExpose')!.value=s.exposure.value;u.get('uDirect')!.value=s.direct.value*Math.min(1,Math.max(0,s.sun.value.y*8));u.get('uLight')!.value.set(s.light.value.r,s.light.value.g,s.light.value.b);
  if(this.march){const m=this.march.uniforms;m.uShade.value=s.shade.value;m.uInto.value.copy(s.into.value);m.uHallTop.value=s.hallTop.value;u.get('uHall')!.value.copy(s.hall.value);if(!s.shade.value)u.get('uHall')!.value.w=0}}
 override dispose(){super.dispose();this.a.dispose();this.b.dispose();this.meter.dispose();this.beams?.dispose();this.march?.dispose();this.quad.geometry.dispose()}
}
const Haze=forwardRef<AirEffect,{sun:Sun;steps:number;shafts:number}>(function Haze({sun,steps,shafts},ref){
 const camera=useThree(s=>s.camera) as PerspectiveCamera,effect=useMemo(()=>new AirEffect(camera,steps,shafts),[camera,steps,shafts]);
 useEffect(()=>{finishing.air=effect;return()=>{if(finishing.air===effect)finishing.air=null;effect.dispose()}},[effect]);
 useFrame(()=>effect.follow(sun));return<primitive ref={ref} object={effect} dispose={null}/>;
});
/** The grade, after the film response: a little more colour and contrast as before, and the split a colourist gives daylight: shade leans
 * to the blue of the sky that lights it, lights lean to the sun, more so the lower the sun stands. Strong colours are held back, so
 * grass and flowers do not turn to paint. Black and white stay where they are. */
const GRADE=`uniform float uWarm;void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
 vec3 c=clamp(inputColor.rgb,0.,1.);float l=dot(c,vec3(.2126,.7152,.0722)),most=max(c.r,max(c.g,c.b)),least=min(c.r,min(c.g,c.b)),rich=(most-least)/max(most,.001);
 c=mix(vec3(l),c,1.+.40*(1.-rich*.42));
 // Contrast turns round the middle grey of the picture as it is shown, with a soft foot and shoulder.
 c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.26);
 float mid=4.*l*(1.-l),shade=(1.-smoothstep(0.,.5,l))*mid,bright=smoothstep(.35,.9,l)*mid;
 c*=1.+shade*vec3(-.035,-.004,.05)+bright*mix(vec3(.008,.002,-.012),vec3(.045,.008,-.055),uWarm);
 outputColor=vec4(clamp(c,0.,1.),inputColor.a);}`;
class GradeEffect extends Effect{constructor(){super('GradeEffect',GRADE,{uniforms:new Map([['uWarm',new Uniform(0)]])})}}
const Grade=forwardRef<GradeEffect,{sun:Sun}>(function Grade({sun},ref){
 const effect=useMemo(()=>new GradeEffect(),[]);useEffect(()=>()=>effect.dispose(),[effect]);
 useFrame(()=>{const y=sun.sun.value.y;effect.uniforms.get('uWarm')!.value=Math.min(1,Math.max(0,(.45-y)/.4))*Math.min(1,Math.max(0,(y+.05)/.08))});
 return<primitive ref={ref} object={effect} dispose={null}/>;
});
type AO={configuration:{transparencyAware:boolean};autoDetectTransparency:boolean};
export default function Finish({sun,profile}:{sun:Sun;profile:Profile}){
 const ao=useRef<AO|null>(null),all=useRef<{setSize(w:number,h:number):void}|null>(null),size=useThree(s=>s.size),dpr=useThree(s=>s.viewport.dpr);
 // The composer follows the window by itself, but not a change of sharpness: without this one buffer keeps its old size and everybody has a dark, larger double.
 useEffect(()=>{all.current?.setSize(size.width,size.height)},[size,dpr]);
 // Its search for see-through things draws the scene twice more. Glass and water keep the shade of what is behind them.
 useEffect(()=>{if(ao.current){ao.current.autoDetectTransparency=false;ao.current.configuration.transparencyAware=false}},[profile]);
 const eye=useThree(s=>s.camera) as PerspectiveCamera;useFrame(()=>finishing.lens?.(eye),.5);// after everything that places the camera, before the composer draws
 return<EffectComposer ref={all as never} multisampling={profile.samples} enableNormalPass={false}>
  {profile.ao==='off'?<></>:<N8AO ref={ao as never} aoRadius={1.7} distanceFalloff={1} intensity={2.4} quality={profile.ao==='full'?'high':'low'} halfRes={profile.ao==='half'} depthAwareUpsampling/>}
  {off('haze')?<></>:<Haze sun={sun} steps={profile.contact} shafts={profile.shafts}/>}
  {profile.bloom?<Bloom mipmapBlur luminanceThreshold={1.6} luminanceSmoothing={.4} intensity={.22} radius={.72}/>:<></>}
  <ToneMapping mode={ToneMappingMode.AGX}/>
  <Grade sun={sun}/>
  {profile.smaa?<SMAA/>:<></>}
 </EffectComposer>;
}
