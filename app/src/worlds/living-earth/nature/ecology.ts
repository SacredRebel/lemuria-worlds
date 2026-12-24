// The biome generator: what would grow at a point, worked out from slope, aspect, height, drainage and the kind of soil such
// ground usually has. Pure and repeatable, and it needs only a height function and a distance to water, so any terrain
// can use it. The rules follow published descriptions (see SOURCES); the numbers in them are ours. It is a picture of how
// the country round Upper Ojai is put together, not a soil map or a vegetation survey.
import type {PlantKind} from './species';

export const BIOMES=['oak','savanna','grass','scrub','chaparral','riparian','rock'] as const;
export type Biome=typeof BIOMES[number];
export type Mix=Record<Biome,number>;
export const BIOME_NAMES:Record<Biome,string>={oak:'Oak woodland',savanna:'Valley oak savanna',grass:'Grassland',scrub:'Coastal sage scrub',chaparral:'Chaparral',riparian:'Streamside woodland',rock:'Rocky ground'};
export const SOURCES=[
 {what:'Soils: deep loam on fans and terraces of 0 to 30% slope, from sandstone; moist from about November to April; live oak, grasses, forbs and sagebrush as native cover',who:'USDA NRCS, Ojai soil series',url:'https://soilseries.sc.egov.usda.gov/OSD_Docs/O/OJAI.html'},
 {what:'Water and sun needs, height, bloom and leaf fall of local native plants',who:'Ojai Valley Land Conservancy, Native Plant Guide',url:'https://ovlc.org/native-plant-guide'},
 {what:'Rainfall of a usual, a very dry and a very wet year',who:'Ventura County Watershed Protection, gauge 065 Upper Ojai Summit',url:'https://hydrology.venturacounty.gov/hydrodata/rain-data/enso.php?site=065'},
] as const;

/** Everything the rules look at. Angles are compass sides of the slope: `heat` is 1 on a steep south-west face, −1 on a north one. */
export type Site={/** Rise over run. */steep:number;heat:number;/** 1 in a hollow that gathers water, −1 on a spur. */hollow:number;/** Metres above the valley floor. */height:number;/** Metres to a drainage line, 40 when none is near. */channel:number;/** Metres to standing water, 99 when none is near. */shore:number};
export type SoilId='fan'|'hill'|'wash'|'thin';
/** `holds` is how much water the soil can keep for plants, 0 to 1. Inferred from the shape of the ground, never measured. */
export const SOILS:Record<SoilId,{name:string;holds:number;note:string}>={
 fan:{name:'Deep loam of the valley floor',holds:.9,note:'Washed down from sandstone hills and settled on gentle fans. Holds winter rain into early summer.'},
 hill:{name:'Loam on weathered rock',holds:.55,note:'Shallower soil that formed in place on the hillsides.'},
 wash:{name:'Stony stream soil',holds:.35,note:'Sand, gravel and cobble beside drainage lines. It dries fast on top while water moves below.'},
 thin:{name:'Thin, rocky soil',holds:.18,note:'Steep faces and spurs where rain runs off and rock is near.'},
};
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
/** 0 at `a`, 1 at `b`, smooth between, whichever is larger. */
const ramp=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

export type Reach={far:(x:number,z:number)=>number;channel:(x:number,z:number)=>number;shore:(x:number,z:number)=>number};
/** Reads a site from any height function. Uses a 25 m span, so the answer never depends on which detail has loaded. */
export function siteAt(r:Reach,x:number,z:number):Site{
 const d=25,h=r.far(x,z),e=r.far(x+d,z),w=r.far(x-d,z),s=r.far(x,z+d),n=r.far(x,z-d),gx=(e-w)/(2*d),gz=(s-n)/(2*d),steep=Math.hypot(gx,gz);
 // Uphill to the south means the slope looks north, away from the sun; uphill to the east means it looks west.
 return{steep,heat:steep<1e-6?0:clamp((-gz*.88+gx*.42)/steep*ramp(.02,.28,steep),-1,1),hollow:clamp(((e+w+s+n)/4-h)/2.2,-1,1),height:h,channel:r.channel(x,z),shore:r.shore(x,z)};
}
export const soilAt=(s:Site):SoilId=>s.steep>.62||(s.steep>.42&&s.hollow<-.45)?'thin':s.channel<16&&s.steep<.4?'wash':s.steep>.3?'hill':'fan';
/** Water plants can reach through the dry season, 0 to 1: what the soil holds, what runs in, less what the sun takes. */
export const moistureAt=(s:Site)=>clamp(.1+.36*SOILS[soilAt(s)].holds+.2*s.hollow-.2*s.heat+.5*Math.exp(-s.channel/13)+.5*Math.exp(-s.shore/12));

