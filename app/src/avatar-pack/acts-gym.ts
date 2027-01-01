/** Gym and training: the exercises, what stands around them and what the hands and feet hold. Moves: scripts/movement/gym.mjs (act-gym-*) and recordings. */
import type {Act} from './acts';
export type V3=[number,number,number];
export type Placed={name:string;at?:V3;turn?:number};
export type Gear={
 place?:Placed[];
 /** follows the hands: a bar between them, a weight in each, a bell below both, a rope round the feet, a rowing handle */
 carry?:'barbell'|'dumbbell'|'kettlebell'|'rope'|'handle';
 /** dumbbell handles lie along z instead of across */
 along?:'z';
 /** fixed places the hands (palms) and ankles are put on, left then right; u: how far through the move, 0..1 */
 hands?:(u:number)=>[V3,V3];feet?:(u:number)=>[V3,V3];
 /** the bag's lean about its hook at u, radians */
 swing?:(u:number)=>number;
 /** the floor is this high (a treadmill's belt) */
 floor?:number;
};
const pair=(x:number,y:number,z:number):[V3,V3]=>[[x,y,z],[-x,y,z]];
/** The crank of the bike in scripts/movement/gym.mjs: its centre, radius, and the pedal at an angle. */
export const pedal=(a:number):[number,number]=>[.285+.17*Math.cos(a),-.23+.17*Math.sin(a)];
/** Through timed places, round and round, easing into each. */
function path(u:number,keys:[number,V3][]):V3{
 let i=keys.length-1;while(i>=0&&keys[i][0]>u)i--;
 const[a,A]=keys[(i+keys.length)%keys.length],[b,B]=keys[(i+1)%keys.length],w=((u-a+1)%1)/((b-a+1)%1||1),s=w*w*(3-2*w);
 return[A[0]+(B[0]-A[0])*s,A[1]+(B[1]-A[1])*s,A[2]+(B[2]-A[2])*s];
}
/** A rise and fall that starts at `from` and lasts `long`. */
const hump=(u:number,from:number,long:number)=>u>from&&u<from+long?Math.sin((u-from)/long*Math.PI):0;
/** Bag: where it hangs, and the two moments of contact (as in scripts/movement/gym.mjs). */
export const BAG=.68,JAB=.22,CROSS=.66;
const GL:V3=[.11,1.36,.27],GR:V3=[-.12,1.34,.2];
const punches=(u:number):[V3,V3]=>[
 path(u,[[.08,GL],[JAB,[.05,1.34,BAG-.165]],[.36,GL]]),
 path(u,[[.52,GR],[CROSS,[-.05,1.3,BAG-.165]],[.82,GR]])];
