// A robed figure drawn without a skeleton (Skysea, the Infinite Dream) doing what its cloth can show: sitting down to meditate, the
// breathing practices that need no hands, a bow. And the ways of moving that lean, sway, weight and the length of a step can tell.
// Everything else is left out of the lists of those worlds, and the menu says why.
import {BREATHS,breathAt,MANNERS,TABLE,type Breath,type Manner,type Mover} from '../movement/index.mjs';
import {doing,sayWord,stopAct} from './doing';
import {readWay,WAYS} from './ways';

const HANDS=new Set(['nose','ears','rise']);
export const ROBE_ACTS:readonly string[]=['meditate','formal_bow',...BREATHS.filter((b:Breath)=>b.base==='meditate'&&!HANDS.has(b.hands)).map((b:Breath)=>'breath-'+b.id)];
/** legs: false for a figure whose robe reaches the ground. */
export const robeWays=(legs:boolean)=>WAYS.filter(w=>w.id==='normal'||MANNERS[w.id]&&(legs||!MANNERS[w.id].feet)).map(w=>w.id);
export const mannerNow=(legs:boolean)=>{const id=readWay(),m=MANNERS[id];return m&&(legs||!m.feet)?m:null};
/** The pace that goes with it, for mover.table. */
export function paceTable(m:Manner|null):Mover['table']{if(!m?.walk)return undefined;let t=tables.get(m);if(!t)tables.set(m,t={...TABLE,walk:TABLE.walk*m.walk,run:TABLE.run*(1+(m.walk-1)*.4)});return t}
const tables=new Map<Manner,Mover['table']>();
export class RobeActor{
 /** How far down it sits, how full belly and chest are, how deep it bows: 0 to 1. */
 sit=0;breath=0;bow=0;private seen=0;private t=0;
 step(m:Pick<Mover,'mode'|'want'|'speed'|'crouch'>,dt:number,free=true):this{
  let d=doing(),sit=0,breath=0,bow=0;
  if(d&&(!free||m.mode!=='ground'||m.want>0||!!m.crouch||m.speed>.3)){stopAct();d=null}
  if(d){if(d.n!==this.seen){this.seen=d.n;this.t=0}this.t+=dt;
   if(d.act.breath){const b=BREATHS.find((x:Breath)=>x.id===d!.act.breath),now=b&&breathAt(b,this.t);sit=1;if(now){breath=now.belly*.55+now.chest*.45;bow=now.lean*.5;sayWord(now.word)}}
   else if(d.act.id==='meditate'){sit=1;breath=(1-Math.cos(this.t*.9))/2*.5}
   else if(d.act.id==='formal_bow'){bow=this.t<1.9?1:0;if(this.t>3.2)stopAct()}
   else stopAct()}
  const k=(rate:number)=>1-Math.exp(-rate*dt);this.sit+=(sit-this.sit)*k(4.5);this.breath+=(breath-this.breath)*k(9);this.bow+=(bow-this.bow)*k(4);if(this.sit<.002&&!sit)this.sit=0;return this;
 }
}
