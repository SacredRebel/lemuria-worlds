// How the keepers and the guide feel about what they say, kept beside their words (keepers.ts): by keeper, one feeling a line.
// null: the friendly face everyone has.
import type {Mood} from '../../avatar-pack/moods';
import {allKeepers,guide} from './keepers';
type M=Mood|null;
export const FEELS:Record<string,{lines:[M,M,M];on?:M;thanks?:M;again?:M}>={
 'living-earth':{lines:['happy',null,'thoughtful'],thanks:'surprised',again:'happy'},
 'black-mountain':{lines:['surprised','stern','thoughtful'],thanks:'happy'},
 skysea:{lines:['surprised','thoughtful','happy'],thanks:'happy',again:'happy'},
 lyra:{lines:['happy','thoughtful','happy'],thanks:'happy'},
 'infinite-dream':{lines:['surprised','thoughtful',null],thanks:'happy',again:'thoughtful'},
 'seven-worlds':{lines:['happy','thoughtful','happy'],thanks:'surprised'},
 masterworks:{lines:['thoughtful','stern','worried'],thanks:'happy',again:'happy'},
 sacred:{lines:['surprised','thoughtful','happy'],thanks:'surprised',again:'happy'},
 residences:{lines:['happy',null,'worried'],thanks:'happy',again:'happy'},
 celestial:{lines:['surprised','worried','happy'],thanks:'surprised',again:'happy'},
 'star-calendar':{lines:['happy','thoughtful',null],thanks:'happy',again:'happy'},
 'future-earth':{lines:['thoughtful','thoughtful','happy'],again:'thoughtful'},
};
const byWords=new Map<string,Mood>([[guide.hello,'happy'],[guide.here,'happy']]);
for(const{id,words:w}of allKeepers){const f=FEELS[id];if(!f)continue;const put=(t:string,m?:M)=>{if(t&&m)byWords.set(t,m)};w.lines.forEach((t,i)=>put(t,f.lines[i]));put(w.lines[1]+' '+w.lines[2],f.lines[1]);put(w.on,f.on);put(w.thanks,f.thanks);put(w.again,f.again)}
/** The feeling of a line by its words, so that nobody who says one has to know it. */
export const feels=(text:string):Mood|null=>byWords.get(text)??null;
