// The regenerative plots: a field, an orchard, a food forest, a herb garden and a piece of ground being given back to
// native plants. Forty places to plant, each with its own soil, water, weeds and mulch, stepped one garden day at a time.
// A teaching model with invented rates: it measures nothing on the real land and promises no yield. Pure.
import {rains} from '../garden';
import {seasonOf,type Season} from '../climate';
import type {EarthWorld,Spot} from '../terrain';
import type {PlantKind} from './species';

export const PLOTS=['orchard','field','forest','herbs','restore'] as const;
export type PlotId=typeof PLOTS[number];
export type FarmSite=Omit<Spot,'pad'>&{id:PlotId;/** Null where the ground is left as it lies. */pad:number|null};
export const PLOT_NAMES:Record<PlotId,string>={orchard:'Orchard',field:'Contour field',forest:'Food forest',herbs:'Medicinal garden',restore:'Restoration ground'};
export const PLOT_NOTES:Record<PlotId,string>={
 orchard:'Fruit trees over a mulched, living floor.',
 field:'Eight strips laid across the slope. Change what grows in each, and leave none bare.',
 forest:'Trees, shrubs, herbs and vines that share one piece of ground.',
 herbs:'Garden herbs with a long history of use. Grown here to learn about plants: nothing here is medical advice.',
 restore:'Old farm weeds give way to native plants, chosen for this slope and its water.'};
/** Eight planting places in each plot, from its middle, metres. */
export const SPOTS:Record<PlotId,readonly{x:number;z:number}[]>={
 orchard:Array.from({length:8},(_,i)=>({x:-10.5+7*(i%4),z:i<4?-5:5})),
 field:Array.from({length:8},(_,i)=>({x:0,z:-10.5+3*i})),
 forest:Array.from({length:8},(_,i)=>({x:Math.round(Math.cos(i*Math.PI/4)*(i%2?8.4:6)*10)/10,z:Math.round(Math.sin(i*Math.PI/4)*(i%2?8.4:6)*10)/10})),
 herbs:Array.from({length:8},(_,i)=>({x:Math.round(Math.cos((i+.5)*Math.PI/4)*46)/10,z:Math.round(Math.sin((i+.5)*Math.PI/4)*46)/10})),
 restore:[[-8,-6],[0,-8],[8,-5],[-10,1],[-2,0],[6,2],[-5,8],[4,9]].map(([x,z])=>({x,z}))};
export const EACH=8,PLACES=PLOTS.length*EACH;
export const spotOf=(k:number)=>({plot:PLOTS[Math.floor(k/EACH)],i:k%EACH});