/** Wooden dummy: where it stands, and a place on one of its arms (BUILT['wooden-dummy'] in gym.tsx): root to tip by t, the palm `off` to the side of or above it. */
export const DUMMY=.82;
const arm=(n:'left'|'right'|'low',t:number,off:V3):V3=>{const[a,b]:[V3,V3]=n==='left'?[[.08,1.3,-.05],[.19,1.3,-.5]]:n==='right'?[[-.08,1.38,-.05],[-.19,1.38,-.5]]:[[0,1.02,-.08],[0,.98,-.48]];return[a[0]+(b[0]-a[0])*t+off[0],a[1]+(b[1]-a[1])*t+off[1],a[2]+(b[2]-a[2])*t+off[2]+DUMMY]};
const L_OUT=arm('left',.75,[.05,0,0]),L_IN=arm('left',.65,[-.05,0,0]),L_TOP=arm('left',.7,[0,.05,0]),R_OUT=arm('right',.75,[-.05,0,0]),R_IN=arm('right',.65,[.05,0,0]),R_TOP=arm('right',.7,[0,.05,0]),L_LOW=arm('low',.75,[.05,0,0]),R_LOW=arm('low',.75,[-.05,0,0]);
/** Six contacts, each held a little: left and right hand. */
const chain:[V3,V3][]=[[L_TOP,R_TOP],[L_IN,R_OUT],[L_LOW,R_TOP],[L_OUT,R_IN],[L_TOP,R_LOW],[L_IN,R_IN]];
const trap=(u:number):[V3,V3]=>[0,1].map(k=>path(u,chain.flatMap((c,i):[number,V3][]=>[[(i+.05)/6,c[k]],[(i+.4)/6,c[k]]]))) as [V3,V3];
const row=(id:string,name:string,gear:Gear,more:Partial<Act>={}):Act=>({id:'gym-'+id,name,group:'Gym and training',file:'act-gym-'+id,gear,...more});
export const GYM_ACTS:readonly Act[]=[
 row('squat','Squat with a barbell',{carry:'barbell',place:[{name:'squat-rack',at:[0,0,-.75]}]}),
 row('bench','Bench press',{carry:'barbell',feet:()=>pair(.27,.09,.48),place:[{name:'bench-rack',at:[0,0,-.17]}]}),
 row('curl','Bicep curl',{carry:'dumbbell',place:[{name:'stone-weights',at:[-1.1,0,-.2]}]}),
 row('press','Shoulder press',{carry:'dumbbell'}),
 row('deadlift','Deadlift',{carry:'barbell'}),
 row('kettlebell','Kettlebell swing',{carry:'kettlebell'}),
 row('pullup','Pull-up',{place:[{name:'pull-up-bar',at:[0,0,.14]}],hands:()=>pair(.27,2.2,.14)}),
 row('situp','Sit-up',{place:[{name:'yoga-mat',at:[0,0,-.1]}]}),
 row('plank','Plank',{place:[{name:'yoga-mat',at:[0,0,.05]},{name:'yoga-block',at:[.55,0,.4]}]}),
 row('lunge','Lunges',{carry:'dumbbell',along:'z'}),
 row('treadmill','Treadmill run',{place:[{name:'treadmill',at:[0,0,.12]}],floor:.19},{file:undefined,kit:'jog'}),
 row('rowing','Rowing',{carry:'handle',place:[{name:'rower'}],feet:()=>pair(.11,.31,.48)}),
 row('bike','Bike',{place:[{name:'bike'}],hands:()=>pair(.2,.83,.32),feet:u=>{const a=u*Math.PI*2,l=pedal(a),r=pedal(a+Math.PI);return[[.11,l[0]+.09,l[1]-.03],[-.11,r[0]+.09,r[1]-.03]]}}),
 row('bag','Bag punches',{place:[{name:'bag-stand',at:[0,0,BAG]}],hands:u=>punches(u),swing:u=>-.09*(hump(u,JAB,.2)+hump(u,CROSS,.2))}),
 row('dummy','Wooden dummy practice',{place:[{name:'wooden-dummy',at:[0,0,DUMMY]}],hands:u=>trap(u)}),
 row('rope','Jump rope',{carry:'rope'}),
 row('stretch','Stretching',{place:[{name:'yoga-mat'}]}),
];
/** Two places arranged, for /avatar?activities&place=temple or dojo. */
const p=(name:string,x:number,z:number,turn=0,y=0):Placed=>({name,at:[x,y,z],turn});
export const GYM_SETS:Record<string,readonly Placed[]|undefined>={
 temple:[p('wooden-dummy',-2.1,-.6,-2.2),p('balance-posts',2,-1.2,.3),p('balance-beam',2.6,.9,.2),p('bamboo-rack',0,-2.9),p('weapon-rack',-2,-2.6,.4),p('gong-set',2,-2.8,-.4),p('drum',3,-2),p('stone-weights',-1.6,.9,.6),p('rings',-3.3,-1.8,.9),p('climbing-rope',3.5,-.6,-1.2),p('lantern',-1,-3),p('lantern',1,-3),p('pull-up-bar',-3,.6,1.4)],
 dojo:[p('tatami',-1.9,-.9),p('tatami',-.95,-2.7,Math.PI/2),p('tatami',.95,-2.7,Math.PI/2),p('tatami',1.9,-.9),p('yoga-mat',-1.9,-.9),p('yoga-block',-1.3,-.3),p('yoga-mat',1.9,-.9),p('medicine-ball',1.2,-.2),p('bag-stand',-3,.4,-1.4),p('dummy',-3,-1.6,.6),p('weapon-rack',0,-3.5),p('treadmill',3,.5,-1.2),p('bike',3.3,-1.4,-.8),p('rower',2.2,1.8,-1.9),p('bench-rack',-2.3,1.8,.9),p('squat-rack',-.9,-3.3),p('lantern',-2.4,-3.3),p('lantern',2.4,-3.3),p('kettlebell',1.4,.7),p('dumbbell',1.6,.9,.5)],
};
