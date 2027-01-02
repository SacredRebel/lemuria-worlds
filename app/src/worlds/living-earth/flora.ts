// Trees, brush and flowers drawn from code. Trees come from tree.ts, limb by limb; brush is leaf cards over a dark core.
// Leaf shapes are painted into small textures at start-up. No asset files. Which plants there are, and what the seasons do
// to them, is data in nature/species.ts.
import {BufferAttribute,BufferGeometry,Color,CylinderGeometry,DataTexture,DodecahedronGeometry,DoubleSide,IcosahedronGeometry,LinearFilter,LinearMipmapLinearFilter,MeshDepthMaterial,MeshLambertMaterial,RGBADepthPacking,RGBAFormat,SRGBColorSpace,Vector3,type Texture} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Air} from './air';
import {bendBy,LAYERS,LIBRARY_GLSL,type Library} from './render/library';
import {thinned} from './render/groves';
import {off} from './render/parts';
import {hash} from './scatter';
import {FORMS,isTree,PLANTS,SPECIES_OF,TREE_KINDS,type PlantKind,type Species,type TreeKind} from './nature/species';
import {BARK,growTree,leafPixels,LEAVES,type Kind} from './tree';

type RGB=[number,number,number];
const lin=(hex:string):RGB=>new Color(hex).toArray() as RGB,mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

