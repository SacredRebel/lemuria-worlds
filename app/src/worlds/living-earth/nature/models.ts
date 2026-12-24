// Three small models to play with in the field lab: a year of water, a year of sunlight, and twenty years of a piece of
// land. Every number that goes in is listed with where it comes from; most of the energy and life numbers are assumptions
// and say so. They teach how things join up. They measure, predict and verify nothing about the real land. Pure.
import {daylight,sunAt,type Season} from '../climate';

export type Basis='published'|'derived'|'assumed';
export type Assumption={id:string;label:string;value:string;basis:Basis;from:string};
export const LAB_NOTE='Simulation for learning. It uses published curves, one public rain gauge and round assumptions, all listed below. It is not a survey, a design or a forecast, and nothing here is a measured or verified result on the real land.';
export const MONTHS=['Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep'] as const;
const TR55='USDA NRCS Technical Release 55 (1986), tables 2-2a to 2-2d',GAUGE='Ventura County gauge 065, Upper Ojai Summit';
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),sum=(l:readonly number[])=>l.reduce((a,b)=>a+b,0);

// ---- Water ----
export type Year='dry'|'usual'|'wet';
/** Inches a year at the gauge: its driest and wettest on record, and the usual year. */
export const RAIN_YEARS:Record<Year,{label:string;inches:number}>={dry:{label:'Driest on record (2002)',inches:7.83},usual:{label:'A usual year',inches:23.9},wet:{label:'Wettest on record (2005)',inches:64.3}};
/** Share of the year's rain, and how many storms bring it. The Mediterranean pattern is well known; these shares are ours. */
const SHARE=[.04,.1,.16,.21,.21,.16,.07,.03,.005,.002,.003,.01],STORMS=[1,2,3,4,4,3,2,1,1,1,1,1];
/** Reference water use of short grass, mm a month: round figures for inland southern California. */
export const ETO=[95,62,48,52,62,95,122,145,162,180,170,130];
export type Soil='A'|'B'|'C'|'D';
export const SOIL_GROUPS:Record<Soil,string>={A:'Sandy, very open',B:'Loam',C:'Clay loam',D:'Clay or thin soil over rock'};
/** Runoff curve numbers for soil groups A to D, and how much of `ETO` the cover uses. */
export const COVERS={
 bare:{label:'Bare soil',curve:[77,86,91,94],uses:.3},
 rows:{label:'Bare row crops',curve:[72,81,88,91],uses:.7},
 contour:{label:'Contour rows with mulch',curve:[64,74,81,85],uses:.7},
 grazed:{label:'Worn grassland',curve:[68,79,86,89],uses:.55},
 grass:{label:'Healthy grassland',curve:[39,61,74,80],uses:.6},
 orchard:{label:'Orchard over grass',curve:[32,58,72,79],uses:.75},
 brush:{label:'Healthy brush',curve:[30,48,65,73],uses:.5},
 woods:{label:'Healthy woodland',curve:[30,55,70,77],uses:.65},
} as const satisfies Record<string,{label:string;curve:readonly[number,number,number,number];uses:number}>;
export type Cover=keyof typeof COVERS;
export const curveOf=(c:Cover,s:Soil)=>COVERS[c].curve['ABCD'.indexOf(s)];
/** Runoff from one storm, mm (TR-55, with the initial loss at a fifth of the storage). */
export function runoff(rain:number,curve:number){const s=25400/curve-254,p=rain-.2*s;return p<=0?0:p*p/(p+s)}
export type WaterIn={year:Year;cover:Cover;soil:Soil;/** Square metres of roof. */roof:number;/** Cubic metres. */tank:number;/** Square metres of watered beds. */beds:number;mulch:boolean};
/** Millimetres of water the root zone holds for plants. */
const HOLDS:Record<Soil,number>={A:60,B:140,C:150,D:90};
export type WaterMonth={month:string;rain:number;runs:number;soaks:number;plants:number;deep:number;tank:number;need:number;met:number};
export function waterYear(q:WaterIn){
 const total=RAIN_YEARS[q.year].inches*25.4,curve=curveOf(q.cover,q.soil),use=COVERS[q.cover].uses,most=HOLDS[q.soil];let soil=most*.15,tank=0,caught=0,spilled=0;const months:WaterMonth[]=[];
 // Two turns of the year, keeping the second, so the start does not matter.
 for(let k=0;k<24;k++){const i=k%12;if(k===12){caught=0;spilled=0}
  const rain=total*SHARE[i],storm=rain/STORMS[i],runs=runoff(storm,curve)*STORMS[i],soaks=rain-runs;
  // Plants take less as the soil dries.
  soil+=soaks;const deep=Math.max(0,soil-most);soil-=deep;const plants=Math.min(soil,ETO[i]*use*clamp(soil/(most*.5)));soil-=plants;
  const into=rain*q.roof*.85/1000;tank+=into;caught+=into;const over=Math.max(0,tank-q.tank);tank-=over;spilled+=over;
  const need=Math.max(0,(ETO[i]*.8*(q.mulch?.75:1)-rain*.7)*q.beds/1000),met=Math.min(tank,need);tank-=met;
  if(k>=12)months.push({month:MONTHS[i],rain,runs,soaks,plants,deep,tank,need,met})}
 const of=(f:(m:WaterMonth)=>number)=>sum(months.map(f)),need=of(m=>m.need);
 return{months,rain:total,runs:of(m=>m.runs),soaks:of(m=>m.soaks),plants:of(m=>m.plants),deep:of(m=>m.deep),caught,spilled,need,met:of(m=>m.met),covered:need?of(m=>m.met)/need:1,curve};
}
export const waterAssumptions=(q:WaterIn):Assumption[]=>[
 {id:'rain',label:'Rain in the year',value:RAIN_YEARS[q.year].inches+' in ('+Math.round(RAIN_YEARS[q.year].inches*25.4)+' mm)',basis:q.year==='usual'?'derived':'published',from:GAUGE+(q.year==='usual'?', from its published share-of-normal figures':'')},
 {id:'curve',label:'Runoff curve number',value:String(curveOf(q.cover,q.soil)),basis:'published',from:TR55},
 {id:'soil',label:'Soil group',value:q.soil+' ('+SOIL_GROUPS[q.soil].toLowerCase()+')',basis:'assumed',from:'Your choice. No soil test was made on this land'},
 {id:'storms',label:'When the rain falls, and in how many storms',value:STORMS.reduce((a,b)=>a+b,0)+' equal storms, most from December to March',basis:'assumed',from:'A round picture of a Mediterranean winter'},
 {id:'eto',label:'Water plants could use',value:sum(ETO)+' mm a year',basis:'assumed',from:'Round monthly figures for inland southern California, not a station record'},
 {id:'holds',label:'Water the root zone holds',value:HOLDS[q.soil]+' mm',basis:'assumed',from:'A typical value for the soil group'},
 {id:'roof',label:'Rain a roof delivers to a tank',value:'85%',basis:'assumed',from:'A common rule of thumb'},
 {id:'beds',label:'Water saved by mulch on the beds',value:q.mulch?'25%':'none, bare beds',basis:'assumed',from:'A cautious round figure'}];