export type Crop={id:string;plot:PlotId;name:string;/** Garden days to full size in good conditions. */days:number;/** Moisture used on a summer day. */thirst:number;/** What it gives (+) or takes (−) from living soil a day. */feeds:number;/** Stays after the harvest. */lasts:boolean;baskets:number;/** Seasons it grows well in; others are slow. */grows:readonly Season[];/** Family, for rotation. */kin:string;colour:string;/** The wild plant it is drawn as, on the restoration ground. */wild?:PlantKind;why:string};
const ALL:readonly Season[]=['spring','summer','autumn','winter'],COOL:readonly Season[]=['autumn','winter','spring'],WARM:readonly Season[]=['spring','summer'];
const c=(id:string,plot:PlotId,name:string,days:number,thirst:number,feeds:number,lasts:boolean,baskets:number,grows:readonly Season[],kin:string,colour:string,why:string,wild?:PlantKind):Crop=>({id,plot,name,days,thirst,feeds,lasts,baskets,grows,kin,colour,why,...(wild?{wild}:{})});
export const CROPS:readonly Crop[]=[
 c('tangerine','orchard','Tangerine',14,.1,-.002,true,3,ALL,'citrus','#f08a1f','Citrus is the Ojai Valley’s best-known crop. Evergreen, with shallow roots that love mulch.'),
 c('olive','orchard','Olive',16,.045,0,true,2,ALL,'olive','#5b4a63','Made for dry summers. It asks for the least water of any tree here.'),
 c('fig','orchard','Fig',12,.07,0,true,3,['spring','summer','autumn'],'fig','#6b4a72','Deep roots find their own water once it is settled.'),
 c('apricot','orchard','Apricot',13,.08,-.001,true,3,['spring','summer'],'stone fruit','#f0a04a','Flowers early for the first bees, and rests in winter.'),
 c('barley','field','Barley and vetch',5,.05,.012,false,1,COOL,'grain','#cdb465','A winter cover: roots hold the soil through the rains and leave straw behind.'),
 c('fava','field','Fava beans',5,.06,.014,false,2,COOL,'bean','#6fa04c','Grows through the cool season and leaves nitrogen for the next crop.'),
 c('kale','field','Kale',4,.1,-.01,false,2,COOL,'cabbage','#5f8a6a','A steady leaf crop that wants living soil.'),
 c('squash-row','field','Squash',6,.13,-.012,false,3,WARM,'gourd','#e0a23a','Big leaves shade the ground, but it is hungry and thirsty.'),
 c('corn','field','Sweet corn',6,.14,-.015,false,3,WARM,'grain','#e6cf6a','Tall and hungry. Follow it with beans.'),
 c('elder','forest','Elderberry',9,.07,.004,true,2,ALL,'elder','#3d3560','A tall native shrub: birds take the berries it does not need.'),
 c('avocado','forest','Avocado',15,.13,0,true,3,ALL,'laurel','#3e5a2c','A high, dense roof. The thirstiest tree here, and it hates to dry out.'),
 c('guava','forest','Pineapple guava',10,.06,.002,true,2,ALL,'myrtle','#7f9a78','A middle layer that bears in autumn.'),
 c('comfrey','forest','Comfrey',4,.09,.012,true,1,ALL,'borage','#8a78c8','Deep roots and quick leaves, cut again and again for mulch.'),
 c('strawberry','forest','Strawberry',4,.08,.005,true,1,['spring','summer','autumn'],'rose','#d43c34','A living carpet at the bottom of the forest.'),
 c('rosemary','herbs','Rosemary',6,.03,.002,true,1,ALL,'mint','#7f8fd0','Evergreen, and hums with bees from late winter.'),
 c('lavender','herbs','Lavender',6,.03,.002,true,1,['spring','summer','autumn'],'mint','#8d7cc9','Wants sun, stony soil and dry feet.'),
 c('chamomile','herbs','Chamomile',3,.07,.003,false,1,['spring','autumn','winter'],'daisy','#f3ead0','A small daisy that seeds itself around.'),
 c('calendula','herbs','Calendula',3,.07,.003,false,1,['spring','autumn','winter'],'daisy','#f0932b','Bright flowers through the mild winter.'),
 c('lemon-balm','herbs','Lemon balm',4,.1,.003,true,1,['spring','summer','autumn'],'mint','#9cbf5a','Likes the shaded, damper side of the bed.'),
 c('n-oak','restore','Coast live oak',18,.03,.006,true,0,ALL,'oak','#5d7634','Planted from an acorn. Slow, and home to more kinds of life than any other plant here.','oak'),
 c('n-toyon','restore','Toyon',10,.03,.005,true,0,ALL,'rose','#c22a1c','Winter berries for birds, and cover all year.','toyon'),
 c('n-sage','restore','California sagebrush',7,.018,.004,true,0,COOL,'daisy','#a6b290','Sun and thin soil suit it. It rests in the dry months.','sage'),
 c('n-black-sage','restore','Black sage',7,.018,.004,true,0,COOL,'mint','#b7a5d6','One of the best nectar plants of the coast ranges.','black-sage'),
 c('n-buckwheat','restore','California buckwheat',7,.015,.004,true,0,ALL,'buckwheat','#a4552f','Flowers for months, when little else does.','buckwheat'),
 c('n-needlegrass','restore','Purple needlegrass',5,.02,.007,true,0,COOL,'grass','#a9b061','Roots go down far deeper than the leaves stand tall.','needlegrass'),
 c('n-mulefat','restore','Mulefat',6,.07,.004,true,0,ALL,'daisy','#8caa58','For the damp edge beside the drainage line.','mulefat'),
];
export const crop=(id:string)=>CROPS.find(q=>q.id===id)!;
export const cropsOf=(p:PlotId)=>CROPS.filter(q=>q.plot===p);

