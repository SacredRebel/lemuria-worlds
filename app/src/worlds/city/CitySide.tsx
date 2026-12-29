// The city in the one game menu: what stays on the screen, where one can be led, and its own settings.
import type {NavigateFunction} from 'react-router-dom';
import {goLand,type Option,type Row,type Side} from '../../game/new-menu/side';
import {readShared} from '../../menu/shared.mjs';
import {CitySound} from './sound';
import {worldOf} from '../../menu/worlds.mjs';
import type {Play} from './City';
import {doors,spots,type P2} from './plan';
const deg=(x:number,z:number)=>(Math.atan2(x,-z)*180/Math.PI+360)%360;
export function citySide({play,navigate,ready,setLevel,lead}:{play:Play;navigate:NavigateFunction;ready:boolean;setLevel:(q:'auto'|'light'|'full')=>void;lead:(to:P2,name:string)=>void}):Side{
 const m=play.mover,far=(p:P2)=>Math.round(Math.hypot(p.x-m.x,p.z-m.z)),near=[...spots].sort((a,b)=>far(a)-far(b))[0],walk=(p:P2,name:string)=>({icon:'foot',gold:true,name:'Walk me there',run:goLand(()=>lead(p,name))});
 const doorAt=(d:typeof doors[number])=>({x:d.x+Math.sin(d.yaw)*3.9,z:d.z+Math.cos(d.yaw)*3.9});void navigate;
 return{name:'Sanctuary',drawn:()=>ready,
  hud:()=>{const life=play.life,g=life?.goal,to=life?.target;return{goal:play.goal?{icon:'foot',name:'To '+play.goal,line:'Any step of your own takes over again'}:g?{icon:g.icon,name:g.name,line:g.line+(to&&far(to)>6?', '+far(to)+' m':'')}:{icon:'sacred',name:near?.name??'Sanctuary',line:near?.line},heading:deg(-Math.sin(play.view.yaw),-Math.cos(play.view.yaw)),marks:to?[{icon:g?.icon??'worlds',at:deg(to.x-m.x,to.z-m.z),goal:true}]:doors.filter(d=>far(d)<46).map(d=>({icon:'worlds',at:deg(d.x-m.x,d.z-m.z)})),
   act:play.offer?{icon:life?.offer?.icon??'hand',name:play.offer,run:()=>{play.hands?.press('use',true);window.setTimeout(()=>play.hands?.press('use',false),120)}}:null,hands:life?.mounts.on?.kind==='eagle'?{jump:{name:'Up',icon:'up'},run:{off:true},crouch:{name:'Down',icon:'down',need:true}}:{jump:{off:!!life?.mounts.on},run:{on:!!play.hands?.running(),name:life?.mounts.on?'Gallop':'Run'},crouch:{on:!!play.hands?.now.crouch,off:!!life?.mounts.on}}}},
  views:[{icon:'character',name:'Behind'},{icon:'eye',name:'Your eyes'}],view:()=>play.first?1:0,setView:i=>{play.first=i===1},
  moves:[{id:'wave',icon:'wave',name:'Wave'},{id:'HeartGreeting',icon:'heart',name:'Heart greeting'},{id:'sit',icon:'sit',name:'Meditation'}],move:id=>{play.drive={...play.drive,act:(id==='sit'?'sit':id) as never,actId:play.drive.actId+1}},
  thumbs:[{id:'jump',icon:'jump',name:'Jump'},{id:'run',icon:'run',name:'Run'},{id:'crouch',icon:'crouch',name:'Crouch'}],thumb:(id,down)=>play.hands?.press(id as 'jump',down),pad:{},rimRuns:true,
  get rows():Side['rows']{return{'map/places':[...spots.map((s):Row=>({id:'spot-'+s.id,icon:'sacred',name:s.name,line:far(s)+' m from you',group:'The city',text:s.line,acts:[walk(s.at,s.name)],main:walk(s.at,s.name)})),...doors.map((d):Row=>{const w=worldOf(d.id)!;return{id:'door-'+d.id,icon:'worlds',name:'Door to '+w.name,line:far(d)+' m from you',group:'The ten doors',text:w.line,acts:[walk(doorAt(d),'the door to '+w.name)],main:walk(doorAt(d),'the door to '+w.name)}})]}},
  get options():Side['options']{const s=readShared();return{'settings/graphics':{hint:'Automatic draws less when this device falls behind.',rows:[{type:'pick',icon:'gem',name:'Quality',value:s.quality??'auto',options:[{id:'auto',name:'Automatic'},{id:'light',name:'Light'},{id:'full',name:'Full'}],set:((v:'auto'|'light'|'full')=>setLevel(v)) as never,redraw:true} satisfies Option],reset:()=>setLevel('auto')},'settings/sound':{hint:'Water, leaves, birds, steps, and music at the evening fire. All of it is made here, no recordings.',rows:[{type:'range',icon:'sound',name:'Everything',value:CitySound.volume,set:((v:number)=>{CitySound.volume=v}) as never}],reset:()=>{CitySound.volume=35}},'settings/controls':{hint:'These keys belong to the Sanctuary.',rows:([['W A S D','Walk'],['Shift','Run'],['Space','Jump, up on the eagle'],['E','Talk, use, climb'],['Z','Crouch, down on the eagle'],['Mouse','Drag to look']] as const).map(([k,name])=>({type:'text' as const,icon:'keys',name,value:k}))}}}};
}
