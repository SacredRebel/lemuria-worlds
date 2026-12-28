// What the villagers do with their day: each has a trade, and the hour decides where they are and what their hands do.
// They are game characters with written lines. Nothing here comes from, or stands for, a real person.
import type {KitMove} from '../../../avatar-pack/motion-kit';
export type Trade='gardener'|'maker'|'greeter'|'elder'|'wanderer'|'marketkeeper'|'cook'|'musician';
export type Spot='garden'|'square'|'sanctuary'|'buildings'|'seat'|'indoors';
export type Task={spot:Spot;/** What they do there: a held move, now and then one of the asides. */move:KitMove;asides:readonly KitMove[];stay:readonly[number,number];doing:string;destination?:Destination};
export const TRADES:readonly Trade[]=['gardener','maker','greeter','elder','wanderer','marketkeeper','cook','musician'];
const at=(spot:Spot,move:KitMove,doing:string,stay:readonly[number,number]=[10,24],asides:readonly KitMove[]=['lookAround']):Task=>({spot,move,asides,stay,doing});
export type Destination='market'|'kitchen'|'music';
const visit=(destination:Destination,move:KitMove,doing:string,asides:readonly KitMove[]=['lookAround']):Task=>({...at('buildings',move,doing,[16,32],asides),destination});
const DAY:Record<Trade,readonly[number,Task][]>={
 gardener:[[6,at('garden','work','tending the beds before the sun is high',[14,30],['think','lookAround'])],[11,at('seat','sitLook','resting in the shade')],[13,at('garden','work','seeing to the garden',[14,30],['drink','lookAround'])],[18,at('square','idle','catching up with everyone')]],
 maker:[[7,at('buildings','work','mending a door frame',[14,28],['think','drink'])],[12,at('seat','sitLook','having a quiet midday')],[14,at('buildings','work','back at the workbench',[14,28],['think'])],[18,at('square','idle','finished for the day')]],
 greeter:[[7,at('square','idle','welcoming whoever walks in',[6,14],['lookAround','stroll'])],[12,at('buildings','idle','looking in on the houses',[5,10])],[15,at('square','idle','keeping an eye on the square',[6,14])]],
 elder:[[8,at('seat','sitLook','watching the morning',[25,50])],[11,at('garden','lookAround','walking round the garden',[8,16],['think'])],[14,at('seat','sitLook','enjoying the afternoon',[25,50])],[18,at('sanctuary','think','listening to the evening',[14,30])]],
 wanderer:[[6,at('sanctuary','idle','taking the early path',[6,12])],[9,at('square','drink','stopping for water',[7,14])],[10,at('garden','lookAround','seeing what is in flower',[6,14])],[13,at('buildings','idle','wandering between the houses',[5,12])],[17,at('sanctuary','lookAround','on the way to see the sunset',[8,18])]],
 marketkeeper:[[7,visit('market','work','arranging produce at the market',['lookAround','wave'])],[12,at('seat','sitLook','taking a midday break')],[14,visit('market','work','sorting the afternoon baskets')],[18,at('square','idle','meeting neighbours after market')]],
 cook:[[6.5,visit('market','lookAround','looking for ingredients')],[9,visit('kitchen','work','preparing the community meal',['think','drink'])],[13,at('seat','sitLook','resting after lunch')],[15,visit('kitchen','work','preparing the evening meal')],[19,at('square','idle','joining the evening gathering')]],
 musician:[[8,visit('music','think','planning the music for tonight')],[12,at('garden','lookAround','taking a walk among the beds')],[15,visit('music','idle','rehearsing the rhythm',['clap','listen'])],[18,at('square','idle','keeping time with the evening gathering',[14,28],['clap','listen','nod'])]],
};
const HOME=at('indoors','idle','at home',[40,90],[]);
const SHELTER=at('indoors','idle','taking shelter from the rain',[12,28],[]);
/** Stable per-cast slot, up to 48 simulated minutes either way. */
export function routinePhase(slot:number):number{return Number.isFinite(slot)?(((Math.trunc(slot)*7%17+17)%17)-8)/10:0}
export function taskAt(trade:Trade,hour:number,phase=0,rain=0):Task{
 const offset=Number.isFinite(phase)?Math.max(-.8,Math.min(.8,phase)):0;
 const h=Number.isFinite(hour)?((hour+offset)%24+24)%24:0,day=DAY[trade];
 if(h>=21.5||h<day[0][0])return HOME;
 let t=day[0][1];for(const[start,q]of day)if(h>=start)t=q;
 if(Number.isFinite(rain)&&rain>=.65+offset*.15)return SHELTER;
 return t;
}
const MATCH:Record<Destination,RegExp>={market:/market|farm stand|shop/i,kitchen:/food hall|kitchen|orchard table|farm stand|dining|hearth/i,music:/music|sound|gathering|commons/i};
export function destinationIndex(task:Task,names:readonly string[]):number{
 return task.destination?names.findIndex(name=>MATCH[task.destination!].test(name)):-1;
}
export type Topic='hello'|'doing'|'place'|'learn'|'bye';
/** A villager's written answer. `n` picks among a few, so a second meeting is not word for word the first. */
export function lineFor(topic:Topic,name:string,task:Task,hour:number,n=0):string{
 const pick=(a:string[])=>a[n%a.length],part=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 if(topic==='hello')return pick([`${part}. I am ${name}. Good to see you.`,`Hello again. It is ${name}.`,`${part}, traveler.`]);
 if(topic==='doing')return pick([`I am ${task.doing}.`,`Right now? I am ${task.doing}.`]);
 if(topic==='place')return pick(['This village is an idea on real hills. Walk it, and think about what you would change.','Follow the path down and you will find the garden, then the sanctuary.','Everything here is a proposal. You are walking through a drawing.']);
 return pick(['Go well.','See you on the path.','Take care of yourself.']);
}