/** How much each kind of country belongs here; the parts add up to 1. `wood` and `open` (0 to 1) are broad noise, for the
 *  history a map cannot show: old fires, grazing, a seed year. */
export function biomesAt(s:Site,wood=.5,open=.5):Mix{
 const wet=moistureAt(s),flat=1-ramp(.14,.3,s.steep),hold=SOILS[soilAt(s)].holds;
 const m:Mix={
  riparian:1.9*Math.max(ramp(24,7,s.channel),.8*ramp(18,5,s.shore))*(1-ramp(.5,.85,s.steep)),
  oak:1.7*ramp(.34,.6,wet)*(1-ramp(.6,.95,s.steep))*ramp(.3,.66,wood),
  savanna:.55*flat*ramp(.4,.8,hold)*(1-ramp(60,150,s.height))*ramp(.2,.6,wood),
  grass:(.42+.75*open)*(1-ramp(.26,.5,s.steep))*(1-.45*ramp(.5,.8,wet)),
  scrub:1.15*ramp(.13,.32,s.steep)*ramp(-.35,.35,s.heat)*(1-ramp(120,260,s.height))*(1-ramp(.62,1,s.steep))*(1-ramp(.45,.62,wet)),
  chaparral:1.5*ramp(.2,.42,s.steep)*(.45+.55*ramp(30,190,s.height))*(1-ramp(.55,.78,wet))*(1.1-.5*open),
  rock:1.1*ramp(.66,1.05,s.steep)+.5*ramp(-.55,-1,s.hollow)*ramp(.3,.5,s.steep),
 };
 let sum=0;for(const b of BIOMES)sum+=m[b];if(sum<=1e-6)return{...m,grass:1};for(const b of BIOMES)m[b]/=sum;return m;
}
export const mainBiome=(m:Mix):Biome=>BIOMES.reduce((a,b)=>m[b]>m[a]?b:a);

