// Draws the streamed ground, its drainage lines and illustrative planting. Data and rules live in terrain.ts and scatter.ts.
import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,DodecahedronGeometry,CylinderGeometry,DoubleSide,Euler,IcosahedronGeometry,InstancedMesh,Matrix4,MeshLambertMaterial,Quaternion,Vector3,type IUniform} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {padWeight,wantedTiles,loadTile,type Ground} from './terrain';
import {hash,patch,plantsIn,type Channels,type Plant} from './scatter';

type RGB=[number,number,number];
const mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const lin=(hex:string):RGB=>new Color(hex).toArray() as RGB;
const GOLD=lin('#b9a45c'),GREEN=lin('#7d9450'),BRUSH=lin('#5f7443'),EARTH=lin('#a08258'),STONE=lin('#9b9482'),DAMP=lin('#6c7d47'),PATH=lin('#c3b28a');
/** Ground colour from slope, noise and drainage: grass, brush, bare earth and rock. */
function tint(g:Ground,c:Channels,x:number,z:number,steep:number,detail:boolean):RGB{
 let v=mix(GOLD,GREEN,Math.min(1,Math.max(0,patch(x,z,120,1)*1.5-.35)));
 v=mix(v,BRUSH,Math.min(1,Math.max(0,steep*1.7-.25))*.8);
 v=mix(v,EARTH,Math.max(0,patch(x,z,46,2)-.62)*1.6);
 v=mix(v,STONE,Math.min(1,Math.max(0,steep-.72)*2.2));
 if(detail){const d=c.near(x,z);v=mix(v,DAMP,Math.max(0,1-d/22)*.8);let w=0;for(const p of g.pads)w=Math.max(w,padWeight(p,x,z));v=mix(v,PATH,w*.38)}
 return v;
}
/** Adds close-up grain to the vertex colours, so ground stays crisp underfoot without any texture file. */
function groundMaterial(){
 const m=new MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vWorld;\nfloat gh(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+vec2(1.,1.)),f.x),f.y);}\n'+
   s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat near=1.-smoothstep(40.,260.,length(vWorld-cameraPosition));vec2 gp=mod(vWorld.xz,1024.);float grain=gn(gp*.35)*.5+(gn(gp*2.3)*.32+gn(gp*11.)*.22)*near+.27*(1.-near);diffuseColor.rgb*=.72+.56*grain;');
 };
 return m;
}
function geometry(position:number[],colour:number[],index:number[],normal?:number[]){
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(position),3));g.setAttribute('color',new BufferAttribute(new Float32Array(colour),3));
 g.setIndex(index);if(normal)g.setAttribute('normal',new BufferAttribute(new Float32Array(normal),3));else g.computeVertexNormals();g.computeBoundingSphere();return g;
}
/** A grid patch with the split terrain.ts walks on, and a skirt that hides hairline joins between detail levels. */
function sheet(ox:number,oz:number,step:number,n:number,height:(x:number,z:number)=>number,colour:(x:number,z:number,steep:number)=>RGB,skip:(cx:number,cz:number)=>boolean,skirt:number){
 const pos:number[]=[],col:number[]=[],nor:number[]=[],idx:number[]=[],w=n+1,h=new Float32Array(w*w);
 for(let r=0;r<w;r++)for(let c=0;c<w;c++)h[r*w+c]=height(ox+c*step,oz+r*step);
 for(let r=0;r<w;r++)for(let c=0;c<w;c++){const x=ox+c*step,z=oz+r*step,at=(a:number,b:number)=>a<0||b<0||a>n||b>n?height(ox+a*step,oz+b*step):h[b*w+a];
  // The slope looks past the edge, so neighbouring sheets are lit alike and no seam shows.
  const sx=(at(c+1,r)-at(c-1,r))/(step*2),sz=(at(c,r+1)-at(c,r-1))/(step*2),l=Math.hypot(sx,1,sz);nor.push(-sx/l,1/l,-sz/l);pos.push(x-ox,h[r*w+c],z-oz);col.push(...colour(x,z,Math.hypot(sx,sz)))}
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(skip(ox+(c+.5)*step,oz+(r+.5)*step))continue;const a=r*w+c;idx.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 if(skirt){const edge=(a:number,b:number)=>{const k=pos.length/3;for(const v of[a,b]){pos.push(pos[v*3],pos[v*3+1]-skirt,pos[v*3+2]);nor.push(nor[v*3],nor[v*3+1],nor[v*3+2]);col.push(col[v*3],col[v*3+1],col[v*3+2])}idx.push(a,b,k,b,k+1,k,a,k,b,b,k,k+1)};
  for(let i=0;i<n;i++){edge(i,i+1);edge(n*w+i,n*w+i+1);edge(i*w,(i+1)*w);edge(i*w+n,(i+1)*w+n)}}
 return geometry(pos,col,idx,nor);
}

