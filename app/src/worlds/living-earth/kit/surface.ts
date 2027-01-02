// What is under a foot, for its sound. The same rules paint the ground (Land.tsx `tint`), so ears and eyes agree.
import {depthAt,toShore} from '../water';
import {padWeight,type Ground} from '../terrain';
import {countryAt,patch,siteOf,type Channels} from '../scatter';
import type {Biome,Site} from '../nature/ecology';
export type Surface='grass'|'earth'|'leaves'|'gravel'|'rock'|'wood'|'water';
export type Under=Pick<Ground,'height'|'pads'|'slope'>&{world:Ground['world']};
/** `y` is the height of the sole. Anything well above the land is a floor, a deck or a stair. */
export function surfaceAt(g:Ground,c:Channels|null,x:number,y:number,z:number):Surface{
 const deck=g.ways.deck(x,z);if(deck!==null&&y>deck-.3)return'wood';if(depthAt(g,x,z)>.03)return'water';const h=g.height(x,z);if(y-h>.12)return'wood';
 let pad=0;for(const p of g.pads)if(!p.green&&Math.abs(p.x-x)<45&&Math.abs(p.z-z)<45)pad=Math.max(pad,padWeight(p,x,z));if(pad>.5||g.ways.edge(x,z)<0)return'gravel';
 const s=g.slope(x,z);if(Math.hypot(s.x,s.z)>.95)return'rock';if(toShore(g,x,z,4)<2.4)return'earth';
 if(c){const k:Record<Biome,number>=countryAt(siteOf(g,c,x,z) as Site,x,z);if(k.rock>.5)return'rock';if((k.oak+k.riparian)*(.6+.4*patch(x,z,14,31))>.55)return'leaves';if(k.scrub>.55)return'earth'}
 return patch(x,z,46,2)>.86?'earth':'grass';
}
