// The shape of the Celestial Kingdom as a player's feet know it: pure data and arithmetic, no three.js, no browser.
// nav.json is written by assets/source/celestial/build.py together with the models, so what is seen is what is walked.
import raw from './nav.json';
export type V3={x:number;y:number;z:number};
export type Mark=V3&{yaw:number};
type Floor=readonly (number|string)[];
type RawIsle={id:string;at:number[];r:number;rim:number[];n:number;h:number[];floors:Floor[];segs:number[][];posts:number[][];marks:Record<string,number[][]>;plants:(string|number)[][];paths:{w:number;p:number[]}[]};
type RawSpan={id:string;from:number;part:number|null;floors:Floor[];segs:number[][];marks:Record<string,number[][]>};
export const NAV=raw as unknown as {v:number;cell:number;islands:RawIsle[];bridges:RawSpan[];figures:{id:string;name:string;edges:number[][];pts:number[][]}[]};
export const TAU=Math.PI*2;
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const turnTo=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/** Repeatable chance, so every player sees the same scattering. */
export const dice=(seed:number)=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const COUNCIL=12;
export type Isle={i:number;id:string;name:string;what:string;x:number;y:number;z:number;yaw:number;r:number;depth:number};
const NAMES:[string,string][]=[['Lanternrest','the floating village'],['Verdance','the cosmic gardens'],['Farsight','the observatory'],['Aurelion','the golden temple'],['The Scriptorium','the celestial library'],['Lunessa','the moon temple'],['Solarch','the solar sanctuary'],['Tessera','the palace of geometry'],['The Long Falls','the celestial waterfalls'],['Asterism','the constellation sanctuary'],['Worldgate','the planetary gateway'],['Resonance','the harmonic isle'],['The Grand Council','the celestial sanctuary']];
export const ISLES:readonly Isle[]=NAV.islands.map((q,i)=>({i,id:q.id,name:NAMES[i][0],what:NAMES[i][1],x:q.at[0],y:q.at[1],z:q.at[2],yaw:q.at[3],r:q.r,depth:q.r*(i<12?.95:1.15)}));
/** Named places on an island, in the world, with the island where it belongs. */
export const marks=(i:number,name:string):Mark[]=>{const m=NAV.islands[i].marks[name];if(!m)throw Error(`No ${name} on ${ISLES[i].id}`);const I=ISLES[i];return m.map(p=>({x:I.x+p[0],y:I.y+p[1],z:I.z+p[2],yaw:p[3]}))};
export const has=(i:number,name:string)=>Boolean(NAV.islands[i].marks[name]);
/** A point given in an island's own frame: +z away from the Council, +x towards the next island. */
export const local=(i:number,x:number,y:number,z:number):V3=>{const I=ISLES[i],c=Math.cos(I.yaw),d=Math.sin(I.yaw);return{x:I.x+x*c+z*d,y:I.y+y,z:I.z-x*d+z*c}};
export const figure=(id:string)=>NAV.figures.find(f=>f.id===id)!;
/** Clouds begin here. Anyone lower than FALL has fallen. */
export const CLOUDS=-62,FALL=-52;

// ---- Which land is there. Locked islands wait under the clouds; the last bridge grows span by span.
export type Land={/** How far below its place each island hangs, 0 when it has risen. */sunk:number[];/** Bridge n joins island n to n+1. */open:boolean[];/** Built lengths of the last bridge. */spans:number};
export const newLand=():Land=>({sunk:ISLES.map((_,i)=>i===0||i===COUNCIL?0:200),open:Array(12).fill(false),spans:0});
export const bridgeUp=(l:Land,b:{from:number;part:number|null})=>b.part===null?l.open[b.from-1]:b.part<l.spans;

