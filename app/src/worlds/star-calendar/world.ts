// Everything you see that does not move by itself: ground, buildings, caves, jungle, water, light and air.
// Models are generated (assets/source/star-calendar); this file only loads them and gives them light.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {PROFILES,type Profile,type Quality} from './quality';
import PLAN from './data/plan.json';import ANCHORS from './data/anchors.json';import SCATTER from './data/scatter.json';
export type Spot={x:number;h:number;n:number;yaw:number;zone:string};
export const SPOTS=ANCHORS.anchors as unknown as Record<string,Spot>;
export const at=(id:string)=>{const a=SPOTS[id];return new T.Vector3(a.x,a.h,-a.n)};
export type Hour='morning'|'day'|'gold'|'night';
type Lamp={x:number;h:number;n:number;kind:'fire'|'star'|'water';r:number;flame?:number;zone:string};
const LIGHT:Record<Hour,{sun:number;tint:string;el:number;az:number;sky:number;fill:number;haze:string;glow:string;thick:number;expo:number}>={
 morning:{sun:3.4,tint:'#ffcf9a',el:22,az:118,sky:.9,fill:.62,haze:'#a3aca8',glow:'#ffc07a',thick:.0034,expo:1.02},
 day:{sun:4,tint:'#fff0d6',el:52,az:215,sky:.9,fill:.78,haze:'#94aab8',glow:'#ffe9c0',thick:.0024,expo:.95},
 gold:{sun:3.6,tint:'#ffa765',el:13,az:250,sky:1,fill:.65,haze:'#a58a7c',glow:'#ff9c50',thick:.0030,expo:1.05},
 night:{sun:.75,tint:'#9db9ff',el:40,az:200,sky:.42,fill:.5,haze:'#141d2b',glow:'#2a3a5a',thick:.0026,expo:1.25},
};
const HOURS:Hour[]=['morning','day','gold','night'];
const TINT:Record<string,[number,number,number,number]>={ashlar:[1.12,1.08,.98,.62],rubble:[1.12,1.07,.98,.62],stucco:[1.22,1.17,1.06,.62],plaster:[1.3,1.24,1.1,1],red:[1,.86,.8,1],pave:[1.1,1.06,.97,1],sacbe:[1.15,1.12,1.05,1],cave:[.62,.68,.68,.5],bark:[.95,.95,.9,1],palmbark:[1.3,1.25,1.15,1],carved:[1,.97,.9,1],soil:[.72,.72,.55,1]};
const MOSS:Record<string,number>={red:.5,plaster:.35,cave:.25,bark:.4,palmbark:.2,pave:.75,sacbe:.6,carved:.55,soil:.35};
const FLAT:Record<string,[string,number,number]>={wood:['#5a3a22',.78,0],clay:['#a05a34',.72,0],jade:['#2f8f72',.25,0],gold:['#d9a94a',.32,1],leaf:['#5b8a2c',.6,0],maize:['#e2bc55',.55,0],paper:['#d8c79a',.85,0],dark:['#050505',1,0],mirror:['#d6d2c4',.08,1],glow:['#7df5d8',.4,0],thatch:['#8f7a4c',.95,0],red:['#a4442f',.7,0]};
/** One shared set of numbers for every material: time, haze and sun, so nothing has to be updated twice. */
export type Air={t:{value:number};haze:{value:T.Color};glow:{value:T.Color};sun:{value:T.Vector3};thick:{value:number};under:{value:number};noise:{value:T.Texture};wind:{value:number}};
const HAZE_PARS=`uniform vec3 uHaze,uGlow,uSun;uniform float uThick,uUnder;varying vec3 vWorld;
vec3 lscHaze(vec3 c){vec3 d=vWorld-cameraPosition;float L=length(d);vec3 v=d/max(L,.001);float b=1./26.,dy=d.y;
 float q=abs(dy)>.02?(1.-exp(clamp(-b*dy,-20.,20.)))/(b*dy):1.;float amt=uThick*L*q*exp(-b*max(cameraPosition.y,-1.))+L*.00022;
 float dark=1.-exp(-L*.010);float f=mix(1.-exp(-min(amt,6.)),dark,uUnder);vec3 h=mix(uHaze+uGlow*pow(max(dot(v,uSun),0.),6.)*.55,vec3(.012,.036,.040),uUnder);return mix(c,h,f);}`;