const SIZE=128;
type Dab={x:number;y:number;a:number;l:number;w:number;t:number};
function pixels(dabs:Dab[]){
 const d=new Uint8Array(SIZE*SIZE*4);for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=190;
 for(const q of dabs){const c=Math.cos(q.a),s=Math.sin(q.a),r=Math.ceil(q.l);
  for(let y=Math.max(0,Math.floor(q.y-r));y<=Math.min(SIZE-1,q.y+r);y++)for(let x=Math.max(0,Math.floor(q.x-r));x<=Math.min(SIZE-1,q.x+r);x++){
   const u=((x-q.x)*c+(y-q.y)*s)/q.l,v=(-(x-q.x)*s+(y-q.y)*c)/q.w;if(u*u+v*v>1)continue;const i=(y*SIZE+x)*4,t=Math.min(255,q.t*(1-.18*Math.abs(v))*255);d[i]=d[i+1]=d[i+2]=t;d[i+3]=255}}
 return d;
}
function paint(d:Uint8Array,w=SIZE,h=SIZE){
 const m=new DataTexture(d as BufferSource,w,h,RGBAFormat);m.colorSpace=SRGBColorSpace;m.generateMipmaps=true;m.minFilter=LinearMipmapLinearFilter;m.magFilter=LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m;
}
/** A spray of leaves, dense in the middle, for the cards of nearby plants. */
export function sprayTexture(fine=false){
 // Sagebrush, chamise and buckwheat: threads and needles in place of leaves.
 if(fine)return paint(pixels(Array.from({length:300},(_,i)=>{const s=i%17,b=s/17*6.283+hash(s,9,42)*.4,r=8+50*Math.pow(hash(i,2,42),.7);return{x:64+Math.cos(b)*r+(hash(i,3,42)-.5)*9,y:64+Math.sin(b)*r+(hash(i,4,42)-.5)*9,a:b+(hash(i,5,42)-.5)*1.5,l:5+hash(i,6,42)*4.5,w:1.25,t:.6+.4*hash(i,7,42)}})));
 const dabs=Array.from({length:230},(_,i)=>{const a=hash(i,1,40)*6.283,r=Math.pow(hash(i,2,40),.62)*52*(.8+.2*Math.sin(a*5));return{x:64+Math.cos(a)*r,y:64+Math.sin(a)*r,a:a+(hash(i,3,40)-.5)*1.8,l:6+hash(i,4,40)*4,w:2.7+hash(i,5,40)*1.4,t:.62+.38*hash(i,6,40)}});
 for(let i=0;i<14;i++)dabs.unshift({x:58+hash(i,7,40)*12,y:58+hash(i,8,40)*12,a:i,l:10,w:8,t:.62});return paint(pixels(dabs));
}
/** The leaves of one kind of tree, sharp enough to stand under. */
export function leafTexture(kind:Kind){const m=new DataTexture(leafPixels(kind),LEAVES,LEAVES,RGBAFormat);m.colorSpace=SRGBColorSpace;m.generateMipmaps=true;m.minFilter=LinearMipmapLinearFilter;m.magFilter=LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m}
/** Outlines of whole plants for those too far away to be worth their leaves: one cell a form, four to a row. Row 0 of a cell is the ground. */
export const CROWNS={cols:4,rows:2};
export function crownTexture(){
 const W=SIZE*CROWNS.cols,H=SIZE*CROWNS.rows,all=new Uint8Array(W*H*4);for(let i=0;i<all.length;i+=4)all[i]=all[i+1]=all[i+2]=150;
 const crowd=(lobes:number[][],n:number,seed:number,l=5.5,w=3.6):Dab[]=>{const low=Math.min(...lobes.map(o=>o[1]-o[3])),high=Math.max(...lobes.map(o=>o[1]+o[3]));return Array.from({length:n},(_,i)=>{const o=lobes[i%lobes.length],a=hash(i,1,seed)*6.283,r=Math.sqrt(hash(i,2,seed)),x=o[0]+Math.cos(a)*r*o[2],y=o[1]+Math.sin(a)*r*o[3];
  // Each lobe is lit from above and dark below, so a crown keeps its billows from afar.
  return{x,y,a:hash(i,3,seed)*6.3,l,w,t:Math.max(.42,Math.min(1,.6+.22*(y-low)/(high-low)+.22*Math.sin(a)*r+.2*(hash(i,4,seed)-.5)))}})};
 const stem=(x:number,y0:number,y1:number,w:number,lean=0):Dab[]=>Array.from({length:Math.ceil((y1-y0)/2.4)},(_,i)=>({x:x+lean*i,y:y0+i*2.4,a:1.57,l:4,w,t:.36}));
 const dabs:Record<typeof FORMS[number],Dab[]>={
  broad:[...stem(64,0,46,3.6),...stem(60,26,58,2.2,-1.5),...stem(68,26,58,2.2,1.5),...crowd([[64,88,30,27],[34,66,27,23],[95,68,26,22],[46,86,26,22],[84,88,25,21],[64,60,30,18],[20,58,15,13],[109,60,14,13]],1150,41)],
  tall:[...stem(63,0,60,3.4),...stem(63,30,96,1.8,.5),...crowd([[64,106,20,17],[46,84,20,17],[82,86,21,18],[55,64,19,14],[88,62,17,13],[36,62,15,12]],760,43)],
  vase:[...stem(60,0,56,2,-.9),...stem(64,0,60,2.2),...stem(68,0,56,2,.9),...crowd([[64,96,28,24],[36,74,24,24],[92,74,24,24],[64,60,30,20],[48,44,18,14],[82,44,18,14]],900,44)],
  mound:crowd([[64,62,40,50],[34,42,30,38],[94,40,30,36],[64,28,50,28]],1150,45,5,3.4),
  airy:Array.from({length:640},(_,i)=>{const a=(hash(i,1,46)-.5)*2.1,r=16+104*Math.pow(hash(i,2,46),.6);return{x:64+Math.sin(a)*r*.62,y:Math.cos(a)*r,a:1.57-a*.8+(hash(i,3,46)-.5)*.9,l:7,w:1.9,t:.45+.5*r/120*hash(i,4,46)+.1}}),
  tuft:Array.from({length:70},(_,k)=>k).flatMap(k=>{const a=(hash(k,1,47)-.5)*1.7,l=70+50*hash(k,2,47);return Array.from({length:12},(_,i)=>{const t=i/11,b=a*(1+.5*t);return{x:64+Math.sin(b)*l*t*.85,y:Math.cos(b)*l*t,a:1.57-b,l:7,w:2.3-t*1.2,t:.45+.5*t*(.7+.3*hash(k,3,47))}})}),
  stone:crowd([[64,38,46,38],[42,28,30,28],[90,30,28,28]],700,48,9,7),
 };
 FORMS.forEach((f,i)=>{const p=pixels(dabs[f]),x=i%CROWNS.cols*SIZE,y=Math.floor(i/CROWNS.cols)*SIZE;for(let r=0;r<SIZE;r++)all.set(p.subarray(r*SIZE*4,(r+1)*SIZE*4),((y+r)*W+x)*4)});
 return paint(all,W,H);
}

