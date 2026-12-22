// The film director of Living Earth: a shot is a short list of camera keys, and the path between them is worked out
// here. Pure and deterministic: the same shot at the same second is always the same picture. A shot is a private file
// on the player's device; nothing is sent.
import type {V3} from './view';

export type Key={at:number;eye:V3;look:V3;fov:number;hour?:number};
export type Shot={name:string;keys:Key[]};
export type Frame={eye:V3;look:V3;fov:number;hour:number|null};
export type Film={shot:Shot;t:number;playing:boolean};
export const SHOT_FORMAT='lemuria.living-earth.shot.v1';
export const MOST_KEYS=24,LONGEST=120,GAP=.25,LENS={min:15,max:90,normal:50},CLEAR=.6,MAX_SHOT=16384;
const REACH=8000,HIGH=4000;

export const freshShot=():Shot=>({name:'My shot',keys:[]});
export const length=(s:Shot)=>s.keys.length?s.keys[s.keys.length-1].at:0;
const r3=(v:number)=>Math.round(v*1000)/1000;
const finite=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const point=(v:unknown):V3|null=>{const p=v as V3;return p&&typeof p==='object'&&finite(p.x,-REACH,REACH)&&finite(p.z,-REACH,REACH)&&finite(p.y,-1500,HIGH)?{x:r3(p.x),y:r3(p.y),z:r3(p.z)}:null};
const clean=(raw:unknown):Key|null=>{
 const k=raw as Key;if(!k||typeof k!=='object')return null;const eye=point(k.eye),look=point(k.look);
 if(!eye||!look||!finite(k.at,0,LONGEST)||!finite(k.fov,LENS.min,LENS.max)||(k.hour!==undefined&&!finite(k.hour,0,24)))return null;
 if(Math.hypot(eye.x-look.x,eye.y-look.y,eye.z-look.z)<.01)return null;
 return{at:r3(k.at),eye,look,fov:r3(k.fov),...(k.hour===undefined?{}:{hour:r3(k.hour%24)})};
};
const nameOf=(v:unknown)=>(typeof v==='string'?v:'').replace(/[^\p{L}\p{N} '’&,.()-]/gu,'').replace(/\s+/g,' ').trim().slice(0,40)||'My shot';

/** What is wrong with a shot, in words for the player, or null when it can be played. */
export function problem(s:Shot):string|null{
 if(s.keys.length<2)return'Set at least two camera keys.';
 if(s.keys.length>MOST_KEYS)return'A shot holds up to '+MOST_KEYS+' keys.';
 if(s.keys[0].at!==0)return'The first key must be at the start.';
 for(let i=0;i<s.keys.length;i++){if(!clean(s.keys[i]))return'Key '+(i+1)+' is not a place the camera can be.';if(i&&s.keys[i].at-s.keys[i-1].at<GAP-1e-6)return'Keys '+i+' and '+(i+1)+' are too close together in time.'}
 return length(s)>LONGEST?'A shot lasts up to '+LONGEST+' seconds.':null;
}
export type Edit={shot:Shot;ok:boolean;why:string};
const no=(shot:Shot,why:string):Edit=>({shot,ok:false,why}),yes=(shot:Shot,why=''):Edit=>({shot,ok:true,why});
/** Adds a view `after` seconds later than the last key; the first key is always at zero. */
export function addKey(s:Shot,k:Omit<Key,'at'>,after=4):Edit{
 if(s.keys.length>=MOST_KEYS)return no(s,'A shot holds up to '+MOST_KEYS+' keys.');
 const at=s.keys.length?length(s)+Math.max(GAP,after):0;if(at>LONGEST)return no(s,'A shot lasts up to '+LONGEST+' seconds.');
 const c=clean({...k,at});return c?yes({...s,keys:[...s.keys,c]},'Key '+(s.keys.length+1)+' set.'):no(s,'The camera cannot be kept there.');
}
/** Removing the first key starts the shot at the next one. */
export function removeKey(s:Shot,i:number):Edit{
 if(!s.keys[i])return no(s,'There is no such key.');const keys=s.keys.filter((_,k)=>k!==i),from=keys[0]?.at??0;
 return yes({...s,keys:keys.map(k=>({...k,at:r3(k.at-from)}))},'Key removed.');
}
/** Puts another view into a key and keeps its time. */
export function moveKey(s:Shot,i:number,k:Omit<Key,'at'>):Edit{
 const old=s.keys[i],c=old&&clean({...k,at:old.at});return c?yes({...s,keys:s.keys.map((q,n)=>n===i?c:q)},'Key '+(i+1)+' updated.'):no(s,'The camera cannot be kept there.');
}
/** Changes how long the camera takes to reach a key; everything after it moves along. */
export function retimeKey(s:Shot,i:number,seconds:number):Edit{
 if(i<1||!s.keys[i])return no(s,'The first key is always at the start.');if(!Number.isFinite(seconds))return no(s,'That is not a time.');
 const by=Math.max(GAP,seconds)-(s.keys[i].at-s.keys[i-1].at),keys=s.keys.map((k,n)=>n<i?k:{...k,at:r3(k.at+by)});
 return keys[keys.length-1].at>LONGEST?no(s,'A shot lasts up to '+LONGEST+' seconds.'):yes({...s,keys});
}

/** One smooth value through the keys. Tangents are Catmull-Rom, limited so a value never passes the keys either side
 * of it, and zero at both ends, so the camera leaves and arrives gently. */
function through(at:readonly number[],v:readonly number[],i:number,t:number){
 const h=at[i+1]-at[i],u=(t-at[i])/h,d=(k:number)=>(v[k+1]-v[k])/(at[k+1]-at[k]);
 const slope=(k:number)=>{if(k===0||k===v.length-1)return 0;const a=d(k-1),b=d(k);if(a*b<=0)return 0;const m=(v[k+1]-v[k-1])/(at[k+1]-at[k-1]),top=3*Math.min(Math.abs(a),Math.abs(b));return Math.sign(m)*Math.min(Math.abs(m),top)};
 const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*v[i]+(u3-2*u2+u)*h*slope(i)+(3*u2-2*u3)*v[i+1]+(u3-u2)*h*slope(i+1);
}
/** Where the camera is at `t` seconds. With a ground given, it is never lower than CLEAR metres above it. */
export function sample(s:Shot,t:number,height?:(x:number,z:number)=>number):Frame{
 const k=s.keys;if(!k.length)throw Error('A shot needs a key');
 const at=k.map(q=>q.at),end=at[at.length-1],now=Math.max(0,Math.min(end,Number.isFinite(t)?t:0));let i=0;while(i<k.length-2&&now>at[i+1])i++;
 const f=(g:(q:Key)=>number)=>k.length===1?g(k[0]):through(at,k.map(g),i,now);
 const eye={x:f(q=>q.eye.x),y:f(q=>q.eye.y),z:f(q=>q.eye.z)},look={x:f(q=>q.look.x),y:f(q=>q.look.y),z:f(q=>q.look.z)};
 if(height)eye.y=Math.max(eye.y,height(eye.x,eye.z)+CLEAR);
 // The sun takes the short way round, so 23:00 to 01:00 passes midnight and not noon.
 let hour:number|null=null;const timed=k.filter(q=>q.hour!==undefined);
 if(timed.length){let turn=timed[0].hour!;const v=timed.map((q,n)=>{if(n)turn+=((q.hour!-timed[n-1].hour!+36)%24)-12;return turn}),a=timed.map(q=>q.at);
  if(now<=a[0])hour=v[0];else if(now>=a[a.length-1])hour=v[v.length-1];else{let j=0;while(now>a[j+1])j++;hour=v[j]+(v[j+1]-v[j])*(now-a[j])/(a[j+1]-a[j])}hour=((hour%24)+24)%24}
 return{eye,look,fov:f(q=>q.fov),hour};
}

export const encodeShot=(s:Shot)=>JSON.stringify({format:SHOT_FORMAT,name:nameOf(s.name),keys:s.keys});
/** Reads a shot file. Null for anything that is not exactly a playable shot; nothing is repaired. */
export function decodeShot(raw:string|null):Shot|null{
 if(!raw||raw.length>MAX_SHOT)return null;
 try{
  const v=JSON.parse(raw) as {format?:unknown;name?:unknown;keys?:unknown};if(!v||typeof v!=='object'||v.format!==SHOT_FORMAT||!Array.isArray(v.keys)||v.keys.length>MOST_KEYS)return null;
  const keys=v.keys.map(clean);if(!keys.every(Boolean))return null;const s={name:nameOf(v.name),keys:keys as Key[]};return problem(s)?null:s;
 }catch{return null}
}
/** The film clock: stops on the last frame. */
export const advanceFilm=(f:Film,dt:number):Film=>{if(!f.playing)return f;const end=length(f.shot),t=Math.min(end,f.t+Math.max(0,dt));return{...f,t,playing:t<end}};
export const clockText=(hour:number)=>{const m=Math.round(hour*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
