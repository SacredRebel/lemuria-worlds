// Feelings on a face: one word beside a line, a handful of face shapes with their strengths. The strengths were set by
// looking at the people of the game close up: a full smile (1) of these faces is a faint one, so some go over it, 2 at most.
// body-layer.ts eases towards them and back.
import {mouthAt,speak,type Mouth,type Said} from './lip-sync';
/** Face shapes by their ARKit names. */
export type Feeling=Readonly<Record<string,number>>;
const both=(o:Record<string,number>)=>Object.fromEntries(Object.entries(o).flatMap(([n,v])=>[[n+'Left',v],[n+'Right',v]]));
export const MOODS={
 happy:{...both({mouthSmile:1.8,cheekSquint:1.4,mouthDimple:.5,mouthUpperUp:.25,eyeSquint:.2}),browInnerUp:.35},
 worried:{browInnerUp:.9,...both({mouthFrown:.45,mouthStretch:.3,eyeWide:.15})},
 surprised:{browInnerUp:1,jawOpen:.15,...both({browOuterUp:1.3,eyeWide:1.1})},
 thoughtful:{mouthPucker:.3,browDownLeft:.6,browInnerUp:.3,browOuterUpRight:.7,...both({eyeSquint:.75,mouthPress:.4})},
 stern:{...both({browDown:1,eyeSquint:.35,mouthFrown:.35,noseSneer:.2})},
 sad:{browInnerUp:.8,mouthShrugLower:.25,...both({mouthFrown:.7,eyeLookDown:.4})},
} satisfies Record<string,Feeling>;
export type Mood=keyof typeof MOODS;
/** The friendly half smile that people talk with goes away under these. */
const GRAVE:Partial<Record<Mood,number>>={worried:0,sad:0,stern:0,thoughtful:.25,surprised:.35};
/** Only what is really said: what stands in brackets is done, not spoken. */
export const spoken=(text:string)=>text.replace(/\([^)]*\)/g,' ').trim();
/** What a face does at one moment of a line. */
export type Telling={/** Words are coming. */on:boolean;mouth:Mouth|null;feeling:Feeling|null;warmth:number};
/** Seconds that a feeling outlasts its words, and the least it stays. */
const AFTER=.5,LEAST=2.2;
/** Somebody being spoken to: after a moment, and then seldom, a small nod, the brows up, or both. Both are 0..1. */
const dip=(x:number)=>x<1?Math.sin(Math.PI*x):0;
export class Listening{
 private t=0;
 tick(dt:number,on:boolean){this.t=on?this.t+dt:0;const s=this.t-1.4;if(s<0)return{nod:0,brow:0};const n=Math.floor(s/4.6)%3,at=s%4.6;return{nod:n===2?0:dip(at/.8),brow:n===0?0:dip(at/1.2)}}
}

/** One line as it is said: the mouth moves as long as the words last, the feeling a moment longer. */
export class Saying{
 private said:Said=[];private long=0;private t=Infinity;private mood:Mood|null=null;
 start(text:string,mood:Mood|null=null){const s=speak(spoken(text));this.said=s.shapes;this.long=s.length;this.t=0;this.mood=mood}
 stop(){this.t=Infinity}
 /** Seconds the words take. */
 get length(){return this.long}
 get on(){return this.t<this.long}
 /** `close`: near enough to see a face; further off nothing is worked out. `calm`: whoever wants little motion gets a smaller mouth and brows that rest. */
 tick(dt:number,{close=true,calm=false,warmth=.8}:{close?:boolean;calm?:boolean;warmth?:number}={}):Telling{
  this.t+=dt;const t=this.t,on=t<this.long,felt=this.mood&&t<Math.max(LEAST,this.long+AFTER)?this.mood:null;
  if(!close)return{on,mouth:null,feeling:null,warmth};
  // At their full size the shapes look as if somebody called across a field; people beside each other open their mouths less.
  let mouth:Mouth|null=null,open=0;if(on){mouth=mouthAt(this.said,t);for(const n in mouth){const v=mouth[n as keyof Mouth]!*=calm?.45:.72;if(n!=='PP')open=Math.max(open,v)}}
  // Brows lift a little now and then with the words, as they do; pressed lips and a dropped jaw give way to the words.
  const lift=on&&!calm?Math.max(0,Math.sin(t*2.3)*Math.sin(t*.9+.6))*.16:0,out:Record<string,number>=felt?{...MOODS[felt]}:{};
  if(lift>.01)for(const n of['browInnerUp','browOuterUpLeft','browOuterUpRight'])out[n]=(out[n]??0)+lift;
  for(const n of['mouthPressLeft','mouthPressRight','jawOpen'])if(out[n])out[n]*=1-Math.min(1,open*2.2);
  return{on,mouth,feeling:felt||lift>.01?out:null,warmth:felt?warmth*(GRAVE[felt]??1):warmth};
 }
}
