// Draws nature/meadow.ts around the eye: one draw for each kind of grass and flower. Squares are planted once and kept;
// plants near the rim shrink in the shader, so nothing is worked out again as one walks.
import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,InstancedBufferAttribute,InstancedMesh,MeshLambertMaterial,Vector3,Vector4,type Camera} from 'three';
import type {Air} from '../air';
import type {Channels} from '../scatter';
import type {Ground} from '../terrain';
import {FEET,press,pressed} from './feet';
import {replanted,type Lawn} from './replant';
import {growth,inView,isFlower,MEADOW,meadowShape,SQUARE,type Growth,type MeadowKind} from './meadow';
/** `reach`: metres of single blades. `far`: metres of the coarser meadow behind them, which begins at `from` (else where single blades end).
 *  `thin`: how much wider plants stand; `farThin`: the same for the coarser meadow. */
export type MeadowDetail={reach:number;far:number;flowers:number;thin:number;fine:boolean;from?:number;farThin?:number;/** Without the ankle-high grass: at a phone's size it is not seen. */low?:boolean};
const thinOf=(d:MeadowDetail,k:MeadowKind)=>k==='far'?d.farThin??d.thin:d.thin;
/** Metres past which a square of grass is drawn with plain blades. */
const PLAIN=8;
const MOST:Record<MeadowKind,number>={carpet:14,bunch:1.7,oat:1.1,far:.95,poppy:2,lupine:1,goldfields:2.4};
const VERT=`attribute vec2 edge;attribute float rank;uniform float uTime,uWind,uBudget;uniform vec4 uRim,uFeet[${FEET}];
`;
/** Shrinks at the rim, thins and widens with distance, sways in gusts that travel, and gives way to feet. */
const STAND=`vec4 seat=instanceMatrix[3];float off=distance(seat.xz,uRim.xy),own=fract(sin(dot(floor(seat.xz*50.),vec2(12.9898,78.233)))*43758.5453),
 rim=uRim.w*sqrt(uBudget),grown=(1.-smoothstep(rim*.62,rim*(.8+.2*own),off))*(uRim.z>0.?smoothstep(uRim.z*(.55+.25*own),uRim.z,off):1.);
#ifdef BLOOMS
 grown*=smoothstep(own*.9,own*.9+.12,uBloom);
#endif
 float eye=distance(seat.xyz,cameraPosition),stay=1.-.58*smoothstep(5.,24.,eye);if(rank>stay)grown=0.;
 // Looked down on, the far meadow lies back into the ground instead of standing in spikes.
 if(uRim.z>0.)grown*=1.-.85*smoothstep(.1,.4,(cameraPosition.y-seat.y)/max(eye,1.));
 transformed.xz+=edge*(.0011*max(eye-1.5,0.))*(.35+.65*uBudget);
 vec4 mvPosition=instanceMatrix*vec4(transformed*grown,1.);
 {float up=max(mvPosition.y-seat.y,0.),k=up*up/(up+.22);vec2 way=normalize(vec2(.86,.5));float run=dot(mvPosition.xz,way),side=dot(mvPosition.xz,vec2(-way.y,way.x)),
  gust=.5+.5*sin(run*.21-uTime*.95+1.7*sin(side*.09+uTime*.13)),flick=sin(uTime*4.2+own*40.+up*5.)*.5+sin(uTime*2.3+seat.x*1.3+seat.z*.9)*.5;
  vec2 lean=way*uWind*(.18+1.25*gust*gust)+vec2(-way.y,way.x)*flick*uWind*.24;
  float down=0.;for(int i=0;i<${FEET};i++){vec4 f=uFeet[i];if(f.w<=0.)continue;vec2 to=mvPosition.xz-f.xz;float d=length(to),by=(1.-smoothstep(f.w*.3,f.w,d))*(1.-smoothstep(.5,1.1,abs(seat.y-f.y)));lean+=to/max(d,.04)*by*1.9;down=max(down,by);}
  mvPosition.xz+=lean*k;float l=length(lean);mvPosition.y-=min(up*.85,k*l*l*.5/(1.+l)+up*down*.62);}
 mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`;
