// The Lost Star Calendar in the one game menu: its missions as the Journey, the way home, and where its save lives. The world
// draws its own screen and journal (hud.ts), so Escape, J and M stay its own.
import {goLand,type Row,type Side} from '../../game/new-menu/side';
import type {StarCalendar as Game} from './game';
import {current,doneCount,missionDone,MISSIONS} from './missions';
const WEAR:Side['wear']={gold:'#f0c479',ink:'#f6efdd',dim:'#cfc9b2',deep:'#0b0a07',glass:'#1d2a20',lift:'#2f4a38',on:'#1d1710',round:'6px'};
export function starSide(g:Game|null,leave:()=>void,account:boolean,gate=true):Side{
 const name='The Lost Star Calendar';if(!g)return{name,wear:WEAR,hud:()=>({goal:{icon:'sun',name,line:'The jungle opens'}})};
 const q=g.shared,now=current(q);
 return{name,wear:WEAR,hud:()=>({sheet:true}),busy:()=>g.hud.open,escape:()=>true,
  ways:{made:'The steps of its first version'},
  acts:{not:()=>g.body.swim||!g.body.ground?'Stand on firm ground first':g.S.mode!=='play'||g.S.talk?'Not now':null},
  rows:{
   'map/travel':!gate?[]:[{id:'lsc-home',icon:'out',name:'Back to Lemuria',line:'To the gate in Living Earth',text:'You leave the city. What you found and mended stays as it is.',acts:[{icon:'foot',gold:true,name:'Go back',run:goLand(leave)}],main:{name:'Go back',run:goLand(leave)}}],
   'journey/story':MISSIONS.map((m):Row=>{const done=missionDone(q,m),here=m===now;return{id:'lsc-m-'+m.id,icon:done?'check':'journey',name:done||here?m.title:'Not yet known',line:done?'Done':here?'Your next step':m.place,later:!done&&!here,group:'The Lost Star Calendar',text:done?m.after:here?m.tell:'Finish what comes before it first.',tale:{hint:'The city and its people are invented. '+(here?m.hint:'')}}}),
   'settings/account':[{id:'lsc-save',icon:'sun',name:'Your Star Calendar save',line:doneCount(q)+' of '+MISSIONS.length+' missions done',group:'The Lost Star Calendar',text:account?'Finished missions and field notes join your account practice save when capacity and sync allow. Settings and your place stay on this device. The account journey reset clears saved progress.':'Kept only in this browser. The journal’s settings can start the story again.'}]}};
}