/** Everything 0 to 1. `last`: the family that grew here before. */
export type Patch={crop:string|null;growth:number;water:number;life:number;weeds:number;mulch:number;last:string};
export type Farm={day:number;patches:Patch[];/** Watering cans in the rain tank. */tank:number;baskets:number;/** Kinds of native plant ever settled here. */settled:string[]};
export const TANK=24;
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
/** Tired ground, as farms are often found: the restoration ground is the weediest. A few trees are already in. */
export const freshPatches=():Patch[]=>Array.from({length:PLACES},(_,k)=>{const{plot,i}=spotOf(k),start:Partial<Record<PlotId,readonly(string|null)[]>>={orchard:['tangerine','olive',null,'fig','apricot',null,'tangerine',null],field:['barley',null,'fava',null,'kale',null,'barley',null],forest:['elder',null,'comfrey',null,'guava',null,null,null],herbs:['rosemary','calendula',null,'lavender',null,'chamomile',null,null],restore:[null,'n-toyon',null,null,'n-sage',null,null,null]},q=start[plot]![i];
 return{crop:q,growth:q?plot==='orchard'?.75:plot==='restore'?.35:.55:0,water:.45,life:plot==='restore'?.2:.35,weeds:plot==='restore'?(q?.3:.85):q?.12:.3,mulch:q&&plot!=='restore'?.3:0,last:''}});
export const freshFarm=(day=1):Farm=>({day,patches:freshPatches(),tank:14,baskets:0,settled:[]});

const HEAT:Record<Season,number>={spring:.75,summer:1,autumn:.7,winter:.35},WET:Record<Season,number>={spring:.34,summer:.1,autumn:.3,winter:.45};
/** How well a plant's water suits it: too dry stops growth, and dry-country plants dislike sodden ground. */
export const waterFit=(q:Crop,water:number)=>clamp(water/(.12+q.thirst*2.2))*(q.thirst<.05&&water>.8?.6:1);
/** `suit`: how well a native fits the ground of the restoration plot (ecology.ts), 1 elsewhere. */
export type Suit=(crop:string,i:number)=>number;
const fits:Suit=()=>1;
export const settled=(p:Patch)=>Boolean(p.crop&&crop(p.crop).wild&&p.growth>=1);
/** One garden day for one patch. */
export function dayOn(p:Patch,plot:PlotId,i:number,day:number,suit:Suit=fits):Patch{
 const s=seasonOf(day),q=p.crop?crop(p.crop):null,cover=clamp((q?p.growth*.7:0)+p.mulch*.8+p.weeds*.5);
 // Rain soaks in better where the soil is alive and covered; the rest runs off.
 const rain=rains(day)?WET[s]*(.45+.55*p.life)*(.6+.4*cover):0;
 const used=HEAT[s]*(.035*(1-.65*p.mulch)*(1-.4*cover)+(q?q.thirst*(.35+.65*p.growth):0)*(settled(p)?.35:1)+.03*p.weeds),water=clamp(p.water+rain-used);
 let growth=p.growth;if(q&&growth<1)growth=clamp(growth+waterFit(q,p.water)*(.45+.55*p.life)*(1-.65*p.weeds)*(q.grows.includes(s)?1:.35)*(p.last&&p.last===q.kin&&!q.lasts?.7:1)*suit(q.id,i)/q.days);
 // An annual left dry wilts; trees and natives wait.
 if(q&&!q.lasts&&p.water<.05)growth=Math.max(0,growth-.05);
 const weeds=clamp(p.weeds+(.035+.05*p.water)*(1-.85*p.mulch)*(1-(q?.75*p.growth:0))*(p.weeds+.12)-(settled(p)?.05:0)),bare=cover<.25?-.008:0;
 return{...p,growth,water,weeds,life:clamp(p.life+.012*p.mulch+(q?.004*p.growth+q.feeds:0)+bare),mulch:clamp(p.mulch-.03)};
}
export function stepFarm(f:Farm,to:number,suit:Suit=fits):Farm{
 if(to<=f.day)return f;let{patches,tank,settled:kinds}=f;
 // A long absence is brought up to date without counting years.
 for(let d=Math.max(f.day,to-120);d<to;d++){patches=patches.map((p,k)=>{const{plot,i}=spotOf(k);return dayOn(p,plot,i,d,suit)});tank=Math.min(TANK,tank+(rains(d)?Math.round(WET[seasonOf(d)]*22):1))}
 for(const p of patches)if(settled(p)&&!kinds.includes(p.crop!))kinds=[...kinds,p.crop!];
 return{...f,day:to,patches,tank,settled:kinds};
}

