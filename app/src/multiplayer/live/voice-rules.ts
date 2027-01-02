// Who hears whom, and how loudly. Pure: no microphone, no network.
import type {Call,Peer,Pose,VoiceMode} from './protocol';
export const HEAR=18,CLOSE=2.5,JOIN=24,PART=34,MOST=6;
/** Full volume within CLOSE metres, silent at the chosen radius, falling smoothly between. A game rule, not acoustics. */
export function loudness(d:number,radius=HEAR){if(!Number.isFinite(d)||d>=radius)return 0;if(d<=CLOSE)return 1;const k=(d-CLOSE)/(radius-CLOSE);return(1-k)*(1-k)*(1+.6*k)}
/** -1 (left) to 1 (right) for a listener looking along `yaw` (0 looks towards -z, as the cameras do). */
export function side(me:{x:number;z:number},yaw:number,at:{x:number;z:number}){const dx=at.x-me.x,dz=at.z-me.z,d=Math.hypot(dx,dz);return d<.6?0:Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d*Math.min(1,d/3)*.8))}
/** The people to hold a voice connection with. `held` are today's, kept a little longer so an edge never flickers. */
export function partners(mode:VoiceMode,me:Pose,peers:readonly Peer[],call:Call|null,held:ReadonlySet<string>,/** Nearby voice opens a direct line, which shows the internet address: strangers only for who wants to be reached by everyone. */strangers=false):string[]{
 if(mode==='call')return call?.state==='active'&&peers.some(p=>p.id===call.with)?[call.with]:[];
 if(mode==='party')return peers.filter(p=>p.voice==='party').map(p=>p.id).sort().slice(0,MOST);
 if(mode!=='near')return[];
 const far=(p:Peer)=>Math.hypot(p.x-me.x,p.z-me.z);
 return peers.filter(p=>p.voice==='near'&&(p.friend||strangers)&&p.place===me.place&&far(p)<(held.has(p.id)?PART:JOIN)).sort((a,b)=>far(a)-far(b)).slice(0,MOST).map(p=>p.id);
}
export type Mix={gain:number;pan:number;dull:boolean};
/** `room` names the room a position is in, when the world knows; a wall between two people dulls the voice. */
export function mixFor(mode:VoiceMode,me:Pose,yaw:number,p:Peer,at:{x:number;z:number}|null,o:{radius:number;stereo:boolean;volume:number;room?:(q:{x:number;y:number;z:number})=>string|null}):Mix{
 if(mode!=='near')return{gain:o.volume,pan:0,dull:false};
 if(p.place!==me.place)return{gain:0,pan:0,dull:false};const q=at??p,dull=Boolean(o.room)&&o.room!({...me})!==o.room!({x:q.x,y:p.y,z:q.z});
 return{gain:loudness(Math.hypot(q.x-me.x,q.z-me.z),o.radius)*(dull?.35:1)*o.volume,pan:o.stereo?side(me,yaw,q):0,dull};
}
/** Plain reasons a microphone did not open. */
export function micReason(e:unknown):string{
 const n=String((e as {name?:unknown})?.name??'');
 if(/NotAllowed|Security|PermissionDenied/.test(n))return'The microphone was not allowed. Allow it in the browser, or join to listen only.';
 if(/NotFound|DevicesNotFound|Overconstrained/.test(n))return'No microphone was found. You can still listen and use text chat.';
 if(/NotReadable|TrackStart|Abort/.test(n))return'Another app is using the microphone. Close it and try again.';
 return'Voice does not work in this browser. Text chat works.';
}
