// What Living Earth can carry between devices inside Playground's existing save contract (game-saves.v1), which was
// written before this world: finished missions and story quests, community building stages and where the player stood. The garden, the
// sanctuary design and unfinished steps have no place in that contract yet, so they stay on the device (and in a backup
// file) and the game says so. Practice only.
import {isWork,WORKS,type WorkId} from './civic';
import {MISSIONS,missionDone} from './missions';
import {CHOICES,freshTale,LINES,type ChoiceId} from './tale/tale';
import {fillIn,lineQuests} from './tale/quests';
import {freshEarth,readEarth,writeEarth,type Earth} from './save';

export type Marks=Record<string,{round:number;attempts:number}>;
const MISSION='earth-',WORK='earth-work-',TALE='earth-tale-',CHOICE='earth-tale-choice-';
const round=(m:Marks,id:string)=>Object.prototype.hasOwnProperty.call(m,id)?m[id].round:0;
export const isEarthMark=(id:string)=>id.startsWith(MISSION);
export function marksOf(e:Earth):Marks{
 const out:Marks={};
 for(const m of MISSIONS)if(missionDone(e.progress,m))out[MISSION+m.id]={round:1,attempts:1};
 for(const w of WORKS){const n=e.civic.works[w.id]?.stage;if(n)out[WORK+w.id]={round:n,attempts:n}}
 // One mark a line, holding how many of its quests are done: the contract keeps the larger number, which is the right one.
 for(const l of LINES){const n=e.tale.quests[l];if(n)out[TALE+l]={round:n,attempts:n}}
 for(const c of Object.keys(CHOICES) as ChoiceId[]){const n=CHOICES[c].findIndex(o=>o.id===e.tale.choice[c])+1;if(n)out[CHOICE+c]={round:n,attempts:n}}
 return out;
}
/** Adds what the account holds. Never takes anything away; returns the same object when nothing is new. */
export function addMarks(e:Earth,marks:Marks):Earth{
 let progress=e.progress,works=e.civic.works;
 for(const m of MISSIONS)if((Object.prototype.hasOwnProperty.call(marks,MISSION+m.id)?marks[MISSION+m.id].round:0)>=1&&!missionDone(progress,m))
  progress={...progress,[m.id]:Object.fromEntries(m.steps.map(s=>[s.id,Array.from({length:s.need},(_,i)=>'account '+(i+1))]))};
 for(const [id,v] of Object.entries(marks)){const w=id.slice(WORK.length);if(!id.startsWith(WORK)||!isWork(w))continue;const n=Math.min(3,v.round) as 0|1|2|3;
  if(n>(works[w as WorkId]?.stage??0))works={...works,[w]:{stage:n,day:e.garden.day}}}
 let tale=e.tale,more=false;
 for(const l of LINES){const n=Math.min(lineQuests(l).length,round(marks,TALE+l));if(n>(tale.quests[l]??0)){more=true;const old=lineQuests(l)[tale.quests[l]??0];tale={...tale,quests:{...tale.quests,[l]:n},steps:Object.fromEntries(Object.entries(tale.steps).filter(([k])=>!old||!k.startsWith(old.id+'.')))}}}
 for(const c of Object.keys(CHOICES) as ChoiceId[]){const o=CHOICES[c][round(marks,CHOICE+c)-1];if(o&&!tale.choice[c]){more=true;tale={...tale,choice:{...tale.choice,[c]:o.id}}}}
 if(more)tale={...fillIn(tale),intro:true};
 return progress===e.progress&&works===e.civic.works&&!more?e:{...e,progress,tale,civic:{...e.civic,works}};
}
/** Starting the journey over on the account clears the same parts here; the garden and sanctuary stay. */
export const dropMarks=(e:Earth):Earth=>({...e,progress:{},followed:null,tale:freshTale(),civic:{...e.civic,works:{},steady:0}});

type Store=Pick<Storage,'getItem'|'setItem'>;
export const deviceMarks=(store:Store,scope:string):Marks=>{const e=readEarth(store,scope).earth;return e?marksOf(e):{}};
export function addToEarth(store:Store,scope:string,marks:Marks):boolean{
 const r=readEarth(store,scope);if(r.newer||!Object.keys(marks).some(isEarthMark))return false;
 const was=r.earth??freshEarth(),now=addMarks(was,marks);return now!==was&&writeEarth(store,scope,now);
}
export function dropFromEarth(store:Store,scope:string){const e=readEarth(store,scope).earth;if(e&&Object.keys(marksOf(e)).length)writeEarth(store,scope,dropMarks(e))}

/** The contract's place fields. Rounded to a few metres, so standing about does not write to the account. */
export const EARTH_WORLD='living-earth';
export type Place={position:{x:number;y:number;z:number};orientation:{heading:number;pitch:number}};
export function placeOf(store:Store,scope:string):Place|null{
 const w=readEarth(store,scope).earth?.where;if(!w)return null;const deg=((-w.yaw*180/Math.PI)%360+360)%360;
 return{position:{x:Math.round(w.x/4)*4,y:0,z:Math.round(w.z/4)*4},orientation:{heading:Math.round(deg/30)*30%360,pitch:0}};
}
/** Only for a device where this account has never stood in Living Earth. */
export function adoptPlace(store:Store,scope:string,p:Place):boolean{
 const r=readEarth(store,scope),e=r.earth??freshEarth();if(r.newer||e.where)return false;
 return writeEarth(store,scope,{...e,where:{x:p.position.x,z:p.position.z,yaw:-p.orientation.heading*Math.PI/180}});
}
