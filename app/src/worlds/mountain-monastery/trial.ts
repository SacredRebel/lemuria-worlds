// The trial and the small things to do, in plain numbers: carry a bowl of water up the mountain without touching it. Nobody fails: a
// spill is a trail of flowers for the next one, the spring fills the bowl again, and every gate opens with an empty bowl too.
import {BREATH,FOLK,GATE,H,legY,QUIET,SUMMIT,THINGS,Z,type Gates} from './land';

export type Carry='none'|'float'|'hands';
export type Stone='pebble'|'pear'|'frog'|'block';
export const STONES:Record<Stone,{x:number;z:number}>={pebble:{x:29,z:11},pear:{x:32,z:14},frog:{x:29.5,z:17.5},block:{x:34,z:19}};
export type State=Gates&{carry:Carry;water:number;flowers:[number,number,number][];rung:boolean;
 /** 'pale', 'rose' or 'gold' once the bowl was poured out over the old tree. */bloom:string|null;
 lifted:Stone|null;added:boolean;sat:boolean;secret:boolean};
export const start=():State=>({door:false,goat:false,planks:0,carry:'none',water:1,flowers:[],rung:false,bloom:null,lifted:null,added:false,sat:false,secret:false});

/** Gusts on the middle of the second bend: five seconds of wind, then nine of lull, long enough to walk through. */
export const gust=(t:number)=>((t%14)+14)%14<5;
export const onWind=(x:number,y:number,z:number)=>Math.abs(z-Z(1))<2.2&&Math.abs(x)<8&&Math.abs(y-legY(1,x))<1.5;
export type Motion={dt:number;time:number;speed:number;/** Radians a second. */turn:number;x:number;y:number;z:number};
/** How much the bowl leans just now, 0 to 1; above .35 it spills. */
export function lean(s:State,m:Motion){
 if(s.carry==='none')return 0;const hands=s.carry==='hands';
 let l=Math.max(0,m.speed-1.9)*(hands?.17:.3)+(m.speed>.4?Math.min(1,Math.abs(m.turn)/6)*(hands?.3:.55):0);
 if(onWind(m.x,m.y,m.z)&&gust(m.time))l+=m.speed>.3?(hands?.45:.65):.2;
 return Math.min(1,l);
}
export function tick(s:State,m:Motion){
 const l=lean(s,m);if(l<=.35||s.water<=0||s.bloom)return l;const before=s.water;s.water=Math.max(0,s.water-(l-.35)*.16*m.dt);
 // A flower where water touched the ground, one for each twentieth of the bowl.
 if(Math.floor(before*20)!==Math.floor(s.water*20)&&s.flowers.length<240)s.flowers.push([m.x,m.y,m.z]);
 return l;
}