const CELL=4,key=(x:number,z:number)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL);
type Walls={segs:number[][];posts:number[][];cells:Map<number,number[]>;box:[number,number,number,number]};
function index(segs:number[][],posts:number[][]):Walls{
 const cells=new Map<number,number[]>(),box:[number,number,number,number]=[1e9,1e9,-1e9,-1e9];
 const put=(x0:number,z0:number,x1:number,z1:number,n:number)=>{box[0]=Math.min(box[0],x0);box[1]=Math.min(box[1],z0);box[2]=Math.max(box[2],x1);box[3]=Math.max(box[3],z1);for(let a=Math.floor(x0/CELL);a<=Math.floor(x1/CELL);a++)for(let b=Math.floor(z0/CELL);b<=Math.floor(z1/CELL);b++){const k=a*4096+b,q=cells.get(k);if(q)q.push(n);else cells.set(k,[n])}};
 segs.forEach(([a,b,c,d,t],i)=>put(Math.min(a,c)-t-.6,Math.min(b,d)-t-.6,Math.max(a,c)+t+.6,Math.max(b,d)+t+.6,i));posts.forEach(([x,z,r],i)=>put(x-r-.6,z-r-.6,x+r+.6,z+r+.6,-1-i));return{segs,posts,cells,box};
}
const WALLS=NAV.islands.map(q=>index(q.segs,q.posts)),SPANS=NAV.bridges.map(b=>({b,walls:index(b.segs,[]),box:b.floors.reduce<number[]>((m,f)=>{const x=f[1] as number,z=f[3] as number;return[Math.min(m[0],x-4),Math.min(m[1],z-4),Math.max(m[2],x+4),Math.max(m[3],z+4)]},[1e9,1e9,-1e9,-1e9])}));
const rim=(q:RawIsle,a:number)=>{const n=q.rim.length,t=((a/TAU%1)+1)%1*n,i=Math.floor(t);return mix(q.rim[i%n],q.rim[(i+1)%n],t-i)};
/** The open ground of an island, by its own frame, or null beyond the edge. */
function turf(i:number,dx:number,dz:number):number|null{
 const q=NAV.islands[i],I=ISLES[i],c=Math.cos(I.yaw),d=Math.sin(I.yaw),x=dx*c-dz*d,z=dx*d+dz*c,r=Math.hypot(x,z);if(r>q.r*1.09||r>rim(q,Math.atan2(x,z)))return null;
 const w=q.n*2+1,u=x/NAV.cell+q.n,v=z/NAV.cell+q.n,a=clamp(Math.floor(u),0,w-2),b=clamp(Math.floor(v),0,w-2),s=u-a,t=v-b,h=q.h;return mix(mix(h[b*w+a],h[b*w+a+1],s),mix(h[(b+1)*w+a],h[(b+1)*w+a+1],s),t)/100;
}
function onFloor(f:Floor,x:number,z:number):number|null{
 const n=f as unknown as number[],dx=x-n[1],dz=z-n[3];
 if(f[0]==='d'){const d=Math.hypot(dx,dz),r=n[4];if(d>r||d<n[5])return null;return n[2]+(n[6]?n[6]*Math.sqrt(Math.max(0,1-(d/r)**2)):0)}
 if(f[0]==='b'){const c=Math.cos(n[6]),d=Math.sin(n[6]),lx=dx*c-dz*d,lz=dx*d+dz*c;if(Math.abs(lx)>n[4]||Math.abs(lz)>n[5])return null;return n[2]+n[7]*(lz/n[5]*.5+.5)}
 const d=Math.hypot(dx,dz);if(d<n[4]||d>n[5])return null;const way=Math.sign(n[7]),t=((((Math.atan2(dx,dz)-n[6])*way)%TAU+TAU)%TAU)/Math.abs(n[7]);return t>1?null:n[2]+n[8]*t;
}
export type Underfoot='turf'|'stone'|'crystal';
export type Ground={y:number;isle:number;kind:Underfoot};
/** Every surface over a point, on land that is there. */
function surfaces(l:Land,x:number,z:number,each:(y:number,isle:number,kind:Underfoot)=>void){
 for(const I of ISLES){if(l.sunk[I.i]>.01)continue;const dx=x-I.x,dz=z-I.z;if(Math.abs(dx)>I.r+18||Math.abs(dz)>I.r+18)continue;const t=turf(I.i,dx,dz);if(t!==null)each(I.y+t,I.i,'turf');for(const f of NAV.islands[I.i].floors){const y=onFloor(f,dx,dz);if(y!==null)each(I.y+y,I.i,'stone')}}
 for(const{b,box}of SPANS){if(x<box[0]||x>box[2]||z<box[1]||z>box[3]||!bridgeUp(l,b))continue;for(const f of b.floors){const y=onFloor(f,x,z);if(y!==null)each(y,b.from-1,'crystal')}}
}
/** Paved ways lie on the turf; feet and grass both know them. */
function paved(i:number,x:number,z:number){const I=ISLES[i],dx=x-I.x,dz=z-I.z,c=Math.cos(I.yaw),d=Math.sin(I.yaw),a=dx*c-dz*d,b=dx*d+dz*c;for(const{w,p}of NAV.islands[i].paths)for(let k=0;k<p.length-2;k+=2){const ex=p[k+2]-p[k],ez=p[k+3]-p[k+1],t=clamp(((a-p[k])*ex+(b-p[k+1])*ez)/(ex*ex+ez*ez||1),0,1);if(Math.hypot(a-p[k]-ex*t,b-p[k+1]-ez*t)<w/2+.3)return true}return false}
/** The highest surface no more than `step` above the feet. */
export function ground(l:Land,x:number,y:number,z:number,step=.62):Ground|null{let g:Ground|null=null;surfaces(l,x,z,(h,isle,kind)=>{if(h<=y+step&&(!g||h>g.y))g={y:h,isle,kind}});const q=g as Ground|null;if(q?.kind==='turf'&&paved(q.isle,x,z))q.kind='stone';return q}
/** The lowest surface overhead, so nobody flies up through a floor. */
export function ceiling(l:Land,x:number,y:number,z:number):number{let c=Infinity;surfaces(l,x,z,h=>{if(h>y&&h<c)c=h});return c}
/** Pushes a body of radius r out of walls, columns and the rock below the turf. */
export function push(l:Land,p:V3,r=.34,tall=1.7):boolean{
 let hit=false;const test=(w:Walls,ox:number,oy:number,oz:number)=>{
  const x=p.x-ox,z=p.z-oz;if(x<w.box[0]||x>w.box[2]||z<w.box[1]||z>w.box[3])return;const list=w.cells.get(key(x,z));if(!list)return;
  for(const n of list){let cx,cz,t,y0,y1;const lx=p.x-ox,lz=p.z-oz;
   if(n<0){const q=w.posts[-1-n];cx=q[0];cz=q[1];t=q[2];y0=q[3];y1=q[4]}else{const q=w.segs[n],ex=q[2]-q[0],ez=q[3]-q[1],k=clamp(((lx-q[0])*ex+(lz-q[1])*ez)/(ex*ex+ez*ez||1),0,1);cx=q[0]+ex*k;cz=q[1]+ez*k;t=q[4];y0=q[5];y1=q[6]}
   if(p.y-oy>y1-.35||p.y-oy+tall<y0)continue;const dx=lx-cx,dz=lz-cz,d=Math.hypot(dx,dz),m=t+r;if(d>=m)continue;hit=true;const s=d>1e-5?(m-d)/d:0;if(s){p.x+=dx*s;p.z+=dz*s}else p.x+=m}};
 for(let pass=0;pass<2;pass++){for(const I of ISLES){if(l.sunk[I.i]>.01||Math.abs(p.x-I.x)>I.r+18||Math.abs(p.z-I.z)>I.r+18)continue;test(WALLS[I.i],I.x,I.y,I.z)}for(const s of SPANS)if(bridgeUp(l,s.b))test(s.walls,0,0,0)}
 for(const I of ISLES){if(l.sunk[I.i]>.01)continue;const dx=p.x-I.x,dz=p.z-I.z,d=Math.hypot(dx,dz),dy=I.y-1.2-p.y;if(dy<=0||dy>I.depth||d>I.r*1.05)continue;const k=I.r*.94*(1-(dy/I.depth)**2.6)+r;if(d<k){hit=true;const s=k/Math.max(d,.01);p.x=I.x+dx*s;p.z=I.z+dz*s}}
 return hit;
}
/** Is this point inside something? Used to keep the camera out of walls. */
export function solid(l:Land,x:number,y:number,z:number):boolean{const g=ground(l,x,y,z,.9);if(g&&g.y>y-.12)return true;const p={x,y:y-.6,z};return push(l,p,.16,1.2)}
/** Rising air. Glide into one and it carries you up. */
export type Draft=V3&{r:number;top:number;isle:number};
const draft=(isle:number,x:number,z:number,r:number,h:number,y=0):Draft=>({...local(isle,x,y,z),r,top:ISLES[isle].y+h,isle});
export const DRAFTS:readonly Draft[]=[draft(1,21,-19,3.4,26),draft(3,-31,-16,3.2,34),draft(5,30,-12,3.2,28),draft(6,30,-15,3.2,30),draft(8,-14,-10,3.4,27),draft(9,30,-12,3.2,28),draft(11,-30,-14,3.2,28),draft(12,0,-52,4,46)];
export const nearest=(x:number,z:number)=>ISLES.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)-b.r<Math.hypot(a.x-x,a.z-z)-a.r?b:a);
export const SPAWN=marks(0,'spawn')[0];

