// Named places of Living Earth that the map can take you to and that an address can open at:
// /worlds/living-earth?place=<id>. The collection buildings come from world.json (build-living-earth.mjs).
import type {EarthWorld,Placed} from './terrain';

export type Landmark={id:string;label:string;x:number;z:number;to:{x:number;z:number};group?:string};

/** Where to stand to see a building: a little way out from it, on the side facing the village. */
function before(b:Placed){const r=Math.max(b.w,b.d)/2+9,d=Math.hypot(b.x,b.z)||1;return{x:Math.round(b.x-b.x/d*r),z:Math.round(b.z-b.z/d*r)}}

export function landmarks(w:EarthWorld,plotName:string):Landmark[]{
 const out:Landmark[]=[{id:'village',label:'Lemuria Village',x:14,z:-21,to:{x:0,z:0}},
  {id:'garden',label:'Garden',x:w.grounds.garden.x,z:w.grounds.garden.z+9,to:w.grounds.garden},
  {id:'sanctuary',label:'Your sanctuary: '+plotName,x:w.grounds.sanctuary.x,z:w.grounds.sanctuary.z+10,to:w.grounds.sanctuary}];
 const first=(f:(b:Placed)=>boolean)=>w.buildings.find(f);
 const founders=first(b=>b.group==='residences'),sacred=first(b=>b.group==='sacred');
 if(founders)out.push({id:'founders',label:'Founders Collection · '+founders.name,...before(founders),to:founders,group:'residences'});
 if(sacred)out.push({id:'sacred',label:'Sacred Collection · '+sacred.name,...before(sacred),to:sacred,group:'sacred'});
 // One stop per area for the drawn buildings, nearest the village first.
 const seen=new Set<string>();
 for(const b of w.buildings.filter(q=>q.group==='drawn').sort((p,q)=>Math.hypot(p.x,p.z)-Math.hypot(q.x,q.z))){
  const letter=b.model.split('-')[1];if(seen.has(letter))continue;seen.add(letter);
  const area=w.areas.find(a=>a.id==='area-'+letter);
  out.push({id:seen.size===1?'drawn':'drawn-'+letter,label:'Drawn buildings · '+(area?.name??b.name),...before(b),to:b,group:'drawn'});
  if(seen.size===1)out.push({id:'drawn-'+letter,label:'',...before(b),to:b,group:'alias'});
 }
 return out;
}
/** The landmark an address asks for, as a place to stand and a heading, or null. */
export function landmarkAt(w:EarthWorld,id:string|null){
 const l=id?landmarks(w,'').find(p=>p.id===id):null;
 return l?{x:l.x,z:l.z,yaw:Math.atan2(l.x-l.to.x,l.z-l.to.z)}:null;
}
