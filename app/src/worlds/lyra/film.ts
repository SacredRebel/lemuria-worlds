// Camera paths through the real, playable worlds: the arrival, and the shots of the film "LYRA: THE CELESTIAL ORIGINS".
import type {RealmId} from './plan';
type P=readonly [number,number,number];
export type Shot={id:string;realm:RealmId;secs:number;from:P;to:P;look:P;lookTo?:P;fov?:number;words?:string};
export const ARRIVAL:readonly Shot[]=[
 {id:'over',realm:'aurelia',secs:7,from:[120,74,250],to:[60,46,205],look:[0,10,20],lookTo:[0,14,-40],fov:44,words:'LYRA'},
 {id:'avenue',realm:'aurelia',secs:7,from:[3,6,190],to:[0,3.4,150],look:[0,16,0],lookTo:[0,24,-100],fov:46,words:'The Seven Keys of Celestial Origins'}];
/** Ninety seconds. Every shot is the game itself; nothing is drawn only for the film. */
export const FILM:readonly Shot[]=[
 {id:'hall',realm:'aurelia',secs:9,from:[0,2.2,-120],to:[0,2.4,-146],look:[0,3.4,-170],fov:48,words:'Beneath the oldest stones, something was listening.'},
 {id:'star-room',realm:'aurelia',secs:8,from:[5,2,-181],to:[1,2.4,-187],look:[0,3.2,-198],fov:46,words:'A room of stars. A gate asleep.'},
 {id:'over',realm:'aurelia',secs:11,from:[170,92,250],to:[60,50,190],look:[0,10,-20],lookTo:[0,14,-60],fov:42,words:'LYRA'},
 {id:'avenue',realm:'aurelia',secs:8,from:[-4,2.6,196],to:[-1,2.8,160],look:[0,10,60],lookTo:[0,20,-60],fov:44},
 {id:'council',realm:'aurelia',secs:7,from:[102,2.2,-146],to:[105,2,-148.6],look:[109,1.7,-150],fov:34,words:'Seven worlds once shared one road.'},
 {id:'crystal',realm:'arcturus',secs:9,from:[10,7,58],to:[-6,10,38],look:[0,9,0],fov:48,words:'Each took its own key home.'},
 {id:'water',realm:'sirius',secs:4,from:[3,3.4,60],to:[1,2.6,40],look:[0,.6,0],fov:46},
 {id:'library',realm:'sirius',secs:5,from:[-1,-8.2,-18],to:[1,-9,-24],look:[0,-7.6,-44],fov:52},
 {id:'sky',realm:'aerie',secs:10,from:[-46,24,58],to:[14,36,24],look:[2,16,-40],lookTo:[6,24,-60],fov:50,words:'Someone has to go and ask.'},
 {id:'moon',realm:'moon',secs:6,from:[0,8,-34],to:[8,.6,-46],look:[17,-3,-66],fov:46},
 {id:'sun',realm:'sun',secs:8,from:[40,16,66],to:[14,8,52],look:[0,16,0],lookTo:[0,20,0],fov:52,words:'And bring them back together.'},
 {id:'gate',realm:'aurelia',secs:5,from:[0,1.9,221],to:[0,2,224],look:[0,3.2,238],fov:46,words:'LYRA: The Celestial Origins'}];
export const FILM_SECONDS=FILM.reduce((a,s)=>a+s.secs,0);
const ease=(t:number)=>t*t*(3-2*t),mix=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export function frameOf(shots:readonly Shot[],time:number){let t=time;for(const s of shots){if(t<s.secs||s===shots[shots.length-1]){const k=ease(Math.min(1,t/s.secs));return{shot:s,k:Math.min(1,t/s.secs),at:mix(s.from,s.to,k),look:mix(s.look,s.lookTo??s.look,k)}}t-=s.secs}return null}