const COLOUR=(petals:boolean)=>`{vec3 blade=grassAt(${petals?'.8':'instanceColor.g'}),straw=vec3(.46,.345,.165)*uStraw;
 float dry=${petals?'0.':'clamp(color.g*(.75-.4*uGreen)+instanceColor.b*(.95-.6*uGreen),0.,1.)'};
 vColor=color.b>1.5?${petals?'instanceColor':'blade'}*color.r:color.b>.5?mix(straw,blade,uGreen*.35)*color.r:mix(blade,straw,dry)*color.r${petals?'':'*instanceColor.r'};}`;
function material(air:Air,petals:boolean,season:string,lit:number,rim:Vector4,budget:{value:number}){
 const m=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});if(petals)m.defines={BLOOMS:1};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uGreen:air.green,uBloom:air.bloom,uWet:air.wet,uTime:air.time,uWind:air.wind,uRim:{value:rim},uFeet:pressed,uBudget:budget,uStraw:{value:lit*1.25}});
  s.vertexShader='uniform float uStraw;\n'+VERT+season+s.vertexShader.replace('#include <color_vertex>',COLOUR(petals)).replace('#include <project_vertex>',STAND);
  s.fragmentShader='uniform float uWet;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.-.2*uWet;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
   // Low sun shines through standing blades.
   .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{float to=max(dot(-normalize(vViewPosition),directLight.direction),0.);reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb*vec3(1.1,1.15,.6))*(.12+.95*to*to*to);}