export type Act='clear'|'plant'|'water'|'mulch'|'harvest'|'remove';
export const ACT_NAMES:Record<Act,string>={clear:'Pull weeds',plant:'Plant',water:'Water',mulch:'Mulch',harvest:'Harvest',remove:'Take out'};
export const ripePatch=(p:Patch)=>Boolean(p.crop&&p.growth>=1&&crop(p.crop).baskets);
/** The most useful thing to do at a patch, or null when it needs nothing. */
export function suggestAct(p:Patch,tank=1):Act|null{
 if(ripePatch(p))return'harvest';if(p.weeds>.45)return'clear';if(!p.crop)return'plant';
 if(p.water<.3&&tank>0&&!settled(p))return'water';if(p.mulch<.25&&!settled(p))return'mulch';if(p.weeds>.2)return'clear';if(p.water<.6&&tank>0&&!settled(p))return'water';return null;
}
/** What one act does to one patch. The same rule runs for a player alone and for people sharing a farm. */
export function workPatch(p:Patch,plot:PlotId,act:Act,pick:string|null):{ok:boolean;text:string;patch:Patch;baskets:number}{
 const no=(text:string)=>({ok:false,text,patch:p,baskets:0}),yes=(text:string,patch:Patch,baskets=0)=>({ok:true,text,patch,baskets});
 if(act==='clear')return p.weeds<.06?no('No weeds to pull here.'):yes(plot==='restore'?'Weeds cleared before they set seed. Cover the ground soon: bare soil washes away.':'Weeds pulled and left on top as mulch.',{...p,weeds:0,mulch:clamp(p.mulch+p.weeds*.25)});
 if(act==='mulch')return p.mulch>.8?no('This is well covered already.'):yes('Mulched. It shades the soil, feeds it slowly and keeps water in.',{...p,mulch:clamp(p.mulch+.5)});
 if(act==='water')return p.water>.92?no('The soil is wet already.'):yes('Watered at the roots.',{...p,water:clamp(p.water+.4)});
 if(act==='plant'){const q=CROPS.find(v=>v.id===pick&&v.plot===plot);if(!q)return no('Choose what to plant.');if(p.crop)return no(crop(p.crop).name+' grows here already.');if(p.weeds>.5)return no('Pull the weeds first: they would take the light and water.');
  return yes(q.name+' planted. '+q.why+(p.last&&p.last===q.kin&&!q.lasts?' The same family grew here last, so it will be slower.':''),{...p,crop:q.id,growth:.04,water:clamp(p.water+.1)})}
 if(!p.crop)return no('Nothing grows here yet.');const q=crop(p.crop);
 if(act==='remove')return yes(q.name+' taken out and left as mulch.',{...p,crop:null,growth:0,last:q.kin,mulch:clamp(p.mulch+.2)});
 if(!q.baskets)return no('This is not for harvest. It is for the land.');if(p.growth<1)return no(q.name+' is '+Math.round(p.growth*100)+'% grown.');
 return yes(q.name+' harvested: '+q.baskets+(q.baskets===1?' basket.':' baskets.')+(q.lasts?' It will bear again.':' The roots stay in the soil.'),q.lasts?{...p,growth:.62}:{...p,crop:null,growth:0,last:q.kin,mulch:clamp(p.mulch+.15)},q.baskets);
}
export function workFarm(f:Farm,k:number,act:Act,pick:string|null):{farm:Farm;ok:boolean;text:string}{
 if(!Number.isInteger(k)||k<0||k>=PLACES)return{farm:f,ok:false,text:'Nothing here.'};
 if(act==='water'&&f.tank<1)return{farm:f,ok:false,text:'The rain tank is empty. It fills when it rains, and slowly between.'};
 const r=workPatch(f.patches[k],spotOf(k).plot,act,pick);if(!r.ok)return{farm:f,ok:false,text:r.text};
 return{ok:true,text:r.text,farm:{...f,patches:f.patches.map((p,i)=>i===k?r.patch:p),tank:f.tank-(act==='water'?1:0),baskets:Math.min(999,f.baskets+r.baskets)}};
}
export const patchLine=(p:Patch)=>[p.crop?crop(p.crop).name+' '+Math.round(p.growth*100)+'%':'Empty','soil '+(p.water<.2?'dry':p.water<.55?'moist':'wet'),p.life<.3?'tired':p.life<.6?'recovering':'alive',...(p.weeds>.25?['weedy']:[]),...(p.mulch>.25?['mulched']:[])].join(' · ');
/** Plot by plot, 0 to 1, for the panel. */
export function plotState(patches:readonly Patch[],id:PlotId){
 const l=patches.slice(PLOTS.indexOf(id)*EACH,(PLOTS.indexOf(id)+1)*EACH),mean=(f:(p:Patch)=>number)=>l.reduce((a,p)=>a+f(p),0)/l.length;
 return{planted:l.filter(p=>p.crop).length,life:mean(p=>p.life),water:mean(p=>p.water),cover:mean(p=>clamp((p.crop?p.growth*.7:0)+p.mulch*.8+p.weeds*.3)),weeds:mean(p=>p.weeds),grown:mean(p=>p.crop?p.growth:0),kinds:new Set(l.map(p=>p.crop).filter(Boolean)).size};
}

