// Who of the story is speaking right now, and what: the panel that shows a line says it here, the person who says it reads it (TalePeople).
import type {Mood} from '../../../avatar-pack/moods';
import type {PersonId} from './places';
export type Voice={who:PersonId;text:string;mood:Mood|null;calm:boolean;/** Goes up with every line, so that the same words can be said again. */n:number};
let now:Voice|null=null,count=0;
export const voice=()=>now;
/** Gives back what ends the line, unless somebody else has begun meanwhile. */
export function utter(who:PersonId,text:string,mood:Mood|null=null,calm=false){const v=now={who,text,mood,calm,n:++count};return()=>{if(now===v)now=null}}
