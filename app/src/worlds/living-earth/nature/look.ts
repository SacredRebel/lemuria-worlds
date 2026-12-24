// What the season does to every kind of plant, as uniforms that glide from one season to the next. The near plants and the
// far crowns read the same values, so a wood turns colour at one moment at every distance.
import {Color,Vector4,type IUniform} from 'three';
import {SEASONS,type Season} from '../climate';
import {PLANTS,SORT,SPECIES_OF,type PlantKind} from './species';
export type Look={/** Multiplies the leaf colour. */tint:IUniform<Color>;/** Share of leaves held. */full:IUniform<number>;/** Flowers or fruit. */show:IUniform<Color>;much:IUniform<number>};
export type Looks={of:Record<PlantKind,Look>;/** The same for the far crowns: leaf colour and share held, then flower colour and amount, by SORT. */far:IUniform<Vector4[]>;farShow:IUniform<Vector4[]>};
const at=(k:PlantKind,s:Season)=>{const p=SPECIES_OF[k],i=SEASONS.indexOf(s);return{tint:p.tint[i],full:p.full[i],show:p.show?.colour[i]??'#ffffff',much:p.show?.much[i]??0}};
const MID=Object.fromEntries(PLANTS.map(k=>{const[a,b]=SPECIES_OF[k].leaf;return[k,new Color(a).lerp(new Color(b),.5)]})) as Record<PlantKind,Color>;
function share(l:Looks){for(const k of PLANTS){const q=l.of[k],c=MID[k],i=SORT[k];l.far.value[i].set(c.r*q.tint.value.r,c.g*q.tint.value.g,c.b*q.tint.value.b,q.full.value);l.farShow.value[i].set(q.show.value.r,q.show.value.g,q.show.value.b,q.much.value)}}
export function newLooks(s:Season):Looks{
 const of=Object.fromEntries(PLANTS.map(k=>{const a=at(k,s);return[k,{tint:{value:new Color(...a.tint)},full:{value:a.full},show:{value:new Color(a.show)},much:{value:a.much}}]})) as Record<PlantKind,Look>;
 const l={of,far:{value:PLANTS.map(()=>new Vector4())},farShow:{value:PLANTS.map(()=>new Vector4())}};share(l);return l;
}
const goal=new Color();
/** `k`, 0 to 1, is how far to glide this frame. */
export function stepLooks(l:Looks,s:Season,k:number){for(const p of PLANTS){const q=l.of[p],a=at(p,s);q.tint.value.lerp(goal.setRGB(...a.tint),k);q.show.value.lerp(goal.set(a.show),k);q.full.value+=(a.full-q.full.value)*k;q.much.value+=(a.much-q.much.value)*k}share(l)}
