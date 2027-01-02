// What one can do at a spot of the city, and only there: the practice bed in the garden, the quiet roof, the Crystal Temple.
// A new spot is one more entry; the bar that shows it is the same in every world (place-acts/place-acts.mjs).
import {startAct} from '../../avatar-pack/doing';
import type {Place,PlaceAct} from '../../place-acts/place-acts.mjs';
import type {Play} from './City';
import {MARKET,TEMPLE} from './plan';
/** One of the quiet activities everybody can do anywhere from the menu, offered where it belongs. */
const still=(play:Play,id:string,icon:string,word:string):PlaceAct=>({id,icon,word,run:()=>{play.way=[];play.goal='';startAct(id)}});
export function placeHere(play:Play):Place|null{
 const life=play.life,m=play.mover;if(!life||play.since<0||life.mounts.on)return null;
 const bed=life.garden.place;if(bed)return{...bed,acts:bed.acts.map(a=>({...a,run:()=>{play.way=[];a.run()}}))};
 if(life.busy)return null;
 if(Math.hypot(m.x-MARKET.x,m.z-MARKET.z)<MARKET.r&&Math.abs(m.y-MARKET.floor)<.8)return{id:'city-roof',name:'The quiet roof',line:'A quiet place: sit and breathe with the others',acts:[still(play,'breath-ocean','breath','Breathe'),still(play,'meditate','sit','Meditate')]};
 if(Math.hypot(m.x,m.z)<4.4&&Math.abs(m.y-TEMPLE.y)<.8)return{id:'city-temple',name:'The Crystal Temple',line:'The middle of the city: a good place to be still',acts:[still(play,'meditate','sit','Meditate')]};
 return null;
}