/** Ribbons along the recorded drainage lines inside one tile, laid on the ground. */
function ribbons(g:Ground,c:Channels,key:string){
 const o=g.tileOrigin(key),s=g.world.tile.cells*g.world.grid.cell,pos:number[]=[],col:number[]=[],idx:number[]=[],stone=lin('#8f8a78'),bed=lin('#6f6c58');
 for(const l of c.lines)for(let i=0;i+3<l.length;i+=2){
  const mx=(l[i]+l[i+2])/2,mz=(l[i+1]+l[i+3])/2;if(mx<o.x-s||mx>o.x+2*s||mz<o.z-s||mz>o.z+2*s)continue;
  const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],len=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(len/2.5)),nx=-dz/(len||1),nz=dx/(len||1);let open=false;
  for(let k=0;k<=n;k++){const x=l[i]+dx*k/n,z=l[i+1]+dz*k/n;if(x<o.x||x>o.x+s||z<o.z||z>o.z+s||g.pads.some(p=>padWeight(p,x,z)>0)){open=false;continue}
   const wide=1+hash(Math.round(x),Math.round(z),4)*.5,b=pos.length/3;for(const e of[-1,-.35,.35,1]){const px=x+nx*wide*e,pz=z+nz*wide*e;pos.push(px-o.x,g.natural(px,pz)+(Math.abs(e)<1?.07:.02),pz-o.z);col.push(...(Math.abs(e)<1?bed:stone))}
   if(open)for(let q=0;q<3;q++)idx.push(b-4+q,b+q,b-3+q,b-3+q,b+q,b+1+q);open=true}
 }
 return idx.length?geometry(pos,col,idx):null;
}

