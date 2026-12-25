// Scanned leaves and grass at run time, and far trees pictured from the near ones. The sprays are made by
// scripts/assets/foliage.mjs; without them (Low, no network at build time) plants keep their painted leaves.
import {useEffect,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {Box3,Color,DoubleSide,LinearFilter,LinearMipmapLinearFilter,Mesh,OrthographicCamera,RepeatWrapping,Scene,ShaderMaterial,SRGBColorSpace,Vector4,WebGLRenderTarget,type BufferGeometry,type Texture,type WebGLRenderer} from 'three';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {FORMS,isTree,SPECIES_OF,type PlantKind} from '../nature/species';
export const LEAF_CARDS=['oak','valley-oak','sycamore','cottonwood','willow','walnut','leather','fine','grass'] as const;
export type Foliage=Record<typeof LEAF_CARDS[number],Texture>;
/** Which spray a plant wears. */
export const cardOf=(k:PlantKind):typeof LEAF_CARDS[number]=>isTree(k)?k:SPECIES_OF[k].fine?'fine':'leather';
const kept=new Map<string,Promise<Foliage|null>>(),users=new Map<WebGLRenderer,number>();
async function load(gl:WebGLRenderer,size:number):Promise<Foliage|null>{
 const r=await fetch('/surfaces/surfaces.json');if(!r.ok||!((await r.json()) as{photographs?:boolean}).photographs)return null;
 const l=new KTX2Loader().setTranscoderPath('/surfaces/basis/').detectSupport(gl);
 try{const all=await Promise.all(LEAF_CARDS.map(async k=>{const t=await l.loadAsync(`/surfaces/leaf-${k}-${size}.ktx2`);t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());t.wrapS=t.wrapT=RepeatWrapping;t.needsUpdate=true;return[k,t] as const}));return Object.fromEntries(all) as unknown as Foliage}finally{l.dispose()}
}
/** The scanned sprays, or null while they load or when there are none. */
export function useFoliage(maps:number):Foliage|null{
 const gl=useThree(s=>s.gl),[f,set]=useState<Foliage|null>(null);
 useEffect(()=>{if(!maps){set(null);return}let live=true;const size=maps>512?1024:512,key=String(size);if(!kept.has(key))kept.set(key,load(gl,size).catch(()=>{kept.delete(key);return null}));kept.get(key)!.then(v=>{if(live)set(v)});return()=>{live=false}},[gl,maps]);
 useEffect(()=>{users.set(gl,(users.get(gl)??0)+1);return()=>{const n=(users.get(gl)??1)-1;users.set(gl,n);if(!n)setTimeout(()=>{if(users.get(gl))return;users.delete(gl);for(const[k,p]of kept){kept.delete(k);void p.then(v=>v&&Object.values(v).forEach(t=>t.dispose()))}},2000)}},[gl]);
 return f;
}
/** The plant that stands for each outline. */
const MODEL:Record<typeof FORMS[number],PlantKind>={broad:'oak',tall:'sycamore',vase:'willow',mound:'toyon',airy:'sage',tuft:'wildrye',stone:'rock'};
/** Where the outlines are pictured; empty until bakeCrowns has run. */
export const crownTarget=(cols:number,rows:number,cell=512)=>new WebGLRenderTarget(cols*cell,rows*cell,{minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter,generateMipmaps:true,colorSpace:SRGBColorSpace,anisotropy:4});
/** Pictures every outline from the plant that is drawn close by, so a tree does not change as one walks up to it. */
export function bakeCrowns(gl:WebGLRenderer,rt:WebGLRenderTarget,parts:Record<PlantKind,BufferGeometry[]>,leaves:Foliage,cols:number){
 const cell=rt.width/cols,scene=new Scene(),eye=new OrthographicCamera(),was=gl.getRenderTarget(),auto=gl.autoClear,colour=gl.getClearColor(new Color()),alpha=gl.getClearAlpha(),shadows=gl.shadowMap.autoUpdate,view=gl.getViewport(new Vector4());
 gl.shadowMap.autoUpdate=false;gl.autoClear=false;gl.setRenderTarget(rt);gl.setClearColor(0x4c4c4c,0);gl.clear();
 FORMS.forEach((form,i)=>{
  const kind=MODEL[form],[a,b]=SPECIES_OF[kind].leaf,mid=new Color(a).lerp(new Color(b),.5),g=parts[kind][0],box=new Box3().setFromBufferAttribute(g.getAttribute('position') as never),w=Math.max(-box.min.x,box.max.x)*1.01,h=box.max.y*1.01;
  // Colour is kept as a share of the species' own, which is multiplied back in when the outline is drawn.
  const m=new ShaderMaterial({side:DoubleSide,uniforms:{map:{value:leaves[cardOf(kind)]},mid:{value:mid},cut:{value:form==='tuft'||form==='stone'?0:1}},vertexShader:'attribute vec3 color;attribute float leaf;varying vec3 vC,vP;varying float vL;varying vec2 vU;void main(){vC=color;vL=leaf;vU=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D map;uniform vec3 mid;uniform float cut;varying vec3 vC,vP;varying float vL;varying vec2 vU;void main(){vec4 t=vec4(vec3(.42),1.);if(vL>.5&&cut>.5){if(vL>1.5)discard;t=texture2D(map,vU);if(t.a<.4)discard;}else if(cut>.5&&vP.y>.12&&${isTree(kind)?'false':'true'}){t=texture2D(map,vP.xy*3.7);t.rgb=t.a<.45?vec3(.12):t.rgb*.8;}
 vec3 c=vC*t.rgb*${isTree(kind)?'1.':'1.'};float l=dot(c,vec3(.25,.6,.15))/dot(mid,vec3(.25,.6,.15));gl_FragColor=vec4(clamp(mix(vec3(l),c/mid,.45)*${isTree(kind)?'1.5':'1.15'},0.,1.),1.);}`});
  const mesh=new Mesh(g,m);mesh.frustumCulled=false;scene.add(mesh);Object.assign(eye,{left:-w,right:w,bottom:0,top:h,near:.01,far:20});eye.position.set(0,0,10);eye.updateProjectionMatrix();eye.updateMatrixWorld();
  rt.viewport.set(i%cols*cell,Math.floor(i/cols)*cell,cell,cell);gl.setRenderTarget(rt);gl.render(scene,eye);scene.remove(mesh);m.dispose()});
 gl.setRenderTarget(was);gl.setViewport(view);gl.setClearColor(colour,alpha);gl.autoClear=auto;gl.shadowMap.autoUpdate=shadows;
}
