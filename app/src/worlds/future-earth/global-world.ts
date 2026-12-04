import bmr from './data/future-earth-world.v1.json';
import plan from '../black-mountain/data/bmr-masterplan.v1.json';
export const regions=[
 {id:'africa',label:'Africa',theme:'Watersheds and soil restoration',color:'#b49b69'},
 {id:'asia',label:'Asia',theme:'Biodiversity and circular design',color:'#83a88b'},
 {id:'europe',label:'Europe',theme:'Community resilience and reuse',color:'#8aa6a7'},
 {id:'north-america',label:'North America',theme:'Regenerative land and living systems',color:'#96ae86'},
 {id:'south-america',label:'South America',theme:'Forest stewardship and food systems',color:'#629785'},
 {id:'oceania',label:'Oceania',theme:'Coastal stewardship and biodiversity',color:'#78a3af'},
 {id:'antarctica',label:'Antarctica',theme:'Polar learning · virtual only',color:'#b5c9d0'},
] as const;
export type Region=typeof regions[number]['id'];
export const isRegion=(r:string|null):r is Region=>regions.some(x=>x.id===r);
export type Portal={id:string;title:string;category:string;description:string;x:number;z:number;missionIds:string[]};
const themes=[
 ['soil','Living soil','Learn about soils and regenerative food systems.',-5,-4],
 ['water','Water commons','Explore watershed observations and water stewardship.',5,-4],
 ['biodiversity','Living habitats','Explore biodiversity and approved habitat work.',-5,0],
 ['energy','Resilient systems','Explore repair, energy and circular systems.',5,0],
 ['community','Community','Find consented opportunities to support people.',-5,4],
 ['education','Learning','Explore accessible learning and creative contribution.',5,4],
 ['technology','Technology','Find authorized digital contribution opportunities.',0,-5],
] as const;
export function portalsFor(region:Region,flagship:boolean,phase:number):Portal[]{
 if(flagship&&region==='north-america')return bmr.portals.filter(p=>p.modelPhase<=phase).map(p=>({id:p.id,title:p.title,category:'',description:p.story,x:p.localPositionMeters[0]*10,z:p.localPositionMeters[2]*10,missionIds:p.missionIds}));
 const items=region==='antarctica'?themes.filter(t=>t[0]==='education'||t[0]==='technology'):themes;
 return items.map(([category,title,description,x,z])=>({id:category,title,category,description,x,z,missionIds:[]}));
}
export const masterplan=plan;
export function nearest(x:number,z:number,portals:Portal[]){return [...portals].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).find(p=>Math.hypot(p.x-x,p.z-z)<1.35)}
export function moveInWorld(p:{x:number;z:number},dx:number,dz:number){if(!Number.isFinite(dx)||!Number.isFinite(dz))return p;return{x:Math.max(-8,Math.min(8,p.x+Math.max(-1,Math.min(1,dx)))),z:Math.max(-7,Math.min(7,p.z+Math.max(-1,Math.min(1,dz))))}}
export function visitKey(region:Region,flagship:boolean,id:string){return region+':'+(flagship?'flagship':'world')+':'+id}
