import {Spacing,habitats} from '../spacing';
// Skysea on one page: colours, map, tide, the twelve finds, the ground and the save. Pure data and maths, no three.js.
// An invented dream world. It shows no real place, person, nation or ceremony, and nothing in it earns anything.
export const COLOURS={sea:'#0f5563',pearl:'#fff3df',horizon:'#f0c9a6',ground:'#e6c99a',trees:'#e2506a',lamp:'#ffb45e',glow:'#62d0ff'};
/** Metres. x east, z south, so north is -z. The land is a disc that ends in mist. */
export const EDGE=286,HALF=320,CELLS=256,START={x:0,z:46};
import {readDay,type DayLog} from './days';
export const PLACES={
 spire:{x:0,z:-150,name:'The Listening Spire'},
 ribs:{x:168,z:-34,name:'The Ribs'},
 pool:{x:-152,z:26,name:'The Still Pool'},
 shell:{x:-128,z:-186,name:'The Hollow Shell'},
 gate:{x:132,z:172,name:'The Tide Gate'},
} as const;
export const SPOTS={anchor:{x:-66,z:186},boat:{x:84,z:-226},buoy:{x:88,z:66},lamp:{x:-226,z:118},stag:{x:226,z:-138},stone:{x:7,z:26}} as const;

export type FindId='stone'|'stag'|'names'|'horn'|'cups'|'swing'|'pearl'|'pool'|'boat'|'anchor'|'bell'|'lamp';
export type Find={id:FindId;verb:string;text:string};
/** Every line is under twelve words. No map, no quest list: the player only ever sees how many were found. */
export const FINDS:readonly Find[]=[
 {id:'stone',verb:'Read the stone',text:'The sea did not leave us. It only went up.'},
 {id:'stag',verb:'Sit with him',text:'Still saddled. Nobody told him they are not coming back.'},
 {id:'names',verb:'Read the names',text:'Everyone who waited for the tide. The last line is blank.'},
 {id:'horn',verb:'Listen',text:'From up here you can hear them breathe.'},
 {id:'cups',verb:'Look at the table',text:'Two cups. One of them is still warm.'},
 {id:'swing',verb:'Push the swing',text:'Someone hung a swing in here. Of course they did.'},
 {id:'pearl',verb:'Touch the pearl',text:'The dark was only the sea, asleep.'},
 {id:'pool',verb:'Look down',text:'The water still remembers the old sky, with stars.'},
 {id:'boat',verb:'Check the rope',text:'Moored with great care, to nothing at all.'},
 {id:'anchor',verb:'Hold the chain',text:'It pulls, gently. Something up there is still at anchor.'},
 {id:'bell',verb:'Ring the bell',text:'Ring it once. Wait. Something far above answers.'},
 {id:'lamp',verb:'Warm your hands',text:'Lit every night, for ships that now sail overhead.'},
];
export const words=(s:string)=>s.trim().split(/\s+/).length;

// ---- Tide: the pearl rises, stands overhead at high tide, sets, and leaves a short glowing dark.
export const CYCLE=480,HIGH=.4,HIGH_WINDOW=.055,FIRST_LIGHT=.17;
export const wrap1=(v:number)=>((v%1)+1)%1;
export const highTide=(p:number)=>Math.abs(wrap1(p)-HIGH)<HIGH_WINDOW;
/** Height of the pearl, 1 overhead, below 0 when it has set. */
export const pearlHeight=(p:number)=>{const q=wrap1(p);return q<HIGH*2?Math.sin(Math.PI*q/(HIGH*2)):-Math.sin(Math.PI*(q-HIGH*2)/(1-HIGH*2))*.5};