const shade=(g:BufferGeometry,hex:string,top=hex)=>{const a=lin(hex),b=lin(top),p=g.getAttribute('position'),c=new Float32Array(p.count*3);g.computeBoundingBox();const lo=g.boundingBox!.min.y,hi=g.boundingBox!.max.y;for(let i=0;i<p.count;i++){const v=mix(a,b,(p.getY(i)-lo)/(hi-lo||1));c.set(v,i*3)}g.setAttribute('color',new BufferAttribute(c,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g};
/** Rough, rounded lumps for canopies and shrubs, drawn from code: no asset files. */
const lump=(x:number,y:number,z:number,r:number,seed:number,low:string,high:string,detail=2)=>{const g=new IcosahedronGeometry(r,detail),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=.82+.36*hash(Math.round(a*40/r),Math.round(b*40/r)*7+Math.round(c*40/r),seed);p.setXYZ(i,a*k+x,b*k*.86+y,c*k+z)}const q=g.getAttribute('normal');for(let i=0;i<p.count;i++){const a=p.getX(i)-x,b=p.getY(i)-y+r*.25,c=p.getZ(i)-z,l=Math.hypot(a,b,c)||1;q.setXYZ(i,a/l,b/l,c/l)}return shade(g,low,high)};
function kinds(){
 const trunk=(x:number,z:number,h:number,lean:number)=>{const g=new CylinderGeometry(.028,.055,h,6,1);g.translate(0,h/2,0);g.rotateZ(lean);g.translate(x,0,z);return shade(g,'#5c4a38','#75614a')};
 const oak=mergeGeometries([trunk(0,0,.5,.06),trunk(.02,0,.52,-.42),trunk(0,.02,.5,.5),lump(0,.76,0,.3,1,'#3f5a30','#7f9650'),lump(.27,.6,.06,.23,2,'#3a552d','#76904b'),lump(-.26,.58,-.05,.24,3,'#3c572e','#7a934d'),lump(.02,.6,.27,.21,4,'#385229','#728b47'),lump(-.04,.62,-.27,.22,5,'#3b562c','#789049')])!;
 const shrub=mergeGeometries([lump(0,.36,0,.5,6,'#56683c','#93a062'),lump(.36,.26,.16,.34,7,'#51633a','#8a9a5c'),lump(-.3,.24,-.2,.32,8,'#5a6a3c','#99a468')])!;
 const stone=new DodecahedronGeometry(.8,0);stone.scale(1.2,.7,1);const rock=shade(stone,'#7d7768','#aba491');
 for(const g of[oak,shrub,rock])g.computeBoundingSphere();return{oak,shrub,rock};
}

export type Wind={uTime:IUniform<number>};
function plantMaterial(wind:Wind|null){
 const m=new MeshLambertMaterial({vertexColors:true,flatShading:false});
 if(wind)m.onBeforeCompile=s=>{s.uniforms.uTime=wind.uTime;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat sway=sin(uTime*1.3+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17+position.y*3.)*.018*max(0.,position.y-.25);transformed.x+=sway;transformed.z+=sway*.6;\n#endif')};
 return m;
}

function Plants({plants,origin,parts,material,shadow}:{plants:Plant[];origin:{x:number;z:number};parts:ReturnType<typeof kinds>;material:Record<Plant['kind'],MeshLambertMaterial>;shadow:boolean}){
 const meshes=useMemo(()=>(['oak','shrub','rock'] as const).flatMap(kind=>{
  const own=plants.filter(p=>p.kind===kind);if(!own.length)return[];
  const mesh=new InstancedMesh(parts[kind],material[kind],own.length),m=new Matrix4(),q=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color();
  own.forEach((p,i)=>{e.set(0,p.yaw,0);q.setFromEuler(e);const tall=.86+p.tone*.3;m.compose(v.set(p.x-origin.x,p.y-(kind==='oak'?.12:.08),p.z-origin.z),q,s.set(p.size,p.size*tall,p.size));mesh.setMatrixAt(i,m);const t=.82+p.tone*.34;mesh.setColorAt(i,c.setRGB(t*(.96+p.tone*.1),t,t*.95))});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=shadow&&kind!=='rock';mesh.receiveShadow=true;return[mesh];
 }),[plants,origin,parts,material,shadow]);
 useEffect(()=>()=>meshes.forEach(m=>m.dispose()),[meshes]);
 return<group position={[origin.x,0,origin.z]}>{meshes.map((m,i)=><primitive key={i} object={m}/>)}</group>;
}

type Tile={key:string;ground:BufferGeometry;channel:BufferGeometry|null;plants:Plant[];origin:{x:number;z:number}};
export type Detail={near:number;plants:number;density:number;grass:number;shadows:boolean};
export const RICH:Detail={near:620,plants:330,density:1,grass:9000,shadows:true},LIGHT:Detail={near:230,plants:120,density:.55,grass:1500,shadows:false};

export function LandView({ground,channels,where,detail,onTiles,onError,reduced}:{ground:Ground;channels:Channels;where:()=>{x:number;z:number};detail:Detail;onTiles:(plants:ReadonlyMap<string,Plant[]>)=>void;onError:(failed:boolean)=>void;reduced:boolean}){
 const material=useMemo(groundMaterial,[]),strip=useMemo(()=>new MeshLambertMaterial({vertexColors:true,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),[]);
 const parts=useMemo(kinds,[]),wind=useMemo<Wind>(()=>({uTime:{value:0}}),[]),leaf=useMemo(()=>{const w=plantMaterial(wind);return{oak:w,shrub:w,rock:plantMaterial(null)}},[wind]);
 const[tiles,setTiles]=useState<Tile[]>([]),kept=useRef(new Map<string,Tile>()),busy=useRef(new Set<string>()),clock=useRef(1),fails=useRef(0),waitUntil=useRef(0),live=useRef(true),[spot,setSpot]=useState({x:0,z:0});
 const far=useMemo(()=>{const{world:w}=ground,s=w.tile.cells*w.grid.cell,out:{key:string;geometry:BufferGeometry;x:number;z:number}[]=[];
  for(let k=0;k<w.tile.rows;k++)for(let i=0;i<w.tile.cols;i++){const x=w.grid.x0+i*s,z=w.grid.z0+k*s;out.push({key:i+'-'+k,x,z,geometry:sheet(x,z,w.grid.cell*w.overview.step,w.tile.cells/w.overview.step,(a,b)=>ground.far(a,b),(a,b,st)=>tint(ground,channels,a,b,st*1.15,false),()=>false,14)})}return out},[ground,channels]);
 useEffect(()=>{live.current=true;const own=kept.current,going=busy.current;return()=>{live.current=false;for(const t of own.values()){t.ground.dispose();t.channel?.dispose()}own.clear();going.clear()}},[ground]);
 useEffect(()=>()=>far.forEach(t=>t.geometry.dispose()),[far]);
 const pads=useMemo(()=>{const w=ground.world,out:{x:number;z:number;key:string}[]=[],c=w.grid.cell;for(const p of ground.pads)for(let x=Math.floor((p.x-40-w.grid.x0)/c);x<=(p.x+40-w.grid.x0)/c;x++)for(let z=Math.floor((p.z-40-w.grid.z0)/c);z<=(p.z+40-w.grid.z0)/c;z++){const a=w.grid.x0+x*c,b=w.grid.z0+z*c;if(ground.fine(a+c/2,b+c/2)&&!out.some(q=>q.x===a&&q.z===b))out.push({x:a,z:b,key:ground.key(a+c/2,b+c/2)})}return out},[ground]);
 const build=(key:string):Tile=>{
  const o=ground.tileOrigin(key),n=ground.world.tile.cells,col=(x:number,z:number,s:number)=>tint(ground,channels,x,z,s,true);
  const base=sheet(o.x,o.z,5,n,(x,z)=>{const a=Math.min(x,o.x+n*5-.001),b=Math.min(z,o.z+n*5-.001);return ground.ready(a,b)?ground.natural(a,b):ground.far(a,b)},col,(x,z)=>ground.fine(x,z),5);
  const cells=pads.filter(p=>p.key===key);let whole=base;
  if(cells.length){const all=cells.map(p=>{const q=sheet(p.x,p.z,1,5,(x,z)=>ground.height(x,z),col,()=>false,0);q.translate(p.x-o.x,0,p.z-o.z);return q});whole=mergeGeometries([base,...all])!;whole.computeBoundingSphere();base.dispose();all.forEach(q=>q.dispose())}
  return{key,ground:whole,channel:ribbons(ground,channels,key),plants:plantsIn(ground,channels,key,detail.density),origin:o};
 };
 useFrame((_,dt)=>{
  if(!reduced)wind.uTime.value+=Math.min(dt,.1);
  clock.current+=dt;if(clock.current<.3)return;clock.current=0;
  const p=where(),want=wantedTiles(ground.world,p.x,p.z,detail.near),keep=new Set(wantedTiles(ground.world,p.x,p.z,detail.near+160));let changed=false;
  for(const[key,t]of kept.current)if(!keep.has(key)){kept.current.delete(key);ground.drop(key);changed=true;window.setTimeout(()=>{t.ground.dispose();t.channel?.dispose()},400)}
  if(performance.now()>waitUntil.current)for(const key of want){if(kept.current.has(key)||busy.current.has(key)||busy.current.size>=4)continue;busy.current.add(key);
   loadTile(key).then(data=>{busy.current.delete(key);if(!live.current)return;ground.add(key,data);kept.current.set(key,build(key));fails.current=0;onError(false);publish()},()=>{busy.current.delete(key);if(!live.current)return;waitUntil.current=performance.now()+Math.min(15000,1000*2**fails.current++);if(fails.current>1)onError(true)})}
  if(changed)publish();
  if(Math.hypot(p.x-spot.x,p.z-spot.z)>40)setSpot({x:p.x,z:p.z});
 });
 const publish=()=>{const all=[...kept.current.values()];setTiles(all);onTiles(new Map(all.map(t=>[t.key,t.plants])))};
 const shown=new Set(tiles.map(t=>t.key)),s=ground.world.tile.cells*ground.world.grid.cell;
 return<group>
  {far.map(t=><mesh key={t.key} geometry={t.geometry} material={material} position={[t.x,0,t.z]} visible={!shown.has(t.key)}/>)}
  {tiles.map(t=>{const d=Math.hypot(Math.max(t.origin.x-spot.x,0,spot.x-t.origin.x-s),Math.max(t.origin.z-spot.z,0,spot.z-t.origin.z-s));return<group key={t.key}>
   <mesh geometry={t.ground} material={material} position={[t.origin.x,0,t.origin.z]} receiveShadow={detail.shadows}/>
   {t.channel&&<mesh geometry={t.channel} material={strip} position={[t.origin.x,0,t.origin.z]}/>}
   {d<detail.plants&&<Plants plants={t.plants} origin={t.origin} parts={parts} material={leaf} shadow={detail.shadows}/>}
  </group>})}
  <Grass ground={ground} channels={channels} where={where} count={detail.grass} wind={wind}/>
 </group>;
}

/** Gusts over the meadow (look layer): a slow wave of wind rolls across the grass, bends the tufts further and lights their tips. Frozen with the wind when motion is reduced. */
const gusts=(s:{vertexShader:string;fragmentShader:string})=>{
 s.vertexShader='varying float vGust;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGust=0.;\n#ifdef USE_INSTANCING\nvec2 gw=instanceMatrix[3].xz;float gust=sin(dot(gw,vec2(.083,.057))-uTime*1.6+sin(gw.x*.021+uTime*.3)*1.4)*.5+.5;gust*=gust*gust;float tip=clamp(position.y/.34,0.,1.);transformed.x+=gust*.11*tip;transformed.z+=gust*.07*tip;vGust=gust*tip;\n#endif');
 s.fragmentShader='varying float vGust;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.+.32*vGust;');
};
const BLADE=(()=>{const g=new BufferGeometry(),p:number[]=[],c:number[]=[],low:RGB=[.8,.8,.75],high:RGB=[1.75,1.7,1.5];for(let i=0;i<9;i++){const a=i*2.4,o=.05+.016*i,x=Math.cos(a)*o,z=Math.sin(a)*o,w=.012,h=.17+.17*hash(i,3),lx=Math.cos(a)*.13,lz=Math.sin(a)*.13;p.push(x-w*Math.sin(a),0,z+w*Math.cos(a),x+w*Math.sin(a),0,z-w*Math.cos(a),x+lx,h,z+lz);c.push(...low,...low,...high)}g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new BufferAttribute(n,3));return g})();
/** Grass close to the player, always the same tufts in the same places. */
function Grass({ground,channels,where,count,wind}:{ground:Ground;channels:Channels;where:()=>{x:number;z:number};count:number;wind:Wind}){
 const material=useMemo(()=>{const m=plantMaterial(wind),sway=m.onBeforeCompile;m.side=DoubleSide;m.onBeforeCompile=(s,g)=>{sway.call(m,s,g);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');gusts(s)};return m},[wind]),mesh=useMemo(()=>{const m=new InstancedMesh(BLADE,material,count);m.count=0;m.frustumCulled=false;m.receiveShadow=true;return m},[material,count]);
 const at=useRef({x:1e9,z:1e9,n:0});useEffect(()=>()=>{mesh.dispose()},[mesh]);
 useFrame(()=>{
  const p=where();if((Math.hypot(p.x-at.current.x,p.z-at.current.z)<5&&at.current.n===ground.loaded)||!ground.ready(p.x,p.z))return;at.current={x:p.x,z:p.z,n:ground.loaded};
  const cell=.62,r=Math.sqrt(count*cell*cell/Math.PI),m=new Matrix4(),q=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color();let n=0;const a=Math.round(p.x/cell),b=Math.round(p.z/cell),k=Math.ceil(r/cell);
  for(let i=a-k;i<=a+k;i++)for(let j=b-k;j<=b+k;j++){if(n>=count)break;const x=(i+hash(i,j,1))*cell,z=(j+hash(i,j,2))*cell,d=Math.hypot(x-p.x,z-p.z);if(d>r||hash(i,j,3)>.35+patch(x,z,18,8)*.75||ground.pads.some(o=>padWeight(o,x,z)>.35)||channels.near(x,z)<1.6)continue;
   const size=(.7+hash(i,j,4)*.9)*Math.min(1,(r-d)/5+.15);e.set(0,hash(i,j,5)*6.28,0);q.setFromEuler(e);m.compose(v.set(x,ground.height(x,z)-.02,z),q,s.set(size,size,size));mesh.setMatrixAt(n,m);const t=.85+hash(i,j,6)*.3,g=tint(ground,channels,x,z,0,false),hue=hash(i,j,7)-.5;mesh.setColorAt(n,c.setRGB(g[0]*t*(1+hue*.16),g[1]*t,g[2]*t*(1-hue*.2)));n++}
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 });
 return<primitive object={mesh}/>;
}