/** Every part carries position, normal, uv, colour and `leaf` (1 on leaf cards), so parts merge into one draw. */
function part(g:BufferGeometry,low:string,high:string,leaf=0){
 const q=g.index?g.toNonIndexed():g,p=q.getAttribute('position'),n=p.count,c=new Float32Array(n*3),a=lin(low),b=lin(high);q.computeBoundingBox();const y0=q.boundingBox!.min.y,y1=q.boundingBox!.max.y;
 for(let i=0;i<n;i++)c.set(mix(a,b,(p.getY(i)-y0)/(y1-y0||1)),i*3);
 q.setAttribute('color',new BufferAttribute(c,3));q.setAttribute('leaf',new BufferAttribute(new Float32Array(n).fill(leaf),1));q.setAttribute('uv',new BufferAttribute(new Float32Array(n*2).fill(.5),2));return q;
}
/** Leaf cards over a set of lobes (x, y, z, radius, flatness). Light treats the whole crown as one soft shape. */
function cards(lobes:number[][],count:number,size:number,low:string,high:string,seed:number,as=1,deep=false){
 const pos:number[]=[],nor:number[]=[],uv:number[]=[],col:number[]=[],leaf:number[]=[],a=lin(low),b=lin(high),n=new Vector3(),t=new Vector3(),s=new Vector3(),c=new Vector3();
 const y0=Math.min(...lobes.map(o=>o[1]-o[3]*o[4])),y1=Math.max(...lobes.map(o=>o[1]+o[3]*o[4])),cy=y0+(y1-y0)*.3;
 for(let i=0;i<count;i++){
  const o=lobes[i%lobes.length],z=Math.max(-.55,1-2*hash(i,1,seed)),p=hash(i,2,seed)*6.283,r=Math.sqrt(1-z*z);n.set(r*Math.cos(p),z,r*Math.sin(p));
  const far=deep?.34+.6*Math.sqrt(hash(i,9,seed)):.86;c.set(o[0]+n.x*o[3]*far,o[1]+n.y*o[3]*o[4]*far,o[2]+n.z*o[3]*far);
  t.set(hash(i,3,seed)-.5,hash(i,4,seed)-.5,hash(i,5,seed)-.5).cross(n).normalize();s.copy(n).cross(t).addScaledVector(n,(hash(i,6,seed)-.5)*.9).normalize();
  const w=size*(.8+.45*hash(i,7,seed)),k=mix(a,b,Math.min(1,Math.max(0,(c.y-y0)/(y1-y0)*.85+(hash(i,8,seed)-.5)*.45))*(deep?.25+.75*Math.min(1,far*1.1):1)),q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for(const[u,v]of q){const x=c.x+(t.x*u+s.x*v)*w,y=c.y+(t.y*u+s.y*v)*w,d=c.z+(t.z*u+s.z*v)*w;pos.push(x,y,d);const l=Math.hypot(x,y-cy,d)||1;nor.push(x/l,(y-cy)/l+.15,d/l);uv.push(u*.5+.5,v*.5+.5);col.push(...k);leaf.push(as)}
 }
 const g=new BufferGeometry();for(const[name,v,k]of[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3],['leaf',leaf,1]] as const)g.setAttribute(name,new BufferAttribute(new Float32Array(v),k));return g;
}
/** The shaded inside of a crown, so gaps between leaves look into leaves and not at sky. */
const core=(o:number[],low:string,high:string,k=.74)=>{const g=new IcosahedronGeometry(o[3]*k,1);g.scale(1,o[4],1);g.translate(o[0],o[1],o[2]);return part(g,low,high)};
export type FloraKind=PlantKind;
/** How many different individuals of each tree there are; every place always gets the same one. */
export const TREES=4;
/** A fan of blades from the ground, one unit tall. `stiff` keeps them straight, as a yucca's are. */
function blades(n:number,wide:number,thick:number,stiff:boolean,low:string,high:string,seed:number){
 const pos:number[]=[],col:number[]=[],a=lin(low),b=lin(high);
 for(let i=0;i<n;i++){const t=i*2.4+hash(i,1,seed),up=stiff?.25+.75*hash(i,2,seed):.62+.38*hash(i,2,seed),out=(stiff?Math.sqrt(Math.max(0,1-up*up*.8)):.25+.75*hash(i,3,seed))*wide*.5,c=Math.cos(t),s=Math.sin(t),o=.07*wide*hash(i,4,seed);
  const at=(k:number,side:number)=>{const f=stiff?k:k*k,w=thick*(1-k)*side;return[c*(o+out*f)-s*w,up*(stiff?k:Math.sin(Math.min(1.75,k*1.75))),s*(o+out*f)+c*w]};
  for(const[p,q]of[[0,.5],[.5,1]])for(const[k,side]of[[p,-1],[p,1],[q,1],[p,-1],[q,1],[q,-1]]){pos.push(...at(k,side));col.push(...mix(a,b,k*(.7+.3*hash(i,5,seed))))}}
 const g=new BufferGeometry(),m=pos.length/3;g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));
 const nor=new Float32Array(pos.length);for(let i=0;i<m;i++){const x=pos[i*3],z=pos[i*3+2],l=Math.hypot(x*.7,1,z*.7);nor.set([x*.7/l,1/l,z*.7/l],i*3)}g.setAttribute('normal',new BufferAttribute(nor,3));
 g.setAttribute('leaf',new BufferAttribute(new Float32Array(m).fill(1),1));/* a blade is its own shape: no spray is read */g.setAttribute('uv',new BufferAttribute(new Float32Array(m*2).fill(-1),2));return g;
}
const joined=(l:BufferGeometry[])=>{const g=mergeGeometries(l.map(q=>{for(const k of Object.keys(q.attributes))if(!['position','normal','uv','color','leaf'].includes(k))q.deleteAttribute(k);return q}))!;g.computeBoundingSphere();return g};
/** `real`: scanned sprays hold up close to, so there are more of them and each is smaller. */
const sizes=(rich:boolean,real=false)=>({n:(v:number)=>Math.round(v*(real?2.3:rich?1:.6)),big:real?.72:rich?1:1.28});
/** One shrub, herb or grass from its form, width and leaf, one unit tall: wild brush and garden crops alike. */
export function brushShape(look:Pick<Species,'form'|'wide'|'leaf'>&{show?:unknown},own:number,rich:boolean,blade?:'stiff'|'broad',real=false){
 const{n,big}=sizes(rich,real),{form,wide:w,leaf:[low,high],show}=look,j=(k:number)=>hash(own,k,60)-.5,r=w*.5;
  if(form==='tuft'){const stiff=blade==='stiff',g=[blades(n(stiff?64:blade==='broad'?34:46),w,(stiff?.03:blade==='broad'?.05:.02)*big,stiff,low,high,own)];
   if(show){const tops:number[][]=stiff?[[0,2.5,0,.2,2.4]]:Array.from({length:5},(_,i)=>[j(i)*w*.7,.98+j(i+9)*.2,j(i+20)*w*.7,.09,1.6]);if(stiff){const s=part(new IcosahedronGeometry(1,0),'#8c9a6a','#b9b98a');s.scale(.025,1.3,.025);s.translate(0,1.3,0);/* the stalk stands only while it flowers */s.setAttribute('leaf',new BufferAttribute(new Float32Array(s.getAttribute('position').count).fill(3),1));g.push(s)}g.push(cards(tops,n(stiff?46:14),(stiff?.13:.07)*big,'#ffffff','#ffffff',own+1,2))}
   return joined(g)}
  const airy=form==='airy',lobes=airy?[[0,.5,0,r*.8,.62/(w*.5)*.8],[r*.42,.42+j(1)*.1,r*.2,r*.55,.9],[-r*.38,.44+j(2)*.1,-r*.3,r*.55,.9],[j(3)*r,.7,r*.3,r*.42,.9]]:[[0,.56,0,r*.78,.42/(r*.78)],[r*.46,.4+j(1)*.12,r*.26,r*.56,.36/(r*.56)],[-r*.42,.42+j(2)*.12,-r*.32,r*.56,.38/(r*.56)],[j(3)*r*.5,.36,r*.46*(j(4)>0?1:-1),r*.5,.34/(r*.5)]];
  const deep='#'+new Color(low).lerp(new Color(high),.12).getHexString(),inner='#'+new Color(low).lerp(new Color(high),.3).getHexString(),lit='#'+new Color(low).lerp(new Color(high),.85).getHexString(),k=Math.sqrt(w);
  return joined([...lobes.slice(0,airy?1:4).map(o=>core(o,inner,lit,(airy?.4:.66)*(real?.45:1))),cards(lobes,n(airy?84:104),(airy?.17:.135)*k*big,deep,high,own,1,real)])}
