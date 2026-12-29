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
 /** the floor is this high (a treadmill's belt) */
 floor?:number;
};
const pair=(x:number,y:number,z:number):[V3,V3]=>[[x,y,z],[-x,y,z]];
/** The crank of the bike in scripts/movement/gym.mjs: its centre, radius, and the pedal at an angle. */
export const pedal=(a:number):[number,number]=>[.285+.17*Math.cos(a),-.23+.17*Math.sin(a)];
const row=(id:string,name:string,gear:Gear,more:Partial<Act>={}):Act=>({id:'gym-'+id,name,group:'Gym and training',file:'act-gym-'+id,gear,...more});
export const GYM_ACTS:readonly Act[]=[
 row('squat','Squat with a barbell',{carry:'barbell',place:[{name:'squat-rack',at:[0,0,-.75]}]}),
 row('bench','Bench press',{carry:'barbell',place:[{name:'bench-rack',at:[0,0,-.17]}]}),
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
 row('bike','Bike',{place:[{name:'bike'}],hands:()=>pair(.2,.855,.34),feet:u=>{const a=u*Math.PI*2,l=pedal(a),r=pedal(a+Math.PI);return[[.11,l[0]+.09,l[1]-.03],[-.11,r[0]+.09,r[1]-.03]]}}),
 row('bag','Bag punches',{place:[{name:'bag-stand',at:[0,0,.78]}]},{file:'act-gym-bag'}),
 row('dummy','Wooden dummy practice',{place:[{name:'wooden-dummy',at:[0,0,.74]}]}),
 row('rope','Jump rope',{carry:'rope'}),
 row('stretch','Stretching',{place:[{name:'yoga-mat'}]},{file:'act-stretch'}),
];
/** Two places arranged, for /avatar?activities&set=temple or dojo. */
const p=(name:string,x:number,z:number,turn=0,y=0):Placed=>({name,at:[x,y,z],turn});
export const GYM_SETS:Record<string,readonly Placed[]|undefined>={
 temple:[p('wooden-dummy',-2.1,-.6,-2.2),p('balance-posts',2,-1.2,.3),p('balance-beam',2.6,.9,.2),p('bamboo-rack',0,-2.9),p('weapon-rack',-2,-2.6,.4),p('gong-set',2,-2.8,-.4),p('drum',3,-2),p('stone-weights',-1.6,.9,.6),p('rings',-3.3,-1.8,.9),p('climbing-rope',3.5,-.6,-1.2),p('lantern',-1,-3),p('lantern',1,-3),p('pull-up-bar',-3,.6,1.4)],
 dojo:[p('tatami',-1.9,-.9),p('tatami',-.95,-2.7,Math.PI/2),p('tatami',.95,-2.7,Math.PI/2),p('tatami',1.9,-.9),p('yoga-mat',-1.9,-.9),p('yoga-block',-1.3,-.3),p('yoga-mat',1.9,-.9),p('medicine-ball',1.2,-.2),p('bag-stand',-3,.4,-1.4),p('dummy',-3,-1.6,.6),p('weapon-rack',0,-3.5),p('treadmill',3,.5,-1.2),p('bike',3.3,-1.4,-.8),p('rower',2.2,1.8,-1.9),p('bench-rack',-2.3,1.8,.9),p('squat-rack',-.9,-3.3),p('lantern',-2.4,-3.3),p('lantern',2.4,-3.3),p('kettlebell',1.4,.7),p('dumbbell',1.6,.9,.5)],
};