// ---- What is kept in this browser.
export type Settings={sound:number;look:number;invert:boolean;flight:boolean;calm:boolean;quality:'auto'|'light'|'full'};
export type Save={v:1;gate:number;mask:number;done:boolean;settings:Settings};
export const SAVE='lemuria.celestial.v1';
export const freshSave=():Save=>({v:1,gate:0,mask:0,done:false,settings:{sound:.7,look:1,invert:false,flight:false,calm:false,quality:'auto'}});
export function readSave(text:string|null|undefined):Save{
 const s=freshSave();try{const q=JSON.parse(text??'null');if(!q||q.v!==1)return s;if(Number.isInteger(q.gate)&&q.gate>=0&&q.gate<=12)s.gate=q.gate;if(Number.isSafeInteger(q.mask)&&q.mask>=0&&q.mask<2**31)s.mask=q.mask;s.done=q.done===true;
  const t=q.settings??{};if(Number.isFinite(t.sound))s.settings.sound=clamp(t.sound,0,1);if(Number.isFinite(t.look))s.settings.look=clamp(t.look,.3,3);for(const k of['invert','flight','calm'] as const)s.settings[k]=t[k]===true;if(['auto','light','full'].includes(t.quality))s.settings.quality=t.quality}catch{/* a damaged save starts again */}return s;
}