// ---- Energy ----
export type EnergyIn={/** Kilowatts of panels. */panels:number;/** Kilowatt-hours of battery. */battery:number;homes:number;/** Kilowatt-hours a home a day. */use:number};
const PER_KW=1900,NIGHT=.6,KEEPS=.9;
const SEASON_OF:readonly Season[]=['autumn','autumn','winter','winter','winter','spring','spring','spring','summer','summer','summer','autumn'];
/** Clear-sky light on a day of each season, from the same sun the game draws. */
const LIGHT:Record<Season,number>=Object.fromEntries((['spring','summer','autumn','winter'] as const).map(s=>[s,sum(Array.from({length:96},(_,i)=>Math.max(0,sunAt(i/4,s).y)*daylight(i/4,s)))])) as Record<Season,number>;
/** Winter storms hide more of the sun. */
const CLEAR:Record<Season,number>={spring:.86,summer:.93,autumn:.88,winter:.74};
export function energyYear(q:EnergyIn){
 const weigh=SEASON_OF.map(s=>(LIGHT[s]*.55+LIGHT.spring*.45)*CLEAR[s]),all=sum(weigh);// panels are tilted, which evens the seasons out
 const months=MONTHS.map((month,i)=>{const made=q.panels*PER_KW*weigh[i]/all/30.4,need=q.homes*q.use,day=need*(1-NIGHT),direct=Math.min(made,day),stored=Math.min(q.battery,made-direct),night=Math.min(need-direct,stored*KEEPS);return{month,made,need,direct,night,bought:need-direct-night,spare:made-direct-night/KEEPS}});
 const of=(f:(m:typeof months[number])=>number)=>sum(months.map(f))*30.4;const need=of(m=>m.need);
 return{months,made:of(m=>m.made),need,own:need?of(m=>m.direct+m.night)/need:1,bought:of(m=>m.bought),spare:of(m=>m.spare)};
}
export const energyAssumptions=(q:EnergyIn):Assumption[]=>[
 {id:'yield',label:'Energy from each kilowatt of panels',value:PER_KW+' kWh a year',basis:'assumed',from:'A round figure for sunny southern California. No site study was made'},
 {id:'path',label:'How the seasons share it',value:'From the height of the sun at this latitude, less cloud in winter',basis:'derived',from:'The same sun the game draws. The cloud share is assumed'},
 {id:'use',label:'Electricity a home uses',value:q.use+' kWh a day',basis:'assumed',from:'Your choice'},
 {id:'night',label:'Share used after dark',value:Math.round(NIGHT*100)+'%',basis:'assumed',from:'A round figure for homes lived in by day'},
 {id:'keeps',label:'What a battery gives back',value:Math.round(KEEPS*100)+'%',basis:'assumed',from:'Typical of lithium batteries'},
 {id:'average',label:'Every day in a month is the same',value:'No run of grey days',basis:'assumed',from:'A simplification: real winters need more storage than this shows'}];