/** The patch within reach of a point, or null. */
export function patchAt(sites:readonly FarmSite[]|undefined,at:{x:number;z:number},yaw:number):number|null{
 const s=sites?.find(q=>Math.hypot(at.x-q.x,at.z-q.z)<q.r+3);if(!s)return null;
 const x=at.x-s.x+Math.sin(yaw)*.7,z=at.z-s.z+Math.cos(yaw)*.7;let best=-1,d=1e9;
 SPOTS[s.id].forEach((p,i)=>{const v=s.id==='field'?Math.hypot(Math.max(0,Math.abs(x-p.x)-9),z-p.z):Math.hypot(x-p.x,z-p.z);if(v<d){d=v;best=i}});
 return d<(s.id==='orchard'?3:s.id==='restore'?3.4:s.id==='field'?1.6:2.6)?PLOTS.indexOf(s.id)*EACH+best:null;
}
/** Half the size of a bed, along and across, in metres. */
const BED:Record<PlotId,readonly[number,number]>={orchard:[2.2,2.2],field:[9.9,1],forest:[2,2],herbs:[1.8,1.8],restore:[0,0]};
/** Whether a place is on dug ground, where no wild grass stands. */
export const onBed=(w:Pick<EarthWorld,'farm'>,x:number,z:number)=>(w.farm??[]).some(s=>Math.abs(x-s.x)<s.r+2&&Math.abs(z-s.z)<s.r+2&&SPOTS[s.id].some(o=>{const a=Math.abs(x-s.x-o.x),b=Math.abs(z-s.z-o.z),[p,q]=BED[s.id];return s.id==='field'?a<p&&b<q:Math.hypot(a,b)<p}));
export const farmSite=(w:Pick<EarthWorld,'farm'>,id:PlotId)=>w.farm?.find(q=>q.id===id);

// ---- Saving and sharing: small whole numbers, checked on the way in. ----
type Six=[number,number,number,number,number,number,number];
const kins=[...new Set(CROPS.map(q=>q.kin))];
export const packPatch=(p:Patch):Six=>[p.crop?CROPS.findIndex(q=>q.id===p.crop):-1,Math.round(p.growth*1000),Math.round(p.water*1000),Math.round(p.life*1000),Math.round(p.weeds*1000),Math.round(p.mulch*1000),kins.indexOf(p.last)];
/** Null unless every number is in range and the crop belongs to this plot. */
export function openPatch(v:unknown,k:number):Patch|null{
 if(!Array.isArray(v)||v.length!==7||!v.every(n=>Number.isInteger(n)))return null;const[a,g,w,l,e,m,b]=v as Six;
 if(a<-1||a>=CROPS.length||[g,w,l,e,m].some(n=>n<0||n>1000)||b<-1||b>=kins.length||(a>=0&&CROPS[a].plot!==spotOf(k).plot))return null;
 return{crop:a<0?null:CROPS[a].id,growth:a<0?0:g/1000,water:w/1000,life:l/1000,weeds:e/1000,mulch:m/1000,last:b<0?'':kins[b]};
}
export const packFarm=(f:Farm)=>({day:f.day,tank:f.tank,baskets:f.baskets,settled:f.settled,p:f.patches.map(packPatch)});
export function openFarm(v:unknown,day:number):Farm{
 const o=v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:null;if(!o||!Array.isArray(o.p)||o.p.length!==PLACES)return freshFarm(day);
 const fresh=freshPatches(),n=(q:unknown,hi:number,or:number)=>typeof q==='number'&&Number.isFinite(q)?Math.floor(clamp(q,0,hi)):or;
 return{day:Math.max(1,Math.min(day,n(o.day,99999,day)||day)),tank:n(o.tank,TANK,14),baskets:n(o.baskets,999,0),settled:Array.isArray(o.settled)?[...new Set(o.settled.filter((s):s is string=>typeof s==='string'&&CROPS.some(q=>q.id===s&&q.wild)))]:[],patches:o.p.map((q,k)=>openPatch(q,k)??fresh[k])};
}