// ---- Ground
export const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function rng(seed:number){let s=seed>>>0;return()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(x:number,z:number)=>{let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x:number,z:number){
 const i=Math.floor(x),k=Math.floor(z),u=x-i,v=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v);
 return mix(mix(hash(i,k),hash(i+1,k),a),mix(hash(i,k+1),hash(i+1,k+1),a),b)*2-1;
}
const hills=(x:number,z:number)=>7.5*noise(x/92+3.1,z/92-7.7)+3.2*noise(x/41-11,z/41+5)+.8*noise(x/17,z/17);
/** Level ground under each place: radius that is flat, and how far it eases back into the hills. */
const PADS=[
 {...PLACES.spire,r:22,b:34,y:5},{...PLACES.ribs,r:34,b:30,y:3},{...PLACES.pool,r:31,b:26,y:1},{...PLACES.shell,r:36,b:26,y:2},{...PLACES.gate,r:26,b:28,y:4},
 {...SPOTS.anchor,r:9,b:20,y:2},{...SPOTS.buoy,r:9,b:20,y:3},{...SPOTS.lamp,r:6,b:34,y:9},{...SPOTS.boat,r:5,b:46,y:22},{...SPOTS.stag,r:5,b:14,y:6},{...START,r:14,b:30,y:1},
];
export const pad=(id:keyof typeof PLACES)=>PADS[Object.keys(PLACES).indexOf(id)];
export function shapeLand(x:number,z:number){
 let h=hills(x,z);
 for(const p of PADS){const w=1-ease(p.r,p.r+p.b,Math.hypot(x-p.x,z-p.z));if(w>0)h=mix(h,p.y,w)}
 const d=Math.hypot(x-PLACES.pool.x,z-PLACES.pool.z);
 if(d<30)h-=.55*(1-ease(20,23,d))+.35*(1-ease(9,14,d))-1.35*(1-ease(1.6,4.5,d));
 const r=Math.hypot(x,z);if(r>EDGE-4)h-=Math.min(70,((r-EDGE+4)/6)**1.7*1.6);
 return h;
}
/** The drawn ground and the walked ground are the same triangles, so feet meet the surface. */
export class Land{
 readonly n=CELLS+1;readonly cell=HALF*2/CELLS;readonly data=new Float32Array((CELLS+1)**2);
 constructor(){for(let k=0;k<this.n;k++)for(let i=0;i<this.n;i++)this.data[k*this.n+i]=shapeLand(i*this.cell-HALF,k*this.cell-HALF)}
 height(x:number,z:number){
  const c=clamp((x+HALF)/this.cell,0,CELLS-.001),r=clamp((z+HALF)/this.cell,0,CELLS-.001),i=Math.floor(c),k=Math.floor(r),u=c-i,v=r-k,q=k*this.n+i,d=this.data;
  const a=d[q],b=d[q+1],e=d[q+this.n],f=d[q+this.n+1];
  return u+v<=1?a+(b-a)*u+(e-a)*v:f+(e-f)*(1-u)+(b-f)*(1-v);
 }
 slope(x:number,z:number){return{x:(this.height(x+1.2,z)-this.height(x-1.2,z))/2.4,z:(this.height(x,z+1.2)-this.height(x,z-1.2))/2.4}}
}
export type Footing='sand'|'grass'|'stone'|'wood'|'water';
/** How much sea grass grows here, 0 to 1. Places and the worn way to the Spire stay open sand. */
export function meadow(x:number,z:number){
 let g=ease(-.25,.3,noise(x/38+20,z/38-4)+.35*noise(x/11,z/11));
 for(const p of PADS)g*=ease(p.r*.8,p.r+7,Math.hypot(x-p.x,z-p.z));
 return g*ease(2,7,Math.abs(x-9*Math.sin(z/34))+(z>START.z||z<PLACES.spire.z?9:0))*(1-ease(EDGE-14,EDGE-3,Math.hypot(x,z)));
}
export type Tree={x:number;z:number;s:number;yaw:number;kind:0|1|2;tint:number};
export function plantTrees(count=640,seed=11):Tree[]{
 const r=rng(seed),out:Tree[]=[],space=new Spacing(8);
 for(let tries=0;out.length<count&&tries<count*40;tries++){
  const a=r()*Math.PI*2,d=Math.sqrt(r())*(EDGE-14),x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(noise(x/58-9,z/58+13)<r()*.9-.45)continue;
  if(PADS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+habitats.skysea.padBuffer)||(Math.abs(x-9*Math.sin(z/34))<7&&z<START.z+10&&z>PLACES.spire.z))continue;
  if(space.overlaps(x,z,habitats.skysea.coralSpacing))continue;
  space.reserve(x,z);
  out.push({x,z,s:.8+r()*.75,yaw:r()*6.283,kind:(r()<.5?0:r()<.6?1:2) as 0|1|2,tint:r()});
 }
 return out;
}

// ---- Gait: phase offsets, how long a hoof stays down and how far it travels, from speed alone.
const WALK=[0,.5,.25,.75],RUN=[0,.12,.42,.55]; // left hind, right hind, left fore, right fore
export function gait(speed:number){
 const g=ease(4.5,9.5,speed),rate=speed<.05?0:.55+speed*.17-g*speed*.045,duty=mix(.58,.27,g);
 return{run:g,rate,duty,reach:rate?Math.min(1.5,speed/rate*duty):0,lift:mix(.2,.42,g)*clamp(speed),offset:WALK.map((w,i)=>mix(w,RUN[i],g))};
}
/** Where one hoof is in its step: z ahead of the hip, y above the ground, and whether it carries weight. */
export function hoof(phase:number,g:ReturnType<typeof gait>,leg:number){
 const p=wrap1(phase+g.offset[leg]);
 if(p<g.duty)return{z:g.reach*(.5-p/g.duty),y:0,down:true};
 const s=(p-g.duty)/(1-g.duty);return{z:g.reach*(ease(0,1,s)-.5),y:Math.sin(Math.PI*s)*g.lift,down:false};
}

