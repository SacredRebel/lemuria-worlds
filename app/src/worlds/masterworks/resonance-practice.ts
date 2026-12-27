// Fictional practice on the existing native bowl emitters.
export type Point=readonly [number,number,number];
type Emitter={kind:string;at:Point;name?:string;hz?:number};
export const SEAL=[0,2,1,3] as const;
export const SHAPES=['Triangle','Circle','Hexagon','Fourfold'] as const;
export const PRACTICE_PLACE='resonance-practice', PRACTICE_MARK='Resonance seal';
export const PRACTICE_ROOMS=[{name:PRACTICE_MARK,use:'garden' as const}];
export function nearestBowl(audio:readonly Emitter[], feet:Point){
 if(!feet.every(Number.isFinite))return null;
 let distance=1.65,best:{index:number;name:string}|null=null;
 audio.filter(e=>e.kind==='tube').forEach((e,index)=>{if(!e.at.every(Number.isFinite)||Math.abs(e.at[1]-feet[1])>1.35)return;const d=Math.hypot(e.at[0]-feet[0],e.at[2]-feet[2]);if(d<distance){distance=d;best={index,name:e.name||'Bowl '+(index+1)}}});
 return best as {index:number;name:string}|null;
}
/** Gongs use actual model-centre emitters; keep four-bowl puzzle indexing untouched. */
export function nearestGong(audio:readonly Emitter[], feet:Point){
 if(!feet.every(Number.isFinite))return null;
 let distance=1.45,best:{index:number;name:string}|null=null;
 audio.filter(e=>e.kind==='gong').forEach((e,index)=>{if(!e.at.every(Number.isFinite)||Math.abs(e.at[1]-feet[1]-1.25)>.85)return;const d=Math.hypot(e.at[0]-feet[0],e.at[2]-feet[2]);if(d<distance){distance=d;best={index,name:e.name||'Gong'}}});
 return best as {index:number;name:string}|null;
}
export function nearestInstrument(audio:readonly Emitter[],feet:Point){
 if(!feet.every(Number.isFinite))return null;
 let distance=1.45,best:{index:number;name:string}|null=null;
 audio.filter(e=>['gong','drum','instrument-chime','flute'].includes(e.kind)).forEach((e,index)=>{if(!e.at.every(Number.isFinite)||Math.abs(e.at[1]-feet[1]-1.1)>1.0)return;const d=Math.hypot(e.at[0]-feet[0],e.at[2]-feet[2]);if(d<distance){distance=d;best={index,name:e.name||'Instrument'}}});
 return best as {index:number;name:string}|null;
}
export function nextSeal(step:number,index:number){if(!Number.isInteger(step)||step<0||step>4)return 0;if(step===4||!Number.isInteger(index)||index<0||index>3)return step;return index===SEAL[step]?step+1:index===0?1:0}
export const clue=(step:number)=>step===4?'Resonance seal complete.':'Seal '+step+'/4 — next: '+SHAPES[SEAL[step]??0]+' (Bowl '+((SEAL[step]??0)+1)+'). Walk to the bowl and interact.';
