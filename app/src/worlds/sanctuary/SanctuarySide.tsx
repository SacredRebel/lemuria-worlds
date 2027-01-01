// The Lemurian Sanctuary in the one game menu (game/new-menu): every panel of its page is a row, with the same components
// and the same words (SanctuaryJourney.tsx). AR and VR keep their own sheet over the land, because the headset draws into it.
import type {ReactNode} from 'react';
import {bearing} from '../../game/start-game';
import {goLand,type Option,type Row,type Side} from '../../game/new-menu/side';
import type {controls} from './explore';
import {nothingComing} from '../../game/new-menu/loaded';
type At={x:number;z:number};type Place=At&{label:string};
export type SanctuaryParts={m:{bounds?:unknown};places:Place[];districts:readonly (Place&{id:string})[];seen:string[];destination?:Place;at:At;c:ReturnType<typeof controls>;explore:boolean;overview:boolean;guiding:boolean;note:string;running:boolean;social:boolean;
 seat:{label:string;action:string}|null|undefined;near:{id:string;title:string}|null|undefined;sheets:Record<'circle'|'journey'|'village'|'comfort'|'links',ReactNode>;
 view:(i:number)=>void;guideTo:(p:Place)=>void;stopGuide:()=>void;rest:()=>void;gesture:(g:'Wave'|'HeartGreeting')=>void;meditate:()=>void;hop:()=>void;toggleRun:()=>void;crouch:()=>void;home:()=>void;buildings:()=>void;xr:()=>void;keys:()=>void};
