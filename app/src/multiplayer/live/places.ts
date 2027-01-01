// Names and routes for the places travellers can be in, tour stops, and the shared practice activities. Pure.
import type {Peer,Pose,Shared} from './protocol';
export const EARTH='earth',SKYSEA='skysea',LYRA='lyra',CITY='sanctuary',DREAM='infinite-dream',CELESTIAL='celestial-kingdom',STARS='star-calendar',worldPlace=(id:string)=>'world:'+id,housePlace=(id:string)=>'house:'+id;
export const DISTRICTS=[{id:'village',name:'Lemuria Village',x:0,z:0,r:95},{id:'garden',name:'Garden',x:26,z:-46,r:16},{id:'ground',name:'Shared ground',x:0,z:-85,r:12},{id:'founders',name:'Founders Estates',x:650,z:-30,r:160},{id:'studios',name:'Majestic Studios',x:-620,z:-50,r:140},
 {id:'healing-gardens',name:'Healing Gardens',x:-1460,z:160,r:160},{id:'resort',name:'Resort & Wellness',x:-160,z:40,r:70},{id:'retreat',name:'Retreat Center',x:-610,z:1770,r:160},{id:'water',name:'Water & Recreation',x:-980,z:1180,r:160},{id:'conservation',name:'Conservation Sanctuary',x:-1120,z:-210,r:160},{id:'healing-campus',name:'Healing Campus',x:-680,z:260,r:140},{id:'ridge',name:'Ridge Retreat',x:70,z:1420,r:160}] as const;