export type Offer={id:string;word:string;say?:string;act?:string};
type Spot={x:number;y:number;z:number;r:number;offer:(s:State)=>Offer|null};
const spot=(x:number,y:number,z:number,r:number,offer:Spot['offer']):Spot=>({x,y,z,r,offer});
const bend=(leg:number,x:number,r:number,offer:Spot['offer'])=>spot(x,legY(leg,x),Z(leg),r,offer);
const take=(s:State):Offer|null=>s.bloom?null:s.carry==='float'?{id:'hands',word:'Take the bowl in your hands',say:'Ume: In the hands is just as good. Go slowly.'}:{id:'float',word:'Let the bowl float',say:'The bowl rises before you. Walk calmly: running and sharp turns spill it.'};
const sit=(say:string):Offer=>({id:'sit',word:'Sit down',act:'meditate',say});
export const SPOTS:Spot[]=[
 spot(THINGS.basin.x,H(0),THINGS.basin.z,2.3,take),
 spot(THINGS.bench.x,H(0),THINGS.bench.z,2,s=>s.bloom?{id:'secret',word:'Breathe with the mountain',act:'breath-wave',say:'The slow breathing in the mist is the mountain. Under you, it turns over in its sleep.'}:sit('Somewhere below, somebody breathes very slowly. The mist moves with it.')),
 // The hall of breath: see it, then feel it.
 spot(FOLK.ume.x+1.4,H(2),FOLK.ume.z,1.8,()=>({id:'ume',word:'Watch Ume pour tea',act:'formal_bow',say:'Ume sits a hand above the floor, and the tea takes its time. “What you hold tightly spills.”'})),
 spot((BREATH.x0+BREATH.x1)/2,H(2),BREATH.at,3,()=>({id:'breathe',word:'Sit in the ring and breathe',act:'breath-wave',say:'Breathe with the seven. The lamps brighten with the breath of all of you.'})),
 // The stone garden: try it where nothing can happen.
 ...(Object.keys(STONES) as Stone[]).map(k=>spot(STONES[k].x,H(3),STONES[k].z,1.5,s=>s.lifted?null:{id:'lift:'+k,word:'Lift the '+(k==='block'?'stone block':k==='frog'?'stone frog':k),act:'magic_idle',say:'Hold it calmly. The gravel shows where things are put down.'})),
 spot(THINGS.gardenBench.x,H(3),THINGS.gardenBench.z,1.6,()=>sit('The gardener rakes the same gravel every day, and is glad you walked through it.')),
 // The third bend: the barred door.
 bend(GATE.door.leg,GATE.door.x-1.3,1.6,s=>s.door?null:{id:'door',word:'Lift the bar',act:'magic_idle',say:s.carry==='float'?'You set the bowl down on air, and lift the bar with the other thought.':'The bar rises. The door stands open.'}),
 bend(GATE.door.leg,GATE.door.x+1.3,1.6,s=>s.door?null:{id:'door',word:'Lift the bar',act:'magic_idle'}),
 // The fourth: the goat.
 ...[-1.5,1.5].map(d=>bend(GATE.goat.leg,GATE.goat.x+d,1.8,s=>s.goat?null:s.carry!=='none'&&s.water>0?{id:'goat',word:'Give the goat a sip',say:'The goat drinks, shakes its ears and walks ahead to show the way.'}:{id:'goat',word:'Scratch the goat’s ears',say:'The goat is content, and walks ahead to show the way.'})),
 // The fifth: the broken bridge.
 ...[-1,1].map(d=>bend(GATE.gap.leg,GATE.gap.x+d*2.4,1.5,s=>s.planks>=3?null:{id:'plank',word:'Lift a plank into place ('+(s.planks+1)+' of 3)',act:'magic_idle',say:s.planks===2?'The third plank settles. The bridge holds.':undefined})),
 spot(THINGS.spring.x,H(5),THINGS.spring.z,2.4,s=>s.carry!=='none'&&s.water<.99&&!s.bloom?{id:'fill',word:'Fill the bowl at the spring',say:'The bowl is full again. The spring does not mind.'}:take(s)),
 // The sixth: the bell without a rope.
 spot(THINGS.belfry.x,H(6),THINGS.belfry.z,2.2,s=>({id:'bell',word:s.rung?'Ring it again':'Lift the tongue of the bell',act:'magic_idle',say:s.rung?'One low note goes out over the mist.':'One low note. “So that is how it was done,” says the bell keeper.'})),
 // The summit.
 spot(THINGS.tree.x,SUMMIT,THINGS.tree.z,2.8,s=>s.bloom?{id:'tree',word:'Look at the blossoms',say:'Kept: the wooden bowl. “It has never been full, and never empty.”'}:s.carry==='none'?null:{id:'pour',word:'Pour the bowl over the old tree',say:'The old tree blooms. “It has never been full, and never empty.” The goat will carry your things down.'}),
 spot(THINGS.tower.x-2.2,SUMMIT,THINGS.tower.z,2,s=>s.added?null:{id:'stone',word:'Add a stone to the tower',act:'magic_idle',say:'It floats while you breathe calmly, and settles on top. People have built here for years.'}),
 spot(THINGS.summitBench.x,SUMMIT,THINGS.summitBench.z,2,()=>sit('Stones float while you stay calm. The sun lies on the top roof.')),
 spot((QUIET.x0+QUIET.x1)/2,SUMMIT,(QUIET.z0+QUIET.z1)/2,3,()=>sit('The quiet hall. Nothing to do here, and nobody asks you to.')),
];
/** What the button offers where one stands: the nearest thing, or putting down what one holds. */
export function offerAt(s:State,x:number,y:number,z:number):Offer|null{
 let best:Offer|null=null,near=1e9;
 for(const p of SPOTS){const d=Math.hypot(x-p.x,z-p.z);if(d>p.r||d>=near||Math.abs(y-p.y)>1.6)continue;const o=p.offer(s);if(o){best=o;near=d}}
 return s.lifted?{id:'drop',word:'Put it down'}:best;
}
export function use(s:State,id:string){
 if(id==='float'||id==='hands')s.carry=id;
 else if(id==='door')s.door=true;
 else if(id==='goat'){s.goat=true;if(s.carry!=='none')s.water=Math.max(0,s.water-.1)}
 else if(id==='plank')s.planks=Math.min(3,s.planks+1);
 else if(id==='fill')s.water=1;
 else if(id==='bell')s.rung=true;
 else if(id==='pour'){s.bloom=s.water>.66?'pale':s.water>.25?'rose':'gold';s.water=0;s.carry='none'}
 else if(id==='stone')s.added=true;
 else if(id==='drop')s.lifted=null;
 else if(id.startsWith('lift:'))s.lifted=id.slice(5) as Stone;
 else if(id==='sit'||id==='breathe')s.sat=true;
 else if(id==='secret')s.secret=true;
}
/** The line under the world's name: what comes next. */
export function goal(s:State){
 if(s.bloom)return'Sit by the landing and breathe, or walk home whenever you like';
 if(s.carry==='none')return'A wooden bowl waits by the stone basin';
 return'Carry the water to the old tree on the summit ('+Math.round(s.water*100)+'% in the bowl)';
}
