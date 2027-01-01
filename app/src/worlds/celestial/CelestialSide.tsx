// The Celestial Kingdom in the one game menu: its gates as the Journey, the way home, and where its save lives. The world draws
// its own screen, map and settings (ui.ts), so Escape and M stay its own.
import {goLand,type Row,type Side} from '../../game/new-menu/side';
import {ROBE_ACTS,robeWays} from '../../avatar-pack/robe-acts';
import type {Celestial as Game} from './game';
import {GATES} from './gates';
import {ISLES} from './plan';
const WEAR:Side['wear']={gold:'#f2c86b',ink:'#fdf6e6',dim:'#cfd6ee',deep:'#0b1440',glass:'#17235c',lift:'#2c3f8f',on:'#141a3a',round:'20px'};
export function celestialSide(g:Game|null,leave:()=>void,account:boolean,gate=true):Side{
 const name='The Celestial Kingdom';if(!g)return{name,wear:WEAR,hud:()=>({goal:{icon:'sun',name,line:'The islands gather'}})};
 const open=g.S.won?13:g.S.open;
 return{name,wear:WEAR,hud:()=>({sheet:true}),busy:()=>g.ui.isOpen(),escape:()=>true,
  ways:{made:'The swinging step of its first version',only:robeWays(true),why:'In the Celestial Kingdom you wear a long robe: the ways that need bent arms and knees are left out here.'},
  acts:{only:ROBE_ACTS,why:'Dances, yoga and training need knees and elbows that the robe of the kingdom does not show.',not:()=>g.body.mode!=='ground'?'Come down to the ground first':g.S.mode!=='play'||g.S.line>=0||g.S.ask?'Not now':null},
  rows:{
   'map/travel':!gate?[]:[{id:'cel-home',icon:'out',name:'Back to Lemuria',line:'To the gate in Living Earth',text:'You leave the islands. Every gate you opened stays open.',acts:[{icon:'foot',gold:true,name:'Go back',run:goLand(leave)}],main:{name:'Go back',run:goLand(leave)}}],
   'journey/story':GATES.map((m,i):Row=>({id:'cel-g-'+m.n,icon:i<open?'check':'journey',name:i<=open?m.title:'A gate still closed',line:i<open?'Open':i===open?'Your next gate':ISLES[m.isle].name,later:i>open,group:'The Twelve Celestial Gates',text:i<open?m.learned:i===open?'On '+ISLES[m.isle].name+', '+ISLES[m.isle].what+'.':'Open the gates before it first.',tale:{hint:'The kingdom is play. It gives no points, tokens or rewards.'}})),
   'settings/account':[{id:'cel-save',icon:'sun',name:'Your Celestial save',line:Math.min(12,open)+' of 12 gates open',group:'The Celestial Kingdom',text:account?'Opened gates join your account practice save when capacity and sync allow. Settings stay on this device. The account journey reset clears saved progress.':'Kept only in this browser. The kingdom’s own menu can start the journey again.'}]}};
}