// ---- Save: found things and comfort settings, on this device only.
export const SAVE_KEY='lemuria:skysea:v1';
export type Settings={volume:number;look:number;invert:boolean;quality:'auto'|'light'|'full';fps:boolean;calm:boolean};
/** The calls a traveller can answer; calls.ts says how each one goes. */
export const CALL_IDS=['lamps','bell','meadow','gallop','herd','gate','shell','dawn'] as const;export type CallId=typeof CALL_IDS[number];
export type Save={found:FindId[];ended:boolean;/** Calls answered, in the order above. */calls:CallId[];/** Calls begun and not yet answered, as calls.ts writes them ('lamps:3'); the last is the one being answered. */runs:string[];/** Today's small tasks, see days.ts. */day:DayLog|null;settings:Settings};
export const freshSave=():Save=>({found:[],ended:false,calls:[],runs:[],day:null,settings:{volume:.7,look:1,invert:false,quality:'auto',fps:false,calm:false}});
export function readSave(raw:string|null):Save{
 const s=freshSave();let v:{found?:unknown;ended?:unknown;calls?:unknown;day?:unknown;settings?:Record<string,unknown>};try{v=JSON.parse(raw??'')}catch{return s}
 if(!v||typeof v!=='object')return s;
 const got=v.found;if(Array.isArray(got))s.found=FINDS.map(f=>f.id).filter(id=>got.includes(id));
 s.ended=v.ended===true&&s.found.length===FINDS.length;
 s.day=readDay(v.day);const u=(v as{runs?:unknown}).runs;if(Array.isArray(u))s.runs=u.filter((t):t is string=>typeof t==='string'&&/^[a-z]{3,8}:[0-9a-f]{1,4}$/.test(t)).slice(-CALL_IDS.length);const c=v.calls;if(Array.isArray(c))s.calls=CALL_IDS.filter(id=>c.includes(id));
 const o=v.settings;if(o&&typeof o==='object'){
  const num=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
  if(num(o.volume))s.settings.volume=clamp(o.volume);if(num(o.look))s.settings.look=clamp(o.look,.3,2.5);
  if(o.quality==='auto'||o.quality==='light'||o.quality==='full')s.settings.quality=o.quality;
  for(const k of['invert','fps','calm'] as const)s.settings[k]=o[k]===true;
 }
 return s;
}
/** Walking surfaces inside the Spire: a ramp that climbs the wall three times, three hanging rooms and the top deck. */
export const SPIRE={wall:10.2,ramp:7.3,rise:12,turns:3,top:36,door:1.75,pods:[{y:9,r:2.5},{y:20,r:2.5},{y:30,r:2.5}]};
const TAU=Math.PI*2;
/** Angle around the Spire from its south door, increasing the way the ramp climbs. */
export const spireAngle=(dx:number,dz:number)=>wrap1(Math.atan2(dx,dz)/TAU)*TAU;
export const podAngle=(y:number)=>wrap1(y/SPIRE.rise)*TAU;
export function spireFloor(dx:number,dz:number,y:number){
 const r=Math.hypot(dx,dz),a=spireAngle(dx,dz),S=SPIRE;let best=-Infinity;const step=y+.65,offer=(h:number)=>{if(h<=step&&h>best)best=h};
 if(r>S.wall+.3)return best;
 if(r>S.ramp-.1)for(let k=0;k<S.turns;k++)offer(S.rise*(a/TAU+k));
 if(!(r>S.ramp-.2&&a>TAU*.62))offer(S.top);
 for(const p of S.pods){
  if(r<p.r)offer(p.y);
  const b=podAngle(p.y),along=dx*Math.sin(b)+dz*Math.cos(b),side=Math.abs(dx*Math.cos(b)-dz*Math.sin(b));
  if(side<.85&&along>p.r-.3&&along<S.ramp+.5)offer(p.y-.3*Math.sin(Math.PI*clamp((along-p.r)/(S.ramp-p.r))));
 }
 return best;
}
/** The Hollow Shell: a tunnel that curls inward and narrows. */
export const SHELL=Array.from({length:49},(_,i)=>{const t=i/48,a=.9+t*TAU*1.02,R=mix(24,4.5,t**.85);return{x:Math.sin(a)*R,z:Math.cos(a)*R,r:mix(8.4,2.7,t**.8),t}});