/** A small round orchard tree, one unit tall, on a clear trunk. */
export function orchardShape(look:Pick<Species,'wide'|'leaf'>,own:number,rich:boolean,real=false){
 const{n,big}=sizes(rich,real),{wide:w,leaf:[low,high]}=look,j=(k:number)=>hash(own,k,61)-.5,r=w*.5,lobes=[[0,.66,0,r*.72,.3/(r*.72)],[r*.42,.58+j(1)*.08,r*.24,r*.54,.25/(r*.54)],[-r*.4,.6+j(2)*.08,-r*.3,r*.54,.26/(r*.54)],[j(3)*r*.4,.58,(j(4)>0?1:-1)*r*.45,r*.5,.24/(r*.5)]];
 const trunk=new CylinderGeometry(.028,.05,.5,7);trunk.translate(0,.25,0);const mid='#'+new Color(low).lerp(new Color(high),.3).getHexString();
 return joined([part(trunk,'#54432f','#7a6549'),...lobes.map(o=>core(o,low,mid,real?.3:.66)),cards(lobes,n(150),.1*Math.sqrt(w)*big,low,high,own,1,real)]);
}
const treesOf=(kind:Kind,many:number,rich:boolean,real=false)=>Array.from({length:many},(_,i)=>{const t=growTree(kind,i+1,rich,real),g=new BufferGeometry();for(const[name,v,k]of[['position',t.position,3],['normal',t.normal,3],['uv',t.uv,2],['color',t.color,3],['leaf',t.leaf,1]] as const)g.setAttribute(name,new BufferAttribute(new Float32Array(v),k));g.computeBoundingSphere();return g});
/** Shapes for every kind of plant, one unit tall. Trees are grown; brush is built from its form, width and leaf in species.ts. */
export function flora(rich:boolean,real=false):Record<FloraKind,BufferGeometry[]>{
 const m=joined;
 const grown=(kind:Kind)=>treesOf(kind,rich?(kind==='oak'||kind==='sycamore'?TREES:3):2,rich,real);
 const brush=(kind:PlantKind,at:number)=>brushShape(SPECIES_OF[kind],PLANTS.indexOf(kind)*7+at*3+50,rich,kind==='yucca'?'stiff':kind==='mugwort'?'broad':undefined,real);
 const stone=new DodecahedronGeometry(.8,1);{const p=stone.getAttribute('position');for(let i=0;i<p.count;i++){const k=.84+.3*hash(Math.round(p.getX(i)*30),Math.round(p.getY(i)*30)*7+Math.round(p.getZ(i)*30),9);p.setXYZ(i,p.getX(i)*k*1.2,p.getY(i)*k*.72,p.getZ(i)*k)}stone.computeVertexNormals()}
 const out={rock:[m([part(stone,'#716b5e','#b3ab98')])]} as Record<FloraKind,BufferGeometry[]>;for(const k of TREE_KINDS)out[k]=grown(k);
 for(const k of PLANTS)if(k!=='rock'&&!isTree(k))out[k]=[brush(k,0),brush(k,1)];return out;
}
/** The same plants for further off. `levels` has the nearest first, each a list of individuals in the same order; trees keep their own
 * limbs, so nothing changes shape on the way. `shade` and `blob` stand in for a tree in the shadow pictures: middle distance, and the whole valley. */