const toggle=(icon:string,name:string,on:boolean,set:(v:boolean)=>void):Option=>({type:'pick',icon,name,value:on?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>set(v==='on')) as never,redraw:true});
export function sanctuarySide(p:SanctuaryParts):Side{
 const menu=()=>(window as unknown as {__lemuriaMenu?:{show:(p:string,t?:string,i?:string)=>void}}).__lemuriaMenu,go=goLand,far=(q:At)=>Math.round(Math.hypot(q.x-p.at.x,q.z-p.at.z)),{c}=p,to=p.destination;
 const walk=(q:Place)=>({icon:'foot',gold:true,name:'Walk me there',run:go(()=>p.guideTo(q))});
 return{
  name:'Lemurian Sanctuary',drawn:nothingComing,
  hud:()=>({goal:p.guiding?{icon:'foot',name:'The guide walks you',line:p.note.replace(/^Walking to /,'To ').replace(/…$/,'')}:to?{icon:'journey',name:to.label,line:'Next in the village · '+far(to)+' m'}:{icon:'sacred',name:'Lemurian Sanctuary',line:'All tasks of the village are done'},
   heading:p.explore?((-c.yaw*180/Math.PI)%360+360)%360:336,marks:to?[{icon:'journey',at:bearing(p.at,to)??0,goal:true}]:[],
   act:p.social?null:p.seat?{icon:'sit',name:(p.seat.action==='Sit'?'Sit at ':'Meditate at ')+p.seat.label,run:p.rest}:to&&Math.hypot(to.x-p.at.x,to.z-p.at.z)<2?{icon:'leaf',name:'Look after '+to.label,run:()=>{menu()?.show('journey','missions','village');/* open at the task itself, once its page is really drawn there */let n=0,seen=0;const t=window.setInterval(()=>{const h=document.getElementById('village-stewardship');if(h?.getClientRects().length){h.tabIndex=-1;h.scrollIntoView({block:'start'});h.focus({preventScroll:true});seen++}if(seen>3||n++>40)window.clearInterval(t)},50)}}:p.near?{icon:'study',name:p.near.title,run:()=>menu()?.show('journey','missions','sanctuary-links')}:null,
   hands:{run:{on:p.running},crouch:{on:c.crouch}},
   extra:p.guiding?[{icon:'out',name:'Stop the guide',run:p.stopGuide}]:to&&!p.social?[{icon:'foot',name:'Guide me there',run:()=>p.guideTo(to)}]:[]}),
  views:[{icon:'character',name:'Behind'},{icon:'eye',name:'Your eyes'},{icon:'map',name:'From above'}],view:()=>p.overview?2:c.first?1:0,setView:p.view,
  ways:{made:'The steps of its first version'},...(p.social?{}:{acts:{}}),
  moves:[{id:'Wave',icon:'wave',name:'Wave'},{id:'HeartGreeting',icon:'heart',name:'Heart greeting'},{id:'sit',icon:'sit',name:'Meditation'}],move:id=>{if(id==='sit')p.meditate();else p.gesture(id as 'Wave')},
  thumbs:[{id:'jump',icon:'jump',name:'Jump'},{id:'run',icon:'run',name:'Run'},{id:'crouch',icon:'crouch',name:'Crouch'}],thumb:(id,down)=>{if(down)(id==='jump'?p.hop:id==='run'?p.toggleRun:p.crouch)()},
  get rows():Side['rows']{return{
   'map/places':[{id:'village-guide',icon:'map',name:'The village on one map',line:'Every district, by hand',slot:p.sheets.village},...p.places.map((q,i):Row=>({id:'walk-'+i,icon:'home',name:q.label,line:far(q)+' m from you',text:'The guide walks you along the paths. Any step of your own takes over again.',acts:[walk(q)],main:{name:'Walk me there',run:go(()=>p.guideTo(q))}}))],
   'map/travel':[{id:'buildings',icon:'home',name:'Village buildings',line:'Walk inside the houses',text:'You come back to the spot where you stand now.',acts:[{icon:'foot',gold:true,name:'Go there',run:go(p.buildings)}],main:{name:'Go there',run:go(p.buildings)}},{id:'arrival',icon:'foot',name:'Back to where you arrived',line:'The gate of the village',text:'Starts again at the arrival place.',acts:[{icon:'foot',gold:true,name:'Go there',run:go(p.home)}],main:{name:'Go there',run:go(p.home)}}],
   'journey/missions':[{id:'village',icon:'leaf',name:'Discovery and stewardship',line:p.seen.length+' of 4 districts found',group:'Lemurian Sanctuary',slot:p.sheets.journey},{id:'sanctuary-links',icon:'study',name:'Portals and their missions',line:p.near?'You stand at '+p.near.title:'Follow the paths to a gold marker',group:'Lemurian Sanctuary',slot:p.sheets.links}],
   'journey/people':[{id:'circle',icon:'people',name:'Community Circle gathering',line:p.social?'You are in the circle':'Meet at the centre of the village',group:'Community',slot:p.sheets.circle}],
   'journey/found':[{id:'districts',icon:'home',name:'The village districts',line:p.seen.length+' of 4 found',text:'Districts you reached on foot stay on this device.',tale:{finds:p.districts.filter(d=>['homesteads','market','workshops','orchard'].includes(d.id)||p.seen.includes(d.id)).map(d=>p.seen.includes(d.id)?{got:true,name:d.label}:{name:'Still to find'})}}],
   'settings/account':[{id:'sanctuary-comfort',icon:'eye',name:'Headset comfort',line:'Turning, walking and seat in VR',group:'Lemurian Sanctuary',slot:p.sheets.comfort}]}},
  get options():Side['options']{return{
   'settings/graphics':{hint:'The village lowers its picture by itself when this device falls behind.',rows:[{type:'text',icon:'gem',name:'Quality',value:'Automatic'}]},
   'settings/sound':{hint:'The courtyard has the sounds of its water and leaves. The village is quiet for now.',rows:[{type:'text',icon:'sound',name:'Sound',value:'None here'}]},
   'settings/camera':{rows:[{type:'pick',icon:'eye',name:'View',value:String(p.overview?2:c.first?1:0),options:[{id:'0',name:'Behind'},{id:'1',name:'Your eyes'},{id:'2',name:'From above'}],set:((v:string)=>p.view(Number(v))) as never,redraw:true},{type:'range',icon:'journey',name:'Look speed',value:Math.round((c.sensitivity-.3)/1.7*100),set:((v:number)=>{c.sensitivity=.3+v/100*1.7}) as never},toggle('line','Reverse up and down',c.invert,v=>{c.invert=v})],reset:()=>{c.sensitivity=1;c.invert=false;c.yaw=0;c.pitch=0;p.view(0)}},
   'settings/controls':{hint:'These keys belong to the Sanctuary.',rows:[{type:'pick',icon:'keys',name:'Walking keys',value:c.layout,options:[{id:'wasd',name:'W A S D'},{id:'zqsd',name:'Z Q S D'},{id:'ijkl',name:'I J K L'}],set:((v:string)=>{p.keys();c.layout=v}) as never,redraw:true},...([['Shift','Run'],['Space','Jump'],['Q E','Turn'],['Mouse','Drag to look']] as const).map(([k,name])=>({type:'text' as const,icon:'keys',name,value:k}))],reset:()=>{p.keys();c.layout='wasd'}},
   'settings/comfort':{rows:[toggle('sit','Calmer turning',c.reduced,v=>{c.reduced=v}),{type:'do',icon:'eye',name:'This village in AR or VR',line:'Experimental. Not yet tried on every headset',value:'Open',run:go(p.xr)}],reset:()=>{c.reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches}}}},
 };
}
