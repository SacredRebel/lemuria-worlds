// What the villagers do with their day: each has a trade, and the hour decides where they are and what their hands do.
// They are game characters with written lines. Nothing here comes from, or stands for, a real person.
import type {KitMove} from '../../../avatar-pack/motion-kit';
export type Trade='gardener'|'maker'|'greeter'|'elder'|'wanderer';
export type Spot='garden'|'square'|'sanctuary'|'buildings'|'seat'|'indoors';
export type Task={spot:Spot;/** What they do there: a held move, now and then one of the asides. */move:KitMove;asides:readonly KitMove[];stay:readonly[number,number];doing:string};
export const TRADES:readonly Trade[]=['gardener','maker','greeter','elder','wanderer'];
const at=(spot:Spot,move:KitMove,doing:string,stay:readonly[number,number]=[10,24],asides:readonly KitMove[]=['lookAround']):Task=>({spot,move,asides,stay,doing});
const DAY:Record<Trade,readonly[number,Task][]>={
 gardener:[[6,at('garden','work','tending the beds before the sun is high',[14,30],['think','lookAround'])],[11,at('seat','sitLook','resting in the shade')],[13,at('garden','work','seeing to the garden',[14,30],['drink','lookAround'])],[18,at('square','idle','catching up with everyone')]],
 maker:[[7,at('buildings','work','mending a door frame',[14,28],['think','drink'])],[12,at('seat','sitLook','having a quiet midday')],[14,at('buildings','work','back at the workbench',[14,28],['think'])],[18,at('square','idle','finished for the day')]],
 greeter:[[7,at('square','idle','welcoming whoever walks in',[6,14],['lookAround','stroll'])],[12,at('buildings','idle','looking in on the houses',[5,10])],[15,at('square','idle','keeping an eye on the square',[6,14])]],
 elder:[[8,at('seat','sitLook','watching the morning',[25,50])],[11,at('garden','lookAround','walking round the garden',[8,16],['think'])],[14,at('seat','sitLook','enjoying the afternoon',[25,50])],[18,at('sanctuary','think','listening to the evening',[14,30])]],
 wanderer:[[6,at('sanctuary','idle','taking the early path',[6,12])],[9,at('square','drink','stopping for water',[7,14])],[10,at('garden','lookAround','seeing what is in flower',[6,14])],[13,at('buildings','idle','wandering between the houses',[5,12])],[17,at('sanctuary','lookAround','on the way to see the sunset',[8,18])]],
};
const HOME=at('indoors','idle','at home',[40,90],[]);
/** The task for a trade at an hour (0..24). Before the first entry and after 21:30 everyone is indoors. */
export function taskAt(trade:Trade,hour:number):Task{
 const day=DAY[trade];if(hour>=21.5||hour<day[0][0])return HOME;let t=day[0][1];for(const[h,q]of day)if(hour>=h)t=q;return t;
}
export type Topic='hello'|'doing'|'place'|'bye';
/** A villager's written answer. `n` picks among a few, so a second meeting is not word for word the first. */
export function lineFor(topic:Topic,name:string,task:Task,hour:number,n=0):string{
 const pick=(a:string[])=>a[n%a.length],part=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 if(topic==='hello')return pick([`${part}. I am ${name}. Good to see you.`,`Hello again. It is ${name}.`,`${part}, traveler.`]);
 if(topic==='doing')return pick([`I am ${task.doing}.`,`Right now? I am ${task.doing}.`]);
 if(topic==='place')return pick(['This village is an idea on real hills. Walk it, and think about what you would change.','Follow the path down and you will find the garden, then the sanctuary.','Everything here is a proposal. You are walking through a drawing.']);
 return pick(['Go well.','See you on the path.','Take care of yourself.']);
}