export type Steps={levels:Record<FloraKind,BufferGeometry[][]>;shade:Record<TreeKind,BufferGeometry[]>;blob:BufferGeometry};
export function floraSteps(rich:boolean,real=false):Steps{
 const near=flora(rich,real),levels={} as Steps['levels'],shade={} as Steps['shade'];for(const k of PLANTS)levels[k]=[near[k]];
 for(const k of TREE_KINDS){const plain=rich?treesOf(k,near[k].length,false,real):near[k],far=plain.map(g=>thinned(g,3,1.62,.022));levels[k]=rich?[near[k],plain,far]:[near[k],far];shade[k]=far.map(g=>thinned(g,1,1,.03))}
 const blob=new IcosahedronGeometry(.55,0);blob.scale(1,.72,1);blob.translate(0,.68,0);return{levels,shade,blob};
}

const SWAY=off('gusts')?`#ifdef USE_INSTANCING
 vec2 seat=instanceMatrix[3].xz;float gust=.55+.45*sin(uTime*.31+seat.x*.021+seat.y*.017);
 float bend=max(0.,position.y-.2)*uWind*gust;transformed.x+=bend*(.045*sin(uTime*1.25+seat.x*.23)+.03);transformed.z+=bend*.03*sin(uTime*1.05+seat.y*.19);
 transformed+=min(leaf,1.)*uWind*.014*vec3(sin(uTime*4.1+position.y*31.+seat.x),sin(uTime*3.7+position.x*37.),sin(uTime*4.6+position.z*33.));
#endif`:`#ifdef USE_INSTANCING
 // The same gusts as in the grass (nature/Meadow.tsx), so one sees them cross the meadow and then reach the trees. They are felt a moment
 // later here, as wood is slow to start. Every plant is turned and sized its own way, so the lean is turned back into its own frame first.
 vec2 seat=instanceMatrix[3].xz,way=vec2(.8643,.5029);mat3 own=mat3(instanceMatrix);float size=max(length(own[1]),.001),run=dot(seat,way),across=dot(seat,vec2(-way.y,way.x)),
  gust=.5+.5*sin(run*.21-(uTime-.45)*.95+1.7*sin(across*.09+uTime*.13)),lulls=.6+.4*sin(run*.013-uTime*.11);gust*=gust*lulls;
 // A trunk bends more the higher one looks; it swings about the lean at its own pace, a tall one slower.
 float up=max(0.,position.y-.12),bend=up*up/(up+.35)*uWind,pace=1.9/sqrt(1.+size*.35),swing=sin(uTime*pace+seat.x*.37+seat.y*.29);
 vec3 lean=vec3(way.x*(.016+.075*gust)+(-way.y)*.018*swing*(.3+gust),0.,way.y*(.016+.075*gust)+way.x*.018*swing*(.3+gust));lean.xz+=way*.014*sin(uTime*pace*1.31+seat.y*.41);
 transformed+=(lean*own)/(size*size)*bend*size;transformed.y-=bend*bend*dot(lean,lean)*.5;
 // Boughs shiver on the side the wind comes from.
 transformed+=min(leaf,1.)*uWind*(.35+.9*gust)*.016*vec3(sin(uTime*4.1+position.y*31.+seat.x),sin(uTime*3.7+position.x*37.),sin(uTime*4.6+position.z*33.));
#endif`;
/** Where shadows are drawn, a crown would shade itself black: leaves pass daylight on to each other, and the sky reaches
 * in from above. Only with shadows on; without them nothing is dark to begin with. */
