// What the first Sanctuary kept, kept on here: the orchard that is grown in six steps through the city, the four districts and the four
// gates that are found by walking there. The same ids and the same records, so nobody begins again. Plain functions, no picture.
import {addOnce,campaignKey,courtyardGates,readCampaign,updateCampaign,villageDistricts} from '../../game/sanctuary-campaign';
import {readStewardship,writeStewardship} from '../sanctuary/stewardship-progress';
import {OWN,spotOf,type P2} from './plan';
export type Step={district:string;action:string;icon:string;act:string;tool?:string;at:P2;line:string};
/** Where each of the first Sanctuary's six steps is done now. The words on the button are the old ones. */
export const STEPS:readonly Step[]=[
 {district:'homesteads',action:'Collect a seed',icon:'leaf',act:'act-pick-up',at:{x:61.8,z:12.2},line:'A seed from the gardens of Cedar Lane.'},
 {district:'market',action:'Pick up compost',icon:'leaf',act:'act-pick-low',at:{x:-7.8,z:38.6},line:'Good dark compost, a gift from the market.'},
 {district:'workshops',action:'Borrow a watering can',icon:'water',act:'act-pick-up',at:{x:-27.4,z:24.6},line:'The can comes back when you are done, they say.'},
 {district:'orchard',action:'Prepare the soil',icon:'leaf',act:'act-dig',tool:'shovel',at:{x:OWN.x,z:OWN.z+1.35},line:'The ground is loose now, and warm.'},
 {district:'orchard',action:'Plant the seed',icon:'leaf',act:'act-plant-flower',tool:'seedling',at:{x:OWN.x,z:OWN.z+1.35},line:'It sits in its place. Now the last thing it needs.'},
 {district:'orchard',action:'Water the seed',icon:'water',act:'farm-watering',tool:'can',at:{x:OWN.x,z:OWN.z+1.35},line:'Your tree is planted and watered. It will take its time.'},
];
/** The places that count for the old lists: four districts, and the four gates of the courtyard at their houses here. */
export const FOUND:readonly {spot:string;kind:'districts'|'gates';id:string}[]=[...villageDistricts.map(id=>({spot:id as string,kind:'districts' as const,id:id as string})),{spot:'soil',kind:'gates',id:'living-gardens'},{spot:'water',kind:'gates',id:'water-temple'},{spot:'wisdom',kind:'gates',id:'wisdom-temple'},{spot:'circle',kind:'gates',id:'community-circle'}];
export class Steward{
 done:number;districts:string[];gates:string[];/** Followed: the compass leads to the next step. */on=false;private key:string;
 constructor(private scope:string){this.key=campaignKey(scope);this.done=this.read();const j=readCampaign(this.key).journey;this.districts=[...j.districts];this.gates=[...j.gates]}
 private read(){try{return readStewardship(localStorage,this.scope,STEPS.length)}catch{return 0}}
 get next():Step|null{return STEPS[this.done]??null}
 /** One step done, in the old record. */
 step(){if(this.done>=STEPS.length)return;this.done++;try{writeStewardship(localStorage,this.scope,this.done)}catch{/* lasts for this visit */}if(this.done>=STEPS.length)this.on=false}
 /** Somebody came here on foot: the name of what is found for the first time. */
 visit(p:P2):string|null{for(const f of FOUND){const s=spotOf(f.spot);if(!s||this[f.kind].includes(f.id)||Math.hypot(s.x-p.x,s.z-p.z)>s.r+2.5&&Math.hypot(s.at.x-p.x,s.at.z-p.z)>2.5)continue;this[f.kind]=[...this[f.kind],f.id];const known=f.kind==='districts'?villageDistricts:courtyardGates;updateCampaign(this.key,c=>({...c,journey:{...c.journey,[f.kind]:addOnce(c.journey[f.kind] as string[],f.id as (typeof known)[number])}}));return s.name}return null}
}