// ---- Living land ----
export const CARES={
 leave:{label:'Leave it alone',weeds:.055,plant:0,feed:.004,note:'Weeds hold their ground, and natives come back slowly from the edges.'},
 graze:{label:'Rest and graze by turns',weeds:-.03,plant:.006,feed:.012,note:'Short grazing in the right weeks sets back annual weeds; rest lets perennials seed.'},
 plant:{label:'Clear weeds and plant natives',weeds:-.12,plant:.05,feed:.016,note:'Much work at first, little later.'},
 till:{label:'Till every year',weeds:.02,plant:-.08,feed:-.03,note:'Bare soil every autumn: easy sowing, and steady loss of soil life.'},
} as const;
export type Care=keyof typeof CARES;
export type LandYear={year:number;native:number;weeds:number;soil:number;wildlife:number};
/** Shares and scores from 0 to 100. Only their direction means anything. */
export function landYears(q:{care:Care;years:number;/** 0–100. */start:number;rain:Year}):LandYear[]{
 const k=CARES[q.care],wet=q.rain==='dry'?.45:q.rain==='wet'?1.1:1,out:LandYear[]=[];let native=clamp(q.start/100,.02,.95),weeds=clamp(.85-native*.8),soil=.3+.2*native,wild=.15+.4*native;
 for(let y=0;y<=q.years;y++){out.push({year:y,native:native*100,weeds:weeds*100,soil:soil*100,wildlife:wild*100});
  const room=clamp(1-native-weeds*.6);native=clamp(native+native*room*.14*wet*(.5+soil)+k.plant*(k.plant>0?room+.15:native*2)*wet,.01,.97);weeds=clamp(weeds+weeds*(1-weeds)*.25*(1-native*1.3)+k.weeds*(k.weeds>0?1-native:weeds+.1),.02,1-native*.9);
  soil=clamp(soil+k.feed*(1-soil)*(1+native)+.01*(native-.4)*(1-soil));wild+=(clamp(.1+.75*native+.15*soil-.1*weeds)-wild)*.25}
 return out;
}
export const landAssumptions=(q:{care:Care;start:number;rain:Year}):Assumption[]=>[
 {id:'rates',label:'How fast plants, weeds and soil change',value:'Invented rates',basis:'assumed',from:'Set so the usual order of events appears: weeds first, then perennials, then soil and wildlife. Not fitted to any study'},
 {id:'start',label:'Native cover at the start',value:q.start+'%',basis:'assumed',from:'Your choice'},
 {id:'rain',label:'Rain',value:RAIN_YEARS[q.rain].label+', every year',basis:'assumed',from:'Real years vary, and the order of wet and dry years matters'},
 {id:'fire',label:'Fire',value:'Left out',basis:'assumed',from:'Fire is part of this country and can change everything in a day'},
 {id:'score',label:'Soil and wildlife',value:'Scores from 0 to 100',basis:'assumed',from:'Directions only. They cannot be read as tonnes of carbon or numbers of animals'}];