const scatter=(k:string)=>`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 // Under the physical sky shade is already lit; only what leaves pass on to each other is missing.
 totalEmissiveRadiance+=diffuseColor.rgb*uLit*vec3(.5,.56,.3)*min(vLeaf,1.)*.42*clamp(uSun.y*3.+.25,0.,1.)*(1.-uCloud*.45)*(1.-uRain*.7);
#elif defined( USE_SHADOWMAP )
 {float up=.62+.38*(inverseTransformDirection(normal,viewMatrix).y);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.34,.36,.4),uLit*vec3(.62,.68,.42)+vec3(.05,.08,.1),min(vLeaf,1.))*${k}*up*uDay*(1.-uCloud*.3)*(1.-uRain*.55);}
#endif
`;
/** The inside of a shrub is broken into leaf-sized light and shade, so a gap between sprays shows more leaves. */
const LEAFY=`if(vLeaf<.5){vec3 q=vAt*vec3(25.,33.,25.)+vec3(vSeat*.7,0.);q+=.75*sin(q.yzx*1.3)+.4*sin(q.zxy*2.9);vec3 i=floor(q),f=fract(q);float near=1.,tone=.5;
 for(int k=0;k<8;k++){vec3 o=vec3(float(k&1),float((k>>1)&1),float(k>>2)),h=fract(sin(vec3(dot(i+o,vec3(12.99,78.23,37.72)),dot(i+o,vec3(39.35,11.14,83.15)),dot(i+o,vec3(73.16,52.24,9.15))))*43758.5453);vec3 e=(o+h*.7-.35-f)*vec3(1.,1.6,1.);float d=dot(e,e);if(d<near){near=d;tone=h.x;}}
 diffuseColor.rgb*=(.75+2.*tone)*(1.35-1.25*min(near,.9))*uTint;}`;
/** Sun through leaves, only where the sun gets to them: `directLight` already carries the shadow. A leaf turned away still
 * glows a little, and one between the eye and the sun glows most. */
const THROUGH=`#if NUM_DIR_LIGHTS > 0
if(vLeaf>.1){float to=max(dot(-normalize(vViewPosition),directLight.direction),0.),back=max(-dot(normal,directLight.direction),0.);reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb*vec3(1.12,1.2,.55))*(.16+.42*back+.9*to*to*to*to);}
#endif`;
/** With scanned leaves the inside is only the shade behind them, and living colour is duller than paint. */
const REAL_BRUSH=`if(vLeaf<.5){vec3 q=vAt*3.7+vSeat.x*.31,a=abs(normalize(vAt-vec3(0.,.35,0.)));vec2 u=a.y>max(a.x,a.z)?q.xz:a.x>a.z?q.zy:q.xy;vec4 t=texture2D(map,u);diffuseColor.rgb=vColor.rgb*mix(vec3(.2),t.rgb*1.15,step(.45,t.a))*uTint*.8;/* the clear trunk of an orchard tree */if(vAt.y<.52&&dot(vAt.xz,vAt.xz)<.0036)diffuseColor.rgb=vColor.rgb*(.6+.5*fract(sin(floor(vAt.y*60.)*7.1+floor(atan(vAt.z,vAt.x)*5.)*3.7)*437.5));}else if(vLeaf<1.5)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.6,.15)))*vec3(1.06,1.,.76),diffuseColor.rgb,.52)*.98;`;
/** Small round flowers or berries over the leaf cards, more of them toward the top. */
const dots=(real:boolean)=>`if(vLeaf>.1&&uMuch>.01&&vMapUv.x>-.5){vec2 g=vMapUv*${real?'19.':'9.'}+vAt.xz*3.,c=floor(g);vec3 h=fract(sin(vec3(dot(c,vec2(12.99,78.23)),dot(c,vec2(39.35,11.14)),dot(c,vec2(73.16,52.24))))*43758.5453);
 float r=.2+.2*h.z,d=length(fract(g)-.5-(h.xy-.5)*.4),on=step(h.z*.6+h.x*.4,uMuch*clamp(.1+vAt.y*.5,0.,.5)${real?'*smoothstep(.35,1.25,.8+.6*sin(vAt.x*13.+vSeat.x)+.6*sin(vAt.z*15.+vAt.y*11.+vSeat.y))*1.35':''});diffuseColor.rgb=mix(diffuseColor.rgb,uShow*${real?'(.8-.45*d/r)':'(1.05-.5*d/r)'},on*(1.-smoothstep(r-.06,r+.02,d)));}`;