#endif`)};
 m.customProgramCacheKey=()=>'earth-meadow-'+petals+lit;return m;
}
/** Where grass is worth growing: around the player, or before the lens when that is elsewhere (a film shot, the flyover). */
const middle=(where:()=>{x:number;z:number},c:Camera,d:Vector3)=>{const p=where();if(Math.hypot(p.x-c.position.x,p.z-c.position.z)<9)return{x:c.position.x,z:c.position.z};const l=Math.hypot(d.x,d.z)||1;return{x:c.position.x+d.x/l*4,z:c.position.z+d.z/l*4}};
export function Meadow({ground,channels,where,detail,air,season,lit,budget}:{ground:Ground;channels:Channels;where:()=>{x:number;y?:number;z:number};detail:MeadowDetail;air:Air;/** The colour of grass through the year, as shader text. */season:string;lit:number;budget:MutableRefObject<number>}){
 const share=useMemo(()=>({value:1}),[]),set=useMemo(()=>MEADOW.filter(k=>k!=='carpet'||!detail.low).map(kind=>{const flower=isFlower(kind),reach=flower?detail.flowers:kind==='far'?detail.far:kind==='carpet'?detail.reach:detail.reach*1.25,rim=new Vector4(0,0,kind==='far'?detail.from??detail.reach*.95:0,reach),
  // Room for the squares in view, not for the whole ring.
  most=Math.ceil(MOST[kind]*Math.PI*(reach+SQUARE*.7)**2*.62/thinOf(detail,kind)**2)+400,paint=material(air,flower,season,lit,rim,share),made=(plain:boolean)=>{const m=new InstancedMesh(meadowShape(kind,detail.fine,plain),paint,most);
  m.instanceColor=new InstancedBufferAttribute(new Float32Array(most*3),3);m.count=0;m.frustumCulled=false;m.receiveShadow=true;/* Blades are too fine to tell in a rippled mirror and would cost as much again. */m.userData.notMirrored=true;return m};
  return{kind,reach,rim,most,/** Close by, and past PLAIN metres. */drawn:detail.fine&&(kind==='carpet'||kind==='bunch'||kind==='oat')?[made(false),made(true)]:[made(false)],squares:new Map<string,Growth>()}}),[detail,air,season,lit,share]);
 useEffect(()=>()=>set.forEach(({drawn})=>drawn.forEach(m=>{m.geometry.dispose();(m.material as MeshLambertMaterial).dispose();m.dispose()})),[set]);
 useEffect(()=>()=>set.forEach(s=>s.squares.clear()),[set,ground]);
 const last=useRef({x:1e9,z:1e9,dx:0,dz:0,wide:0,built:-1,above:false}),built=useRef(0),models=useRef(-1),lawns=useRef(new Set<Lawn>()),look=useMemo(()=>new Vector3(),[]);useEffect(()=>{last.current.built=-1},[set]);
 useFrame(({camera})=>{
  const me=where();press(0,me.x,Number.isFinite(me.y)?me.y!:ground.height(me.x,me.z),me.z);share.value+=(budget.current-share.value)*.05;
  camera.getWorldDirection(look);const p=middle(where,camera,look),flat=Math.hypot(look.x,look.z),dx=flat>.01?look.x/flat:1,dz=flat>.01?look.z/flat:0,half=flat<.6?3.2:Math.atan(1/Math.max(.2,camera.projectionMatrix.elements[0]))+.34;
  if(!ground.ready(p.x,p.z))return;for(const s of set)s.rim.set(p.x,p.z,s.rim.z,s.rim.w);
  // Squares are planted a few milliseconds at a time, nearest first; a film waits for all of them.
  const film=Boolean((window as unknown as{__livingEarthFilm?:unknown}).__livingEarthFilm),t0=performance.now(),eye={x:p.x,z:p.z,dx,dz,half},above=camera.position.y-ground.height(p.x,p.z)>PLAIN;let late=false;
  // A model arrived or left with its own green floor: the squares under it are planted again.
  if(models.current!==replanted.version){const now=new Map([...replanted.sets.values()].filter(v=>v.lawn).map(v=>[v.lawn!,v]));for(const l of new Set([...now.keys(),...lawns.current])){if(now.has(l)&&lawns.current.has(l))continue;const r=l.n*.2;for(const s of set)for(const key of s.squares.keys()){const[i,k]=key.split(',').map(Number);if((i+1)*SQUARE>l.x&&i*SQUARE<l.x+r&&(k+1)*SQUARE>l.z&&k*SQUARE<l.z+r)s.squares.delete(key)}}models.current=replanted.version;lawns.current=new Set(now.keys());built.current++}
  const seen=set.map(s=>isFlower(s.kind)&&air.bloom.value<.01?[]:inView(eye,s.reach));
  for(let q=0;q<set.length&&!late;q++)for(const[i,k]of seen[q]){const key=i+','+k;if(set[q].squares.has(key))continue;if(!film&&performance.now()-t0>2.5){late=true;break}
   if(![0,1].every(a=>[0,1].every(b=>ground.ready((i+a)*SQUARE,(k+b)*SQUARE))))continue;set[q].squares.set(key,growth(ground,channels,set[q].kind,i,k,thinOf(detail,set[q].kind)));built.current++}
  const l=last.current;if(l.built===built.current&&l.above===above&&Math.hypot(p.x-l.x,p.z-l.z)<1.5&&dx*l.dx+dz*l.dz>.985&&Math.abs(half-l.wide)<.05)return;
  last.current={x:p.x,z:p.z,dx,dz,wide:half,built:built.current,above};
  set.forEach((s,q)=>{s.drawn.forEach((m,which)=>{let n=0;const place=m.instanceMatrix.array as Float32Array,hue=m.instanceColor!.array as Float32Array;
   // From above, Low draws none: the blades would lie flat and cost as much as standing ones.
   for(const[i,k]of above&&!detail.fine?[]:seen[q]){const g=s.squares.get(i+','+k);if(!g?.count)continue;if(s.drawn.length>1&&(above||Math.hypot(Math.max(0,i*SQUARE-p.x,p.x-(i+1)*SQUARE),Math.max(0,k*SQUARE-p.z,p.z-(k+1)*SQUARE))>PLAIN)!==(which===1))continue;const take=Math.min(g.count,s.most-n);place.set(take===g.count?g.place:g.place.subarray(0,take*16),n*16);hue.set(take===g.count?g.look:g.look.subarray(0,take*3),n*3);n+=take;if(n>=s.most)break}
   m.count=n;m.visible=n>0;for(const[a,w]of[[m.instanceMatrix,16],[m.instanceColor!,3]] as const){a.clearUpdateRanges();a.addUpdateRange(0,n*w);a.needsUpdate=true}});
   if(s.squares.size>900)for(const key of s.squares.keys()){const[i,k]=key.split(',').map(Number);if(Math.hypot((i+.5)*SQUARE-p.x,(k+.5)*SQUARE-p.z)>s.reach*2+40)s.squares.delete(key)}});
 });
 return<>{set.flatMap(({kind,drawn})=>drawn.map((m,i)=><primitive key={kind+i} object={m}/>))}</>;
}