const words=(s:string)=>s.split('-').map(w=>w.length<2?w.toUpperCase():w[0].toUpperCase()+w.slice(1)).join(' ');
/** 'house:residence-01-oak-court' is Oak Court. */
export function placeName(place:string,at?:{x:number;z:number}){
 if(place.startsWith('house:'))return words(place.slice(6).replace(/^residence-\d+-/,'').replace(/^l63-[a-z]{2}-\d{2}-/,'').replace(/^(drawn|masterwork)-/,''));
 if(place.startsWith('world:'))return words(place.slice(6));if(place===SKYSEA)return'Skysea';if(place===LYRA)return'Lyra';if(place===CITY)return'The Sanctuary';if(place===DREAM)return'The Infinite Dream';if(place===CELESTIAL)return'The Celestial Kingdom';if(place===STARS)return'The Lost Star Calendar';if(place!==EARTH)return'In the menus';if(!at)return'Black Mountain';
 const d=DISTRICTS.filter(q=>Math.hypot(q.x-at.x,q.z-at.z)<q.r).sort((a,b)=>a.r-b.r)[0];return d?d.name:'Black Mountain';
}
/** The page that shows a place, or null when it has none. */
export function placeRoute(place:string):string|null{
 if(place===EARTH)return'/worlds/living-earth';if(place===SKYSEA)return'/worlds/skysea';if(place===LYRA)return'/worlds/lyra';if(place===CITY)return'/sanctuary';if(place===DREAM)return'/worlds/infinite-dream';if(place===CELESTIAL)return'/worlds/celestial-kingdom';if(place===STARS)return'/worlds/star-calendar';if(/^world:[a-z-]+$/.test(place)&&place!=='world:future-earth')return'/worlds?world='+place.slice(6);if(!place.startsWith('house:'))return null;const id=place.slice(6);
 if(/^residence-\d+-[a-z0-9-]+$/.test(id))return'/worlds/residences?residence='+id.replace(/^residence-\d+-/,'');
 if(/^l63-[a-z]{2}-\d{2}-[a-z0-9-]+$/.test(id))return'/worlds/sacred?building='+id.replace(/^l63-[a-z]{2}-\d{2}-/,'');
 if(/^masterwork-[a-z0-9-]+$/.test(id))return'/worlds/masterworks?space='+id.slice(11);
 return/^drawn-[a-z0-9-]+$/.test(id)?'/worlds/drawn?building='+id.replace(/^drawn-/,''):null;
}
export type Relation='here'|'near'|'district'|'building'|'menu';
export function relation(me:Pose,p:Peer):Relation{if(p.place==='menu')return'menu';if(p.place!==me.place)return'building';const d=Math.hypot(p.x-me.x,p.z-me.z);return d<30?'here':d<250?'near':'district'}
export function whereabouts(me:Pose,p:Peer):string{
 if(p.state==='reconnecting')return'Reconnecting…';const r=relation(me,p),at=placeName(p.place,p),d=Math.hypot(p.x-me.x,p.z-me.z);const line=r==='menu'?at:r==='building'?'In '+at:r==='here'?'Here with you':(at+' · '+(d<1000?Math.round(d)+' m away':(d/1000).toFixed(1)+' km away'));return p.state==='away'?'Away · '+line:line;
}
export type Truth='land'|'proposed'|'concept';
export const TRUTH:Record<Truth,string>={land:'Existing land, drawn from public elevation data',proposed:'Proposed area. Nothing has been built on the real land',concept:'Concept building. It does not exist'};
export type Stop={id:string;label:string;place:string;x:number;z:number;truth:Truth;about:string};
/** A walk for visitors. Every stop says plainly what is real, proposed or a concept. */
export const TOUR:readonly Stop[]=[
 {id:'welcome',label:'Lemuria Village',place:EARTH,x:14,z:-21,truth:'concept',about:'The arrival village: walk-in buildings designed from the project’s drawings, standing on the recorded shape of the land.'},
 {id:'ridge',label:'Ridge Retreat',place:EARTH,x:75,z:1425,truth:'land',about:'The ground under your feet follows public elevation data for Black Mountain. The retreat itself is only a proposal.'},
 {id:'founders',label:'Founders Estates',place:EARTH,x:655,z:5,truth:'proposed',about:'An area proposed for ten founding homes in rammed earth, stone and timber. The houses you see are concepts.'},
 {id:'oak-court',label:'Oak Court',place:'house:residence-01-oak-court',x:0,z:12,truth:'concept',about:'One of the founding homes, open to walk through room by room.'},
 {id:'hearth',label:'Octave Hearth House',place:'house:l63-sg-01-octave-hearth-house',x:0,z:12,truth:'concept',about:'An octagon of rooms around a lantern-lit hearth hall. A good place to sit down and talk.'},
 {id:'gardens',label:'Healing Gardens',place:EARTH,x:-1455,z:165,truth:'proposed',about:'An area proposed for medicinal and sensory gardens. The greenhouses are concepts.'},
 {id:'studios',label:'Majestic Studios',place:EARTH,x:-615,z:-45,truth:'proposed',about:'An area proposed for film, music and performance.'},
];
export const MEETING=TOUR[4];
export type Step={step:string;label:string;x:number;z:number;place:string;together?:boolean};
export type Activity={id:'garden'|'habitat'|'water'|'gathering'|'explore';title:string;how:string;steps:readonly Step[]};
const at=(step:string,label:string,x:number,z:number):Step=>({step,label,x,z,place:EARTH});
/** Mirrors playground_private.live_steps. The server decides; these only draw the markers and the words. */
export const ACTIVITIES:readonly Activity[]=[
 {id:'garden',title:'Grow a shared garden',how:'Plant and tend four of the eight round beds in the garden, at least twice each. Two people have to take part.',steps:[]},
 {id:'gathering',title:'Build a gathering place',how:'On the shared ground, place six pieces together: a table, two seats and anything else. Two people have to place something.',steps:[]},
 {id:'habitat',title:'Restore a habitat',how:'At the Conservation Sanctuary, clear, sow and shelter six spots between you.',steps:[at('clear-north','Clear the northern scrub',-1120,-222),at('clear-south','Clear the southern scrub',-1120,-198),at('sow-east','Sow native seed',-1108,-210),at('sow-west','Sow the western strip',-1132,-210),at('shelter','Stack a brush shelter',-1111,-201),at('perch','Raise a perch',-1129,-219)]},
 {id:'water',title:'Slow the water',how:'At Water & Recreation, do five small jobs that keep rain in the ground.',steps:[at('mulch','Mulch the bare soil',-980,1202),at('swale','Dig a swale',-968,1214),at('gravel','Lay a gravel strip',-980,1226),at('leak','Mend the leaking pipe',-992,1214),at('gauge','Set the rain gauge',-971,1205)]},
 {id:'explore',title:'Explore the sanctuary together',how:'Stand together in four places. You both need to be there.',steps:[{...at('village','Meet in the village',0,14),together:true},{...at('garden','Meet in the garden',26,-46),together:true},{...at('healing-gardens','Meet at the Healing Gardens',-1460,160),together:true},{step:'hearth-house',label:'Meet in Octave Hearth House',x:0,z:0,place:MEETING.place,together:true}]},
];
export const stepDone=(s:Shared,a:Activity,k:Step)=>s.steps.includes(a.id+'/'+k.step);
export function progress(s:Shared,a:Activity):{done:number;of:number;complete:boolean}{
 const complete=s.done.includes(a.id);if(a.id==='garden')return{done:Math.min(4,s.beds.filter(b=>b.care>=2).length),of:4,complete};if(a.id==='gathering')return{done:Math.min(6,s.pieces.length),of:6,complete};
 return{done:a.steps.filter(k=>stepDone(s,a,k)).length,of:a.steps.length,complete};
}
/** The open step within reach. Standing-together steps reach further, as the server allows. */
export function stepHere(s:Shared,me:{place:string;x:number;z:number}):{activity:Activity;step:Step}|null{
 for(const a of ACTIVITIES)for(const k of a.steps)if(k.place===me.place&&!stepDone(s,a,k)&&Math.hypot(k.x-me.x,k.z-me.z)<(k.together?k.place===EARTH?16:200:3.5))return{activity:a,step:k};return null;
}
