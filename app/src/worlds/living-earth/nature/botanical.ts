// The botanical garden beside the lake trail: ten beds that each show one plant community of these hills, round a valley oak.
// A concept of this game on a level spot the build found. Every plant is one of the kinds that grow on the land already
// (species.ts), set out by hand-written rules; it is not a planting plan for the ranch. Pure data and maths.
import {hash} from '../hash';
import {SPECIES_OF,type PlantKind} from './species';
type At={x:number;z:number;r:number;yaw:number};
export type Bed={id:string;name:string;line:string;/** Radii, then angles from the gate. */r0:number;r1:number;a0:number;a1:number;/** Kinds from the front of the bed to the back, with metres between plants. */kinds:readonly(readonly[PlantKind,number])[]};
/** Middle of the ring paths, and half their width. */
export const RINGS=[[5.3,.75],[13.3,.85]] as const;
const HALF=.65,T=Math.PI*2,gap=(r:number)=>(HALF+.35)/r;
const quarter=(i:number)=>({r0:6.5,r1:12,a0:i*T/4,a1:(i+1)*T/4}),sixth=(i:number)=>{const a=.13+i*(T-.26)/6;return{r0:14.6,r1:20.2,a0:a,a1:a+(T-.26)/6}};
export const BEDS:readonly Bed[]=[
 {id:'nectar',name:'Nectar garden',line:'Flowers in turn from winter to autumn for bees, butterflies and hummingbirds.',...quarter(0),kinds:[['monkeyflower',.95],['buckwheat',1.1],['encelia',1.15],['black-sage',1.4]]},
 {id:'grassland',name:'Native grassland',line:'Bunch grasses with deep roots that hold soil and water.',...quarter(1),kinds:[['needlegrass',.6],['needlegrass',.65],['wildrye',1.2]]},
 {id:'dry',name:'Dry garden',line:'Plants that need no water in summer.',...quarter(2),kinds:[['yucca',1.3],['buckwheat',1.15],['sage',1.3],['yucca',1.5]]},
 {id:'damp',name:'Damp garden',line:'Shade and moist soil, as beside a spring.',...quarter(3),kinds:[['rush',.7],['mugwort',.85],['wildrye',1.15]]},
 {id:'sage-scrub',name:'Coastal sage scrub',line:'Soft, scented brush of the lower slopes. It rests in the dry months.',...sixth(0),kinds:[['monkeyflower',1],['sage',1.25],['black-sage',1.5],['encelia',1.4]]},
 {id:'chaparral',name:'Chaparral',line:'Hard-leaved brush that sprouts again after fire.',...sixth(1),kinds:[['buckwheat',1.1],['shrub',1.7],['ceanothus',2.3],['scrub-oak',2.5]]},
 {id:'walnut',name:'Walnut woodland',line:'California black walnut, threatened where it lives.',...sixth(2),kinds:[['needlegrass',.8],['mugwort',1.2],['walnut',5.2]]},
 {id:'riparian',name:'Streamside',line:'Willow, mulefat and rush hold a bank together.',...sixth(3),kinds:[['rush',.8],['mugwort',1.1],['mulefat',2],['willow',4.2]]},
 {id:'berries',name:'Berries for birds',line:'Toyon and laurel sumac feed birds through winter.',...sixth(4),kinds:[['needlegrass',.8],['coyote',1.6],['toyon',2.6],['laurel',2.9]]},
 {id:'oak',name:'Oak understorey',line:'What grows at the edge of oak shade.',...sixth(5),kinds:[['monkeyflower',1.05],['wildrye',1.3],['toyon',2.7],['oak',6]]},
];
/** A place in the garden's own terms: metres from its middle, and the angle from the gate. */
export const gardenPoint=(g:At,r:number,a:number)=>({x:g.x+Math.sin(g.yaw+a)*r,z:g.z+Math.cos(g.yaw+a)*r});
/** The gravel walks inside the garden: two rings, four spokes and the way in. */
export function gardenPaths(g:At){
 const ring=(r:number)=>{const n=Math.round(r*4),out:number[]=[];for(let i=0;i<=n;i++){const p=gardenPoint(g,r,i/n*T);out.push(p.x,p.z)}return out},line=(a:number,r0:number,r1:number)=>{const p=gardenPoint(g,r0,a),q=gardenPoint(g,r1,a);return[p.x,p.z,q.x,q.z]};
 return[...RINGS.map(([r,half])=>({half,line:ring(r)})),...[0,1,2,3].map(i=>({half:HALF,line:line(i*T/4,RINGS[0][0],i?RINGS[1][0]:g.r+2.5)}))];
}
export type GardenPlant={kind:PlantKind;x:number;z:number;size:number;yaw:number;tone:number;bed:string};
/** Every plant of the garden, always the same ones. */
export function gardenPlants(g:At):GardenPlant[]{
 const out:GardenPlant[]=[],put=(kind:PlantKind,r:number,a:number,k:number,bed:string)=>{const[lo,hi]=SPECIES_OF[kind].tall;out.push({kind,...gardenPoint(g,r,a),size:lo+(hi-lo)*(.35+.5*hash(k,3,401)),yaw:hash(k,4,401)*T,tone:hash(k,5,401),bed})};
 put('valley-oak',0,0,1,'heart');let k=10;
 for(const b of BEDS){
  // Rows follow the curve of the bed, low plants at the walk. A kind takes a band of its own, and neighbours in a band stand staggered.
  const deep=b.r1-b.r0,wide=b.kinds.reduce((s,[,m])=>s+m,0);let r=b.r0;
  for(const[kind,apart]of b.kinds){const band=deep*apart/wide,rows=Math.max(1,Math.round(band/apart/.95));
   for(let q=0;q<rows;q++){const at=r+band*(q+.5)/rows,edge=gap(at)+.12/at,a0=b.a0+edge,a1=b.a1-edge,n=Math.max(1,Math.floor((a1-a0)*at/apart));for(let i=0;i<n;i++){k++;const a=a0+(a1-a0)*(i+.5+(q%2?.22:-.22)+(hash(k,1,401)-.5)*.35)/n;put(kind,at+(hash(k,2,401)-.5)*Math.min(.5,band*.4),a,k,b.id)}}
   r+=band}
 }
 return out;
}
/** Stones along the edges of the beds, as short straight pieces: ends as x and z. */
export function bedEdges(g:At):[number,number,number,number][]{
 const out:[number,number,number,number][]=[],arc=(r:number,a0:number,a1:number)=>{const n=Math.max(1,Math.round((a1-a0)*r/.55));for(let i=0;i<n;i++){const p=gardenPoint(g,r,a0+(a1-a0)*i/n),q=gardenPoint(g,r,a0+(a1-a0)*(i+1)/n);out.push([p.x,p.z,q.x,q.z])}};
 arc(3.9,0,T);for(const b of BEDS){arc(b.r0-.28,b.a0+(b.r0<10?gap(b.r0):b.id==='sage-scrub'?.02:0),b.a1-(b.r0<10?gap(b.r0):b.id==='oak'?.02:0));if(b.r0<10)arc(b.r1+.28,b.a0+gap(b.r1),b.a1-gap(b.r1))}
 return out;
}
/** Beds are mulched, so the meadow stops at the garden's edge. */
export const inGarden=(w:{ways?:{botanical?:At}},x:number,z:number)=>{const g=w.ways?.botanical;return g!==undefined&&Math.hypot(x-g.x,z-g.z)<g.r-.4};