/** One material per plant kind. The season's work comes from air.looks: leaves turn and fall, flowers and berries come and go. */
/** `bark` is the material library when `map` is a scanned spray; painted leaves go without it. */
export function plantMaterial(air:Air,map:Texture,kind:FloraKind,bark:Library|null=null){
 if(kind==='rock')return new MeshLambertMaterial({vertexColors:true});
 const m=new MeshLambertMaterial({vertexColors:true,map,alphaTest:.42,side:DoubleSide}),tree=isTree(kind),size=tree?LEAVES:SIZE,look=air.looks.of[kind],show=Boolean(SPECIES_OF[kind].show)&&SPECIES_OF[kind].form!=='tuft',pale=kind==='sycamore';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:air.time,uWind:air.wind,uLeaf:look.full,uTint:look.tint,uShow:look.show,uMuch:look.much,uWet:air.wet,uSun:{value:air.sun},uLit:{value:air.sky.lit},uDay:air.day,uCloud:air.cloud,uRain:air.rain,...(bark?{uColour:{value:bark.colour},uRelief:{value:bark.relief}}:{})});
  s.vertexShader='attribute float leaf;uniform float uTime,uWind;varying float vLeaf;varying vec2 vSeat;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=leaf;vAt=position;vSeat=vec2(0.);\n#ifdef USE_INSTANCING\nvSeat=instanceMatrix[3].xz;\n#endif\n'+SWAY);
  s.fragmentShader='uniform float uLeaf,uMuch,uWet,uDay,uCloud,uRain;uniform vec3 uTint,uShow,uSun,uLit;varying float vLeaf;varying vec2 vSeat;varying vec3 vAt;\n'+(tree?BARK:'')+(bark?LIBRARY_GLSL+'Surf wood;\n':'')+s.fragmentShader
   // Small mips lose leaf area, so alpha is lifted with distance; trunks and cores stay solid.
   .replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 px=vMapUv*${size}.;float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a=mix(1.,diffuseColor.a*(1.+lod*${bark?'.2':'.32'}),step(.5,vLeaf));if(vMapUv.x<-.5)diffuseColor=vec4(vec3(.38),1.);}
