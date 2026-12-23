// What can truthfully be said about a building on the land, from the bundled register and the land file. One place, so the
// tabletop, its list and the card in the headset never disagree.
import {REGISTER,type Model} from '../library/library';
import type {Placed} from '../living-earth/terrain';

const byModel=new Map<string,Model>(REGISTER.models.map(m=>[m.id,m]));
export const modelOf=(b:Pick<Placed,'model'>):Model|null=>byModel.get(b.model)??null;
/** Height for drawing and pointing, in metres. One storey where the register has none. */
export const heightOf=(b:Pick<Placed,'model'>)=>{const h=modelOf(b)?.size[2];return typeof h==='number'&&h>0?h:4};
const m=(n:number)=>String(Math.round(n*10)/10);
export const STANDING='Concept for the Black Mountain Ranch proposal. Not surveyed, permitted or built.';
export function facts(b:Placed){
 const r=modelOf(b);
 return{name:b.name,district:b.district,size:m(b.w)+' × '+m(b.d)+' m, '+m(heightOf(b))+' m high',
  position:b.basis==='recorded'?'Position from the proposal’s map record':'Position is our own candidate, awaiting approval',
  levels:r?.levels??null,rooms:r?.rooms??[],materials:r?.materials??[],idea:r?.idea??null};
}