export function airy(m:T.Material,air:Air,more?:(s:{vertexShader:string;fragmentShader:string;uniforms:Record<string,T.IUniform>})=>void,key=''){
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uHaze:air.haze,uGlow:air.glow,uSun:air.sun,uThick:air.thick,uUnder:air.under,uTime:air.t,uNoise:air.noise,uWind:air.wind});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;uniform float uTime,uWind;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlw=instanceMatrix*lw;\n#endif\nvWorld=(modelMatrix*lw).xyz;}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uNoise;uniform float uTime;\n'+HAZE_PARS).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=lscHaze(gl_FragColor.rgb);');
  more?.(s);
 };m.customProgramCacheKey=()=>'lsc'+key;return m;
}
function noiseTexture(){
 // Tileable value noise in four scales, one per channel.
 const n=256,d=new Uint8Array(n*n*4);let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let c=0;c<4;c++){const o=[4,8,16,32].map(f=>{const k=f*(c+1),g=Array.from({length:k*k},rnd);return(x:number,y:number)=>{const u=x*k,v=y*k,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),p=(q:number,r:number)=>g[(q%k)+(r%k)*k];return(p(i,j)*(1-s)+p(i+1,j)*s)*(1-t)+(p(i,j+1)*(1-s)+p(i+1,j+1)*s)*t}});
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;d[(y*n+x)*4+c]=255*Math.min(1,Math.max(0,(o[0](u,v)*.5+o[1](u,v)*.27+o[2](u,v)*.15+o[3](u,v)*.08)))}}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export type World=Awaited<ReturnType<typeof loadWorld>>;
export async function loadWorld(base:string,quality:Quality,renderer:T.WebGLRenderer,progress:(f:number,what:string)=>void){
 const P:Profile=PROFILES[quality],scene=new T.Scene(),gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),url=(p:string)=>base.replace(/\/?$/,'/')+p;
 const air:Air={t:{value:0},haze:{value:new T.Color()},glow:{value:new T.Color()},sun:{value:new T.Vector3(0,1,0)},thick:{value:.003},under:{value:0},noise:{value:noiseTexture()},wind:{value:1}};
 let got=0,all=1;const step=(what:string)=>progress(++got/all,what);
 const texture=new T.TextureLoader(),tex=async(p:string,srgb:boolean)=>{const t=await texture.loadAsync(url(p));t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(P.anisotropy,renderer.capabilities.getMaxAnisotropy());return t};
 const bin=async(p:string)=>{const r=await fetch(url(p));if(!r.ok)throw Error('Missing '+p);return r.arrayBuffer()};
 const zones=Object.keys(PLAN.zones).concat('homes','caves','formations'),stones=[...Object.keys(TINT),'grass','mud','moss'];all=zones.length*2+stones.length+12;
 // ---- materials
 const set:Record<string,{color:T.Texture;nor:T.Texture;arm:T.Texture}>={};
 await Promise.all(stones.map(async k=>{const[color,nor,arm]=await Promise.all([tex(`tex/${P.texture}/${k}_color.webp`,true),tex(`tex/${P.texture}/${k}_nor.webp`,false),tex(`tex/${P.texture}/${k}_arm.webp`,false)]);set[k]={color,nor,arm};step('stone')}));
 const mats=new Map<string,T.MeshStandardMaterial>();
 function material(name:string,baked:boolean):T.MeshStandardMaterial{
  const id=name+(baked?'+':'');const old=mats.get(id);if(old)return old;let m:T.MeshStandardMaterial;const st=TINT[name];
  if(st&&set[name]&&!(name==='red'&&!baked)){
   const q=set[name];m=new T.MeshStandardMaterial({map:q.color,normalMap:q.nor,roughnessMap:q.arm,roughness:1,metalness:0,vertexColors:baked});m.normalScale.setScalar(name==='carved'?1.35:1);
   const moss=(MOSS[name]??1).toFixed(2);
   airy(m,air,s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    {vec3 c=diffuseColor.rgb*vec3(${st[0].toFixed(3)},${st[1].toFixed(3)},${st[2].toFixed(3)});float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,${st[3].toFixed(2)});
     vec3 gn=normalize(cross(dFdx(vWorld),dFdy(vWorld)));vec2 w=vWorld.xz+vWorld.yy*.37;float a=texture2D(uNoise,w*.018).r,b=texture2D(uNoise,w*.13+vec2(vWorld.y*.05)).g,k=texture2D(uNoise,vec2((vWorld.x+vWorld.z)*.06,vWorld.y*.008)).b;
     c*=mix(1.,.55+a*.95,.8);float mo=clamp((abs(gn.y)*.34*step(0.,gn.y)+a*.9+b*.62-.98)*3.1*${moss},0.,.78*min(1.,${moss}+.2));float dk=clamp((k-.53)*2.6,0.,.6);c=mix(c,vec3(.10,.095,.085),dk*step(abs(gn.y),.6));
     c=mix(c,mix(vec3(.055,.085,.018),vec3(.17,.20,.05),b),mo);diffuseColor.rgb=c;}`)
    // The baked colour is how much sky a corner sees. It dims the light of the sky, and only a little of the sun.
    .replace('#include <color_fragment>','').replace('#include <aomap_fragment>',baked?'{float ao=vColor.r;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.72,1.,ao);}':'')},name+baked);
  }else{const f=FLAT[name]??FLAT.wood;m=new T.MeshStandardMaterial({color:f[0],roughness:f[1],metalness:f[2],vertexColors:baked});if(name==='leaf')m.side=T.DoubleSide;if(name==='glow'){m.emissive.set('#35f0c4');m.emissiveIntensity=1.6}
   const grain=name==='thatch'?'float gr=texture2D(uNoise,vec2(vWorld.x+vWorld.z,vWorld.y*.12)*vec2(1.7,.9)).a;diffuseColor.rgb*=.45+gr*1.15;':name==='wood'||name==='clay'?'diffuseColor.rgb*=.6+texture2D(uNoise,vWorld.xz*.4+vWorld.yy*.3).a*.8;':'';
   airy(m,air,s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',grain).replace('#include <aomap_fragment>',baked?'reflectedLight.indirectDiffuse*=vColor.r;reflectedLight.indirectSpecular*=vColor.r;':'')},name+baked)}
  m.name=name;mats.set(id,m);return m;
 }
 const dress=(o:T.Object3D)=>o.traverse(q=>{const m=q as T.Mesh;if(!m.isMesh)return;m.material=material((m.material as T.Material).name.replace(/\.\d+$/,''),!!m.geometry.attributes.color);m.castShadow=m.receiveShadow=true});
 // ---- buildings and caves
 const places=new T.Group(),near:{o:T.Object3D[];at:T.Vector3;r:number;zone:string}[]=[];scene.add(places);
 await Promise.all(zones.map(async z=>{
  const one=z==='caves'||z==='formations',lod=await Promise.all((one?[1]:[1,0]).map(async l=>{const g=(await gltf.loadAsync(url(`glb/${z}_${l}.glb`))).scene;dress(g);places.add(g);step('buildings');return g}));if(one)step('buildings');
  if(z==='caves')lod[0].traverse(q=>{(q as T.Mesh).castShadow=false});const p=(PLAN.zones as Record<string,{x:number;n:number;h:number;half:number[]}>)[z];
  near.push({o:lod,at:p?new T.Vector3(p.x,p.h,-p.n):new T.Vector3(),r:p?Math.hypot(...p.half):0,zone:z});
 }));
 // ---- ground
 const n=321,cell=2,half=320,heights=new Float32Array(await bin('height.bin'));
 const H=(x:number,z:number)=>{const u=Math.min(n-1.001,Math.max(0,(x+half)/cell)),v=Math.min(n-1.001,Math.max(0,(-z+half)/cell)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p:number,q:number)=>heights[(j+q)*n+i+p];return(g(0,0)*(1-a)+g(1,0)*a)*(1-b)+(g(0,1)*(1-a)+g(1,1)*a)*b};
 const C=PLAN.cenote,shafts=Object.values(PLAN.shafts) as {x:number;n:number;dx:number;dn:number;cut:number}[];
 const hole=(x:number,m:number)=>Math.hypot(x-C.x,m-C.n)<C.r+.4||shafts.some(s=>{const t=(x-s.x)*s.dx+(m-s.n)*s.dn,w=Math.abs((x-s.x)*s.dn-(m-s.n)*s.dx);return t>-1.2&&t<s.cut&&w<2.9});
 const splat=await tex('splat.png',false),tao=await tex('terrain_ao.png',false);splat.wrapS=splat.wrapT=tao.wrapS=tao.wrapT=T.ClampToEdgeWrapping;step('ground');
 const ground=airy(new T.MeshStandardMaterial({roughness:.93,metalness:0}),air,s=>{
  const u=s.uniforms;u.tS={value:splat};u.tA={value:tao};for(const[k,t]of Object.entries({c0:set.soil.color,c1:set.grass.color,c2:set.mud.color,c4:set.cave.color,c5:set.moss.color,n0:set.soil.nor,n4:set.cave.nor}))u[k]={value:t};
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tS,tA,c0,c1,c2,c4,c5,n0,n4;float lscAo;vec4 lscW;').replace('#include <map_fragment>',`{vec2 p=vWorld.xz,g=vec2((vWorld.x+320.)/640.,(320.-vWorld.z)/640.);vec4 w=texture2D(tS,vec2(g.x,g.y));vec3 tg=texture2D(tA,g).rgb;lscAo=tg.r;lscW=w;
   float a=texture2D(uNoise,p*.021).r,b=texture2D(uNoise,p*.19).g;vec3 gn=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
   vec3 s0=mix(texture2D(c0,p/3.2).rgb,texture2D(c0,p.yx/7.3).rgb,.4)*vec3(.80,.86,.62),s1=mix(texture2D(c1,p/4.).rgb,texture2D(c1,p.yx/9.1).rgb,.4)*vec3(.75,1.02,.50),s2=texture2D(c2,p/3.).rgb*.95;
   vec3 c=mix(s0,s1,smoothstep(.2,.8,w.r+b*.4-.2));c=mix(c,mix(s2,vec3(.56,.51,.42)*(.7+b*.6),.45),smoothstep(.25,.75,w.g+b*.3-.15));
   if(w.b>.02){vec3 q=abs(gn);q=pow(q,vec3(3.));q/=q.x+q.y+q.z;vec3 r=texture2D(c4,vWorld.zy/11.).rgb*q.x+texture2D(c4,vWorld.xz/11.).rgb*q.y+texture2D(c4,vWorld.xy/11.).rgb*q.z;r=mix(vec3(dot(r,vec3(.33))),r,.4)*vec3(.55,.62,.56);r=mix(r,vec3(.07,.10,.03),clamp((a+b*.5-.62)*2.4+gn.y*.4,0.,.8));c=mix(c,r,smoothstep(.15,.7,w.b+b*.3-.15));}
   c=mix(c,texture2D(c5,p/4.).rgb*vec3(.55,.58,.5),smoothstep(.5,1.,tg.g));c*=.62+a*.75;diffuseColor.rgb=c;}`)
   .replace('#include <normal_fragment_maps>',`{vec3 t=mix(texture2D(n0,vWorld.xz/3.2).xyz,texture2D(n4,vWorld.xz/11.).xyz,step(.4,lscW.b))*2.-1.;normal=normalize(normal+(viewMatrix*vec4(t.x,0.,-t.y,0.)).xyz*.65);}`)
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=lscAo;reflectedLight.indirectSpecular*=lscAo*.5;')},'ground') as T.MeshStandardMaterial;
 const land=new T.Group();{const q=8,w=(n-1)/q;for(let cj=0;cj<q;cj++)for(let ci=0;ci<q;ci++){
  const m=w+1,pos=new Float32Array(m*m*3),nor=new Float32Array(m*m*3),ix:number[]=[];
  for(let j=0;j<m;j++)for(let i=0;i<m;i++){const gi=ci*w+i,gj=cj*w+j,k=(j*m+i)*3,x=gi*cell-half,y=gj*cell-half,g=(a:number,b:number)=>heights[Math.min(n-1,Math.max(0,b))*n+Math.min(n-1,Math.max(0,a))];pos[k]=x;pos[k+1]=g(gi,gj);pos[k+2]=-y;const dx=(g(gi+1,gj)-g(gi-1,gj))/(2*cell),dy=(g(gi,gj+1)-g(gi,gj-1))/(2*cell),l=1/Math.hypot(dx,1,dy);nor[k]=-dx*l;nor[k+1]=l;nor[k+2]=dy*l;
   if(i<w&&j<w){const a=j*m+i,b=a+1,c=a+m,d=c+1;if(!hole(x+cell*2/3,y+cell/3))ix.push(a,b,d);if(!hole(x+cell/3,y+cell*2/3))ix.push(a,d,c)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setIndex(ix);const mesh=new T.Mesh(geo,ground);mesh.receiveShadow=true;land.add(mesh)}}
 {const pos:number[]=[],nor:number[]=[],ix:number[]=[],ring:number[][]=[];for(let i=0;i<n;i+=4)ring.push([i,0]);for(let i=0;i<n;i+=4)ring.push([n-1,i]);for(let i=n-1;i>=0;i-=4)ring.push([i,n-1]);for(let i=n-1;i>=0;i-=4)ring.push([0,i]);const R=[1,1.12,1.35,1.8,2.7];ring.forEach(([i,j],k)=>{const x=i*cell-half,y=j*cell-half,h=heights[j*n+i];R.forEach((f,q)=>{const e=q?Math.sin(k*.41+q*2.1)*9+Math.sin(k*.13+q)*14:0;pos.push(x*f,h*(1-q*.12)+e*q*.6,-y*f);nor.push(0,1,0);if(k<ring.length-1&&q<R.length-1){const a=k*R.length+q,b=a+R.length;ix.push(a,a+1,b,b,a+1,b+1)}})});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const mm=ground.clone();mm.onBeforeCompile=ground.onBeforeCompile;mm.customProgramCacheKey=ground.customProgramCacheKey;mm.side=T.DoubleSide;land.add(new T.Mesh(g,mm))}
 scene.add(land);
 // ---- jungle: one list of positions, drawn as few instanced meshes, near ones in detail
 const plants=(await gltf.loadAsync(url('plants.glb'))).scene;step('jungle');const shapes=new Map<string,{geo:T.BufferGeometry;mat:T.MeshStandardMaterial}[]>(),leafy=new Map<string,T.MeshStandardMaterial>();plants.updateMatrixWorld(true);
 const leaf=(src:T.MeshStandardMaterial)=>{const name=src.name.replace(/\.\d+$/,''),old=leafy.get(name);if(old)return old;const card=/^(leaf|frond)/.test(name),wood=/bark|rock|boulder/.test(name);let m:T.MeshStandardMaterial;
  if(name==='bark'||name==='palmbark')m=material(name,false);
  else{m=new T.MeshStandardMaterial({map:src.map,normalMap:card?null:src.normalMap,roughness:card?.62:.7,metalness:0,side:wood?T.FrontSide:T.DoubleSide,alphaTest:wood?0:.42});if(card)m.color.setRGB(1.0,1.12,.72);else if(!wood)m.color.setRGB(.95,1.05,.8);
   airy(m,air,s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(wood?'':'{vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float k=position.y*position.y*'+(card?'.0011':'.035')+';float g=sin(uTime*1.3+o.x*.7+o.z*.5+position.y*.4)+.5*sin(uTime*2.9+o.x*1.7+position.x*2.);transformed.xz+=vec2(.8,.5)*g*min(k,.35)*uWind;}'));
    if(!wood)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0',card?'1.0':'gl_FrontFacing ? 1.0 : - 1.0')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float th=pow(max(dot(normalize(vWorld-cameraPosition),uSun),0.),3.);reflectedLight.directDiffuse*=1.+.4*th;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.9,1.,.35)*th*.22*(1.-uUnder);}')},'leaf'+card+wood)}
  m.name=name;leafy.set(name,m);return m};
 plants.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;let q:T.Object3D|null=m;while(q&&!/^[a-zA-Z]+_\d$/.test(q.name))q=q.parent;if(!q)return;const geo=m.geometry.clone().applyMatrix4(m.matrixWorld),l=shapes.get(q.name)??[];l.push({geo,mat:leaf(m.material as T.MeshStandardMaterial)});shapes.set(q.name,l)});
 const data=new Float32Array(await bin('scatter.bin'));step('jungle');type Kind={tree:boolean;count:number;from:number;mtx:Float32Array;lod:T.InstancedMesh[][];used:number[];r:number};const kinds:Kind[]=[];{let from=0;const M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  SCATTER.species.forEach((s,si)=>{const tree=si<6,mtx=new Float32Array(s.count*16),lod:T.InstancedMesh[][]=[],max=Math.min(s.count,tree?s.count:1600);for(let i=0;i<s.count;i++){const k=(from+i)*5,y=data[k+4],z=data[k+3];M.compose(new T.Vector3(data[k],data[k+1],-data[k+2]),Q.setFromAxisAngle(up,y),new T.Vector3(z,z,z));M.toArray(mtx,i*16)}
   for(let l=0;l<3;l++){const g=shapes.get(`${s.id}_${l}`);if(!g)break;lod.push(g.map(q=>{const im=new T.InstancedMesh(q.geo,q.mat,max);im.frustumCulled=false;im.count=0;im.castShadow=l<2&&(tree||l===0);im.receiveShadow=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);return im}))}
   kinds.push({tree,count:s.count,from,mtx,lod,used:lod.map(()=>0),r:tree?9:1.6});from+=s.count})}
 const look=new T.Vector3();
 function jungle(cam:T.PerspectiveCamera,hidden:boolean){
  cam.getWorldDirection(look);const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,half=Math.atan(Math.tan(cam.fov*Math.PI/360)*Math.hypot(1,cam.aspect)),cos=Math.cos(half),sin=Math.sin(half);
  for(const k of kinds){const far=k.tree?P.trees:P.plants,far2=far*far,a2=(k.tree?34:13)**2,b2=(k.tree?110:1e9)**2;k.used.fill(0);
   if(!hidden)for(let i=0;i<k.count;i++){const m=i*16,dx=k.mtx[m+12]-cx,dy=k.mtx[m+13]-cy+(k.tree?6:0),dz=k.mtx[m+14]-cz,d2=dx*dx+dy*dy+dz*dz;if(d2>far2)continue;
     if(d2>1300){const f=dx*look.x+dy*look.y+dz*look.z,s=Math.sqrt(Math.max(0,d2-f*f));if(s*cos-f*sin>k.r)continue}else if(!k.tree&&d2>90&&dx*look.x+dz*look.z<-2)continue;
     let l=d2<a2?0:d2<b2?1:2;if(l>=k.lod.length)l=k.lod.length-1;const w=k.used[l];if(w>=k.lod[l][0].instanceMatrix.count)continue;k.used[l]++;const arr=k.lod[l][0].instanceMatrix.array as Float32Array,o=w*16;for(let q=0;q<16;q++)arr[o+q]=k.mtx[m+q]}
   k.lod.forEach((g,l)=>g.forEach((im,j)=>{if(j)im.instanceMatrix=g[0].instanceMatrix;im.count=k.used[l];im.visible=im.count>0;if(!j){im.instanceMatrix.clearUpdateRanges();im.instanceMatrix.addUpdateRange(0,k.used[l]*16);im.instanceMatrix.needsUpdate=true}}))}
 }
 // ---- grass that follows the traveller
 let grass:T.InstancedMesh|null=null;const wear=await (async()=>{const i=splat.image as CanvasImageSource&{width:number;height:number},c=document.createElement('canvas');c.width=c.height=321;const x=c.getContext('2d',{willReadFrequently:true})!;x.drawImage(i,0,0);const d=x.getImageData(0,0,321,321).data;return(px:number,pz:number)=>{const k=(Math.round((320-pz)/2)*321+Math.round((px+320)/2))*4;return[d[k],d[k+1],d[k+2]]}})();
 if(P.grass){const v:number[]=[],no:number[]=[],ix:number[]=[];let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<14;i++){const a=r()*6.28,b=r()*6.28,R=.2*Math.sqrt(r()),x=Math.cos(a)*R,z=Math.sin(a)*R,h=.16+r()*.3,L=h*(.2+r()*.6),w=.011,c=Math.cos(b),q=Math.sin(b),k=v.length/3;for(const[t,f]of[[0,1],[.55,.75],[1,.06]]){v.push(x+c*L*t*t-q*w*f,h*t,z+q*L*t*t+c*w*f,x+c*L*t*t+q*w*f,h*t,z+q*L*t*t-c*w*f);no.push(0,1,0,0,1,0)}ix.push(k,k+1,k+3,k,k+3,k+2,k+2,k+3,k+5,k+2,k+5,k+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setIndex(ix);const m=airy(new T.MeshStandardMaterial({color:'#6d8a35',roughness:.7,side:T.DoubleSide}),air,q=>{q.vertexShader=q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.xz+=vec2(.8,.5)*sin(uTime*1.8+o.x*.6+o.z*.4)*position.y*position.y*.35*uWind;}');q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>','{float a=texture2D(uNoise,vWorld.xz*.05).r;diffuseColor.rgb*=mix(vec3(.45,.6,.35),vec3(1.25,1.15,.7),a);}').replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))},'grass') as T.MeshStandardMaterial;
  grass=new T.InstancedMesh(g,m,P.grass);grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0;scene.add(grass)}
 const keep=Object.entries(PLAN.zones).filter(([k])=>k!=='undercity'&&k!=='bridge').map(([,z])=>z as {x:number;n:number;half:number[]});let gx=1e9,gz=1e9;
 function sow(x:number,z:number){if(!grass||Math.hypot(x-gx,z-gz)<5)return;gx=x;gz=z;const R=Math.sqrt(P.grass)*.42,c=.62,M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0);let k=0;for(let i=Math.floor((x-R)/c);i<(x+R)/c&&k<P.grass;i++)for(let j=Math.floor((z-R)/c);j<(z+R)/c&&k<P.grass;j++){const h=Math.sin(i*127.1+j*311.7)*43758.5453,f=h-Math.floor(h),h2=Math.sin(i*269.5+j*183.3)*43758.5453,f2=h2-Math.floor(h2),px=(i+f)*c,pz=(j+f2)*c;if(Math.abs(px)>318||Math.abs(pz)>318||Math.hypot(px-x,pz-z)>R)continue;const w=wear(px,pz);if(w[1]>50||w[2]>90||f*255>w[0]*1.15)continue;if(keep.some(q=>Math.abs(px-q.x)<q.half[0]&&Math.abs(-pz-q.n)<q.half[1])||hole(px,-pz))continue;const y=H(px,pz);M.compose(new T.Vector3(px,y-.02,pz),Q.setFromAxisAngle(up,f*6.28),new T.Vector3(1,.7+f2*.9,1));grass.setMatrixAt(k++,M)}grass.count=k;grass.instanceMatrix.needsUpdate=true}
 // ---- water
 const water=(await gltf.loadAsync(url('glb/water.glb'))).scene;step('water');const falls:Record<string,T.Mesh>={};
 const still=airy(new T.MeshStandardMaterial({color:'#1d5247',roughness:.07,metalness:0,transparent:true,opacity:.88,envMapIntensity:1.3}),air,s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`{vec2 p=vWorld.xz;float t=uTime*.03;vec2 a=texture2D(uNoise,p*.09+vec2(t,t*.7)).ba,b=texture2D(uNoise,p*.21-vec2(t*1.3,t)).ab;vec2 q=(a+b-1.)*.42;normal=normalize(normal+(viewMatrix*vec4(q.x,0.,q.y,0.)).xyz);}`).replace('#include <opaque_fragment>','{float fr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);diffuseColor.a=mix(.72,.97,fr);}\n#include <opaque_fragment>')},'still') as T.MeshStandardMaterial;
 const fall=(part:T.IUniform<number>)=>{const m=airy(new T.MeshStandardMaterial({color:'#e8f2f3',roughness:.45,transparent:true,side:T.DoubleSide,depthWrite:false}),air,s=>{s.uniforms.uPart=part;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFall;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFall=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFall;uniform float uPart;').replace('#include <opaque_fragment>',`{vec2 p=vec2(vFall.x*.9,vFall.y*.10-uTime*.34);float a=texture2D(uNoise,p).a*.6+texture2D(uNoise,p*vec2(2.7,1.6)+.3).b*.4;float w=smoothstep(.30,.62,a);diffuseColor.a=mix(.30,.95,w)*(1.-uPart);outgoingLight=mix(outgoingLight*vec3(.45,.62,.62),outgoingLight,w);}\n#include <opaque_fragment>`)},'fall') as T.MeshStandardMaterial;return m};
 const part={value:0},open={value:0};water.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;const k=(m.name||m.parent?.name||'').replace(/[._]?\d+$/,'');falls[k]=m;m.receiveShadow=true;m.material=k.startsWith('fall')?fall(k==='fall_mid'?part:open):still;m.renderOrder=2});scene.add(water);
 // ---- sky and sun
 const skies={} as Record<Hour,T.DataTexture>,envs={} as Record<Hour,T.Texture>,pm=new T.PMREMGenerator(renderer),hdr=new RGBELoader();for(const h of HOURS){const t=await hdr.loadAsync(url(`sky/${h}.hdr`));t.mapping=T.EquirectangularReflectionMapping;skies[h]=t;envs[h]=pm.fromEquirectangular(t).texture;step('sky')}pm.dispose();
 const dome=new T.Mesh(new T.SphereGeometry(900,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:skies.morning},b:{value:skies.morning},k:{value:0},g:{value:1},uHaze:air.haze,uGlow:air.glow,uSun:air.sun,uUnder:air.under,stars:{value:0},uTime:air.t},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:`varying vec3 v;uniform sampler2D a,b;uniform float k,g,uUnder,stars,uTime;uniform vec3 uHaze,uGlow,uSun;
  vec2 e(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  void main(){vec3 d=normalize(v);vec2 u=e(d);vec3 c=mix(textureLod(a,u,0.).rgb,textureLod(b,u,0.).rgb,k)*g;vec3 q=d*190.,i=floor(q),f=fract(q)-.5;float s=h(i);c+=stars*step(.9965,s)*smoothstep(.34,.0,length(f))*(.6+.4*sin(uTime*2.+s*900.))*vec3(.9,.95,1.)*smoothstep(.02,.3,d.y)*1.6;
  float z=exp(-max(d.y,0.)*7.);c=mix(c,uHaze+uGlow*pow(max(dot(d,uSun),0.),6.)*.55,z*.85);gl_FragColor=vec4(mix(min(c,vec3(12.)),vec3(.012,.036,.040),uUnder),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
 const sun=new T.DirectionalLight('#fff',3);if(P.shadow){sun.castShadow=true;sun.shadow.mapSize.setScalar(P.shadow);const c=sun.shadow.camera;c.left=c.bottom=-P.reach;c.right=c.top=P.reach;c.near=1;c.far=420;sun.shadow.bias=-.0004;sun.shadow.normalBias=.09;(sun.shadow as unknown as {intensity:number}).intensity=.96}scene.add(sun,sun.target);
 let hour:Hour='morning',next:Hour='morning',mixT=1;const c1=new T.Color(),c2=new T.Color(),lerp=T.MathUtils.lerp;
 const setHour=(h:Hour,now=false)=>{if(h===next&&!now)return;hour=next;next=h;mixT=now?1:0};
 // ---- lamps: every flame is drawn, only the nearest few give light
 const lamps=(ANCHORS.lamps as Lamp[]).map(l=>({...l,p:new T.Vector3(l.x,l.h,-l.n)})),bulbs=Array.from({length:P.lamps},()=>{const l=new T.PointLight('#ff9a45',0,16,1.5);scene.add(l);return{l,of:null as (typeof lamps)[number]|null}});
 const flameG=new T.PlaneGeometry(1,1.5).translate(0,.62,0),flameM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:air.t,uNoise:air.noise},vertexShader:'varying vec2 u;varying float s;void main(){u=uv;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);s=o.x*3.+o.z;float z=length(instanceMatrix[0].xyz);vec4 c=modelViewMatrix*o;c.xy+=position.xy*z;gl_Position=projectionMatrix*c;}',fragmentShader:'varying vec2 u;varying float s;uniform float uTime;uniform sampler2D uNoise;void main(){vec2 p=u*2.-1.;float n=texture2D(uNoise,vec2(u.x*.35+s*.13,u.y*.28-uTime*.42)).a;p.x+=(n-.5)*1.1*u.y;float d=length(vec2(p.x*(1.25+u.y*1.7),p.y*.92+.12));float f=smoothstep(.85,.1,d+(n-.5)*.5);vec3 c=mix(vec3(1.,.20,.02),vec3(1.,.78,.34),f)*f*2.6;gl_FragColor=vec4(c,f);}'});
 const flames=new T.InstancedMesh(flameG,flameM,lamps.length+8);flames.frustumCulled=false;{const M=new T.Matrix4();let k=0;for(const l of lamps)if(l.kind==='fire'){const z=l.flame?.78:.3;M.makeScale(z,z,z).setPosition(l.x,l.flame?l.flame+.02:l.h-.22,-l.n);flames.setMatrixAt(k++,M)}flames.count=k}scene.add(flames);
 const kindle=(id:string)=>{const p=at(id),y=p.y+1.32,z=p.z+(id.startsWith('gate.fire')?-1:0);const M=new T.Matrix4().makeScale(.9,.9,.9).setPosition(p.x,y,z);flames.setMatrixAt(flames.count++,M);flames.instanceMatrix.needsUpdate=true;lamps.push({x:p.x,h:y+1,n:-z,kind:'fire',r:16,zone:SPOTS[id].zone,flame:y,p:new T.Vector3(p.x,y+1,z)})};
 // ---- small lights in the air: pollen by day, fireflies at night, spray by the falls
 let motes:T.Points|null=null;if(P.motes){const a=new Float32Array(P.motes*3),r=new Float32Array(P.motes);for(let i=0;i<P.motes;i++){a[i*3]=Math.random();a[i*3+1]=Math.random();a[i*3+2]=Math.random();r[i]=Math.random()}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('r',new T.BufferAttribute(r,1));motes=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:air.t,night:{value:0},px:{value:1}},vertexShader:'attribute float r;uniform float uTime,night,px;varying float k;void main(){vec3 b=vec3(44.,9.,44.);vec3 p=position*b+vec3(sin(uTime*.21+r*40.),sin(uTime*.33+r*70.)*.6,cos(uTime*.17+r*90.))*1.4;p=mod(p-cameraPosition,b)-b*.5+cameraPosition;p.y-=.0;vec4 v=viewMatrix*vec4(p,1.);k=mix(.16,pow(max(0.,sin(uTime*(1.+r)+r*50.)),6.),night);gl_Position=projectionMatrix*v;gl_PointSize=px*mix(16.,46.,night)*(.5+r)/max(.6,-v.z);}',fragmentShader:'varying float k;uniform float night;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(mix(vec3(1.,.93,.75),vec3(.75,1.,.35),night)*a*k,a*k);}'}));motes.frustumCulled=false;scene.add(motes)}
 const spray=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:air.t,uNoise:air.noise,uHaze:air.haze},vertexShader:'varying vec2 u;varying float s;uniform float uTime;void main(){u=uv;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);s=fract(o.x*.37+o.z*.71);float z=length(instanceMatrix[0].xyz);o.y+=sin(uTime*.4+s*20.)*.5;vec4 c=modelViewMatrix*o;c.xy+=position.xy*z;gl_Position=projectionMatrix*c;}',fragmentShader:'varying vec2 u;varying float s;uniform float uTime;uniform sampler2D uNoise;uniform vec3 uHaze;void main(){float d=length(u-.5);float n=texture2D(uNoise,u*.28+vec2(s,-uTime*.05+s)).r;gl_FragColor=vec4(uHaze*.9+.12,smoothstep(.5,.05,d)*smoothstep(.3,.8,n)*.34);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),22);{const M=new T.Matrix4();for(let i=0;i<22;i++){const z=6+i%4*2.2;M.makeScale(z,z*.8,z).setPosition(-178+(i%11-5)*2.4,i<14?.8+i%3:11+i%3*2,i<14?-141:-161);spray.setMatrixAt(i,M)}}spray.frustumCulled=false;spray.renderOrder=3;scene.add(spray);
 // ---- props are handed to the game, which moves them
 const props=(await gltf.loadAsync(url('glb/props.glb'))).scene;step('things');dress(props);const prop=(k:string)=>{const o=props.getObjectByName(k);if(!o)throw Error('No prop '+k);const c=o.clone();c.position.set(0,0,0);const g=new T.Group();g.add(c);return g};
 {const G=PLAN.zones.garden,M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0),kindsOf=['crop_maize','crop_beans','crop_squash','crop_cacao'];for(let c=0;c<4;c++){const spots:number[][]=[];for(let i=0;i<3;i++)for(let j=0;j<4;j++){if((i===0||i===2)&&(j===1||j===2))continue;if((i*4+j*3+1)%4!==c)continue;for(let a=0;a<5;a++)for(let b=0;b<4;b++)spots.push([G.x-26+j*17.3-4.4+a*2.2,G.n-19+i*18-3.6+b*2.4,Math.sin(a*7+b*13+i*3+j)])}
  prop(kindsOf[c]).traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;const im=new T.InstancedMesh(m.geometry,m.material as T.Material,spots.length);spots.forEach(([x,y,r],k)=>{const z=1+r*.16;M.compose(new T.Vector3(x+r*.2,.70,-y+r*.15),Q.setFromAxisAngle(up,r*3),new T.Vector3(z,z,z));im.setMatrixAt(k,M)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();scene.add(im)})}}
 const inCenote=(p:T.Vector3)=>Math.hypot(p.x-C.x,-p.z-C.n)<C.r+6;let was='';
 const W={scene,air,prop,H,part,open,kindle,setHour,material,sun,hour:()=>next,falls,set,
  /** Metres to the closest burning or glowing lamp, for sound. */
  frame(dt:number,cam:T.PerspectiveCamera,eye:T.Vector3){
   air.t.value+=dt;mixT=Math.min(1,mixT+dt/9);const a=LIGHT[hour],b=LIGHT[next],k=mixT*mixT*(3-2*mixT),deep=eye.y<-5&&!inCenote(eye),u=air.under.value+=((deep?1:0)-air.under.value)*Math.min(1,dt*2.2);
   const el=lerp(a.el,b.el,k)*Math.PI/180,az=lerp(a.az,b.az,k)*Math.PI/180,s=air.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
   air.haze.value.copy(c1.set(a.haze)).lerp(c2.set(b.haze),k).multiplyScalar(.8);air.glow.value.copy(c1.set(a.glow)).lerp(c2.set(b.glow),k);air.thick.value=lerp(a.thick,b.thick,k);
   sun.color.copy(c1.set(a.tint)).lerp(c2.set(b.tint),k);sun.intensity=lerp(a.sun,b.sun,k)*(1-u);const g=P.reach/14||4,tx=Math.round(eye.x/g)*g,tz=Math.round(eye.z/g)*g;sun.target.position.set(tx,eye.y,tz);sun.position.set(tx,eye.y,tz).addScaledVector(s,200);
   const m=dome.material as T.ShaderMaterial;m.uniforms.a.value=skies[hour];m.uniforms.b.value=skies[next];m.uniforms.k.value=k;m.uniforms.g.value=lerp(a.sky,b.sky,k);m.uniforms.stars.value=lerp(hour==='night'?1:0,next==='night'?1:0,k);dome.position.copy(cam.position);
   scene.environment=envs[k<.5?hour:next];(scene as T.Scene&{environmentIntensity:number}).environmentIntensity=lerp(a.fill,b.fill,k)*(1-u*.72)*(mixT<1?1-.35*Math.sin(Math.PI*k):1);renderer.toneMappingExposure=lerp(lerp(a.expo,b.expo,k),2.1,u);
   dome.visible=u<.98;land.visible=!deep||u<.97;const below=deep&&u>.97;jungle(cam,below);if(grass){grass.visible=!below&&eye.y>-3;if(grass.visible)sow(eye.x,eye.z)}
   for(const q of near){const cave=q.zone==='caves'||q.zone==='formations';if(cave){q.o[0].visible=eye.y<2.5||cam.position.y<2.5||inCenote(eye)||deep;continue}const d=q.r?Math.hypot(q.at.x-cam.position.x,(q.at.y-cam.position.y)*.6,q.at.z-cam.position.z)-q.r:20,low=q.zone==='undercity';const shaft=(PLAN.shafts as Record<string,{x:number;n:number;dx:number;dn:number}>)[q.zone],show=low?eye.y<-4||deep:!below||q.zone==='cenote'||!!shaft&&Math.hypot(eye.x-shaft.x-shaft.dx*12,eye.z+shaft.n+shaft.dn*12)<30;q.o[0].visible=show&&d<P.near;q.o[1].visible=show&&d>=P.near}
   for(const f of['fall_cliff','fall_left','fall_mid','fall_right','river','pool'])if(falls[f])falls[f].visible=!below;spray.visible=!below&&Math.hypot(cam.position.x+178,cam.position.z+150)<190;
   lamps.sort((p,q)=>p.p.distanceToSquared(eye)+(p.kind==='star'?-20:0)-q.p.distanceToSquared(eye)-(q.kind==='star'?-20:0));const want=lamps.slice(0,bulbs.length);for(const q of bulbs)if(!q.of||!want.includes(q.of)){q.l.intensity*=Math.max(0,1-dt*9);if(q.l.intensity<.6||!q.of){q.of=want.find(w=>!bulbs.some(v=>v.of===w))??null;if(q.of){q.l.position.copy(q.of.p);q.l.color.set(q.of.kind==='fire'?'#ff8f3d':q.of.kind==='star'?'#5fdcff':'#45d6c4');q.l.distance=q.of.r*(deep?2.1:1.4)}}}else{const day=1-.45*(1-u)*(next==='night'?0:1),t=(q.of.kind==='fire'?70:80)*(q.of.r/14)*(1+u*.8)*day*(q.of.kind==='fire'?.9+.1*Math.sin(air.t.value*11+q.of.x)+.06*Math.sin(air.t.value*23+q.of.n):1);q.l.intensity+=(t-q.l.intensity)*Math.min(1,dt*5)}
   if(motes){const q=(motes.material as T.ShaderMaterial).uniforms;q.night.value=lerp(hour==='night'?1:0,next==='night'?1:0,k);q.px.value=renderer.domElement.height/900;motes.visible=u<.5}
   const h=hour+next;if(h!==was){was=h}},
  dispose(){scene.traverse(o=>{const m=o as T.Mesh;m.geometry?.dispose?.();for(const q of[m.material].flat())(q as T.Material|undefined)?.dispose?.()});for(const q of Object.values(set)){q.color.dispose();q.nor.dispose();q.arm.dispose()}for(const h of HOURS){skies[h].dispose();envs[h].dispose()}}};
 return W;
}