/** How closed each layer grows: the chance of a tree on a 10 m square and of brush on a 4 m one. */
export const TREE_COVER:Record<Biome,number>={oak:.62,savanna:.06,grass:.008,scrub:.012,chaparral:.018,riparian:.6,rock:.02};
export const BRUSH_COVER:Record<Biome,number>={oak:.13,savanna:.05,grass:.06,scrub:.7,chaparral:.88,riparian:.5,rock:.3};
type Niche=(s:Site,wet:number)=>number;
/** What grows in each kind of country. The number is its share; a niche raises or lowers it with the site. */
export const TREES_OF:Record<Biome,Partial<Record<PlantKind,Niche>>>={
 oak:{oak:()=>1,walnut:(s,w)=>.16*ramp(.4,.6,w)*ramp(.08,.3,s.steep),'valley-oak':(s)=>.12*(1-ramp(.12,.24,s.steep))*(1-ramp(60,140,s.height))},
 savanna:{'valley-oak':()=>.7,oak:()=>.45},
 grass:{oak:()=>1,'valley-oak':s=>.6*(1-ramp(.1,.2,s.steep))},
 scrub:{oak:()=>1,walnut:()=>.4},chaparral:{oak:()=>1,walnut:s=>.3*ramp(.2,-.5,s.heat)},
 riparian:{sycamore:s=>1.4*ramp(13,6,Math.min(s.channel,s.shore)),willow:s=>1.2*ramp(14,3,Math.min(s.channel,s.shore)),cottonwood:s=>.6*(1-ramp(.15,.3,s.steep))*ramp(20,8,Math.min(s.channel,s.shore)),oak:()=>.55,walnut:()=>.2},
 rock:{oak:()=>1},
};
export const BRUSH_OF:Record<Biome,Partial<Record<PlantKind,Niche>>>={
 oak:{toyon:()=>.5,monkeyflower:()=>.45,wildrye:()=>.4,coyote:()=>.35,'black-sage':s=>.3*ramp(-.3,.3,s.heat),mugwort:(_,w)=>.6*ramp(.6,.8,w)},
 savanna:{needlegrass:()=>1,wildrye:()=>.2,coyote:()=>.2},
 grass:{needlegrass:()=>1,coyote:()=>.28,buckwheat:s=>.25*ramp(0,.4,s.heat),wildrye:(_,w)=>.4*ramp(.45,.65,w)},
 scrub:{sage:()=>1,buckwheat:s=>.7*ramp(-.2,.5,s.heat),'black-sage':()=>.65,encelia:s=>.55*(1-ramp(40,130,s.height)),laurel:s=>.2*(1-ramp(120,220,s.height)),monkeyflower:s=>.3*ramp(.3,-.4,s.heat),coyote:()=>.15,yucca:()=>.12},
 chaparral:{shrub:s=>.45+.75*ramp(-.3,.6,s.heat),ceanothus:()=>.6,'scrub-oak':s=>.25+.6*ramp(.3,-.5,s.heat),toyon:s=>.12+.2*ramp(.2,-.5,s.heat),laurel:s=>.16*(1-ramp(120,220,s.height)),'black-sage':()=>.16,yucca:s=>.1*ramp(0,.6,s.heat),buckwheat:()=>.08},
 riparian:{mulefat:()=>1,mugwort:()=>.6,wildrye:()=>.45,rush:s=>1.6*ramp(9,2,Math.min(s.channel,s.shore)),coyote:()=>.25,toyon:()=>.15},
 rock:{yucca:()=>.5,buckwheat:()=>1,shrub:()=>.5,'black-sage':()=>.3},
};
/** Picks one from weighted choices with a roll of 0 to 1. `clump` lets a kind gather in places of its own. */
export function pick(of:Partial<Record<PlantKind,Niche>>,s:Site,wet:number,roll:number,clump:(k:PlantKind)=>number=()=>1):PlantKind|null{
 const all=(Object.entries(of) as [PlantKind,Niche][]).map(([k,f])=>[k,Math.max(0,f(s,wet))*clump(k)] as const);let t=roll*all.reduce((a,b)=>a+b[1],0);
 if(!(t>=0))return null;for(const[k,w]of all){if(w>0&&t<=w)return k;t-=w}return all.filter(q=>q[1]>0).pop()?.[0]??null;
}
/** How well a plant suits a site, 0 to 1: its best share in the country that belongs here. Used for restoration planting. */
export function suits(k:PlantKind,s:Site,m:Mix=biomesAt(s)):number{
 const wet=moistureAt(s);let v=0;for(const b of BIOMES)for(const t of[TREES_OF[b][k],BRUSH_OF[b][k]])if(t)v+=m[b]*Math.min(1,t(s,wet)*1.6);return clamp(v*1.35);
}
/** Plain words for why this ground carries what it does. */
export function readSite(s:Site):{biome:Biome;soil:SoilId;moisture:number;why:string[]}{
 const m=biomesAt(s),biome=mainBiome(m),soil=soilAt(s),deg=Math.round(Math.atan(s.steep)*180/Math.PI),why:string[]=[];
 why.push(deg<5?'Nearly level ground, so rain soaks in.':deg<17?'A gentle slope of about '+deg+'°.':'A slope of about '+deg+'°: rain runs off and soil stays thin.');
 if(s.steep>.1)why.push(s.heat>.3?'It faces the afternoon sun, so it dries early.':s.heat<-.3?'It faces away from the sun, so it stays damp longer.':'It faces neither full sun nor full shade.');
 if(s.channel<24)why.push('A drainage line is '+Math.round(s.channel)+' m away.');if(s.shore<40)why.push('Standing water is '+Math.round(s.shore)+' m away.');
 if(s.hollow>.35)why.push('It lies in a hollow that gathers water.');else if(s.hollow<-.35)why.push('It is a spur that sheds water.');
 return{biome,soil,moisture:moistureAt(s),why};
}