if(vLeaf>.5){float drop=fract(sin(dot(floor(vMapUv*7.)+floor(vSeat),vec2(12.9898,78.233)))*43758.5453);if(vLeaf>2.5?uMuch<.1:drop>(vLeaf>1.5?uMuch:uLeaf))discard;}
`)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(bark&&tree?`{vec2 q=vMapUv,qx=dFdx(q),qy=dFdy(q);if(vLeaf<.5)wood=surf(q,${LAYERS.indexOf(pale?'bark-pale':'bark-oak')}.,qx,qy);}\n`:'')+'if(vLeaf>1.5&&vLeaf<2.5)diffuseColor.rgb*=uShow*1.1;else diffuseColor.rgb*=mix(vec3(1.),uTint,min(vLeaf,1.));'+(show?dots(Boolean(bark)):'')+'\ndiffuseColor.rgb*=1.-.14*uWet;'+(tree?'':bark?REAL_BRUSH:LEAFY)+(tree?`
 // Wood gets its bark; the heart of a crown stays in its own shade.
 float open=vLeaf>.5?clamp(length(vAt.xz)*.8+vAt.y*.35+.12,.42,1.):clamp(1.25-vAt.y*1.1,.45,1.);
 if(vLeaf<.5)diffuseColor.rgb=${bark?`vColor.rgb*wood.tint*wood.open*${pale?'.82':'1.15'}`:`bark(vColor.rgb,vAt,${pale?'1.':'0.'})`}*(1.-.25*uWet);else{
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.6,.15)))*vec3(1.05,1.,.75),diffuseColor.rgb,${bark?'.55':'.74'})*${bark?'1.1':'1.3'};
 #else
 diffuseColor.rgb*=1.75;
 #endif
 }diffuseColor.rgb*=open;`:''))
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);'+(bark&&tree?'\nif(vLeaf<.5)'+bendBy('wood','vMapUv'):''))
   // Sunlight comes through leaves when they stand between the eye and the sun.
   ;
  s.fragmentShader=bark?s.fragmentShader.replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n'+THROUGH).replace('#include <aomap_fragment>','#include <aomap_fragment>\n// Leaves hand sky light on to one another.\nif(vLeaf>.1)reflectedLight.indirectDiffuse*=1.5;'):s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+scatter(tree?'2.3':'1.')+(tree?'{vec3 s=normalize((viewMatrix*vec4(uSun,0.)).xyz);float through=max(dot(-normalize(vViewPosition),s),0.);totalEmissiveRadiance+=vLeaf*diffuseColor.rgb*vec3(1.2,1.3,.5)*uLit*through*through*.55*uDay*smoothstep(-.02,.08,uSun.y)*(1.-uCloud*.4)*(1.-uRain);}':''));};
 m.customProgramCacheKey=()=>'earth-plant-'+kind+(bark?'-real':'');return m;
}

const FORM_OF=PLANTS.map(k=>FORMS.indexOf(SPECIES_OF[k].form));
/** The shadow of a far crown: the same card, turned to face the sun. */
export function crownShade(air:Air,map:Texture){
 const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking,map,alphaTest:.4,side:DoubleSide});
 m.onBeforeCompile=s=>{s.uniforms.uSun={value:air.sun};s.uniforms.uForm={value:FORM_OF};s.vertexShader='attribute vec3 seat;attribute vec4 tree;uniform float uForm['+PLANTS.length+'];uniform vec3 uSun;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vec2 cell=vec2(fract(seat.x*.37+seat.z*.73)>.5?1.-uv.x:uv.x,uv.y);float form=uForm[int(tree.w+.5)];vMapUv=(clamp(cell,.008,.992)+vec2(mod(form,${CROWNS.cols}.),floor(form/${CROWNS.cols}.)))/vec2(${CROWNS.cols}.,${CROWNS.rows}.);`).replace('#include <begin_vertex>','vec3 sun3=normalize(uSun+vec3(1e-4,0.,0.)),side3=normalize(vec3(sun3.z,0.,-sun3.x)),up3=cross(sun3,side3);vec3 transformed=seat+vec3(0.,tree.y*.5,0.)+side3*position.x*tree.x*.92+up3*(position.y-.5)*tree.y;')};
 m.customProgramCacheKey=()=>'earth-crown-shade';return m;
}
/** Camera-facing outlines: two triangles a plant. `tree` holds width, height, tone and the kind's place in PLANTS. */
export function crownMaterial(air:Air,map:Texture,real=false){
 const m=new MeshLambertMaterial({map,alphaTest:.4,side:DoubleSide}),N=PLANTS.length;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uFar:air.looks.far,uFarShow:air.looks.farShow,uForm:{value:FORM_OF},uWet:air.wet});
  s.vertexShader=`attribute vec3 seat;attribute vec4 tree;uniform vec4 uFar[${N}],uFarShow[${N}];uniform float uForm[${N}];varying vec4 vKind,vShow;varying vec3 vSpot;\n`+s.vertexShader
   .replace('#include <uv_vertex>',`#include <uv_vertex>
 int sort=int(tree.w+.5);float form=uForm[sort];vKind=vec4(uFar[sort].rgb*tree.z,uFar[sort].a);vShow=uFarShow[sort];vSpot=vec3(uv,fract(seat.x*.37+seat.z*.73));
 // Every second plant is mirrored, so a wood does not repeat itself.
 vec2 cell=vec2(vSpot.z>.5?1.-uv.x:uv.x,uv.y);vMapUv=(clamp(cell,.008,.992)+vec2(mod(form,${CROWNS.cols}.),floor(form/${CROWNS.cols}.)))/vec2(${CROWNS.cols}.,${CROWNS.rows}.);`)
   .replace('#include <beginnormal_vertex>','vec3 out3=normalize(vec3(cameraPosition.x-seat.x,0.,cameraPosition.z-seat.z)+1e-4);vec3 side3=vec3(out3.z,0.,-out3.x);vec3 objectNormal=normalize(out3*.45+side3*position.x*1.1+vec3(0.,.35+position.y*.8,0.));')
   .replace('#include <begin_vertex>','vec3 transformed=seat+side3*position.x*tree.x+vec3(0.,position.y*tree.y,0.);');
  s.fragmentShader='uniform float uWet;varying vec4 vKind,vShow;varying vec3 vSpot;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 px=vMapUv*vec2(${CROWNS.cols*SIZE}.,${CROWNS.rows*SIZE}.);float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));float a=diffuseColor.a*(1.+lod*.22);
 float grain=fract(sin(dot(floor(vSpot.xy*30.),vec2(12.9898,78.233))+vSpot.z*40.)*43758.5453);
 // Bare trees keep their stems and a haze of twigs.
 if(vSpot.y>.3)a*=grain>vKind.a?.0:1.;diffuseColor.rgb*=2.3*mix(vKind.rgb,vShow.rgb*.55,step(grain,vShow.a*.16)*step(.25,vSpot.y))*(1.-.14*uWet);
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 diffuseColor.rgb*=${real?'.62':'.46'};${real?'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.6,.15)))*vec3(1.06,1.,.76),diffuseColor.rgb,.74);':''}
 #endif
 diffuseColor.a=a;}`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 m.customProgramCacheKey=()=>'earth-crown'+(real?'-real':'');return m;
}
