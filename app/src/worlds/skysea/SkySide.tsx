// Skysea in the one game menu (game/new-menu): its calls, its twelve finds, today's small things and its settings.
import {askInGame,goLand,type Option,type Row,type Side} from '../../game/new-menu/side';
import {ROBE_ACTS,robeWays} from '../../avatar-pack/robe-acts';
import {STOOP_THUMB,stoop,stooping} from '../../game/stoop';
import type {Skysea} from './game';
import {freshSave} from './plan';
type Settings=Skysea['save']['settings'];
const onOff=(icon:string,name:string,value:boolean,set:(v:boolean)=>void):Option=>({type:'pick',icon,name,value:value?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>set(v==='on')) as never});
export function skySide(g:Skysea|null,company:(()=>void)|null,village=false,accountProgress=false):Side{
 const deg=(x:number,z:number)=>(Math.atan2(x,-z)*180/Math.PI+360)%360,go=goLand;
 if(!g)return{name:'Skysea',drawn:()=>false,hud:()=>({goal:{icon:'water',name:'Skysea',line:'The sea is rising'}})};
 const d=g.desk,s=g.save.settings,std=freshSave().settings,tune=(p:Partial<Settings>)=>d.tune(p);
 return{
  name:'Skysea',drawn:()=>!document.querySelector('.sky-load'),
  hud:()=>{const t=d.goal(),offer=d.offer(),left=d.finds().filter(f=>!f.got).length;
   return{goal:t?{icon:'journey',name:t.name,line:[t.text,t.of>1?t.done+' of '+t.of:'',t.to?Math.round(t.to.d)+' m':''].filter(Boolean).join(' · ')}:{icon:'water',name:'Look around',line:left?left+' of 12 things to find':'Everything is found'},
    idle:g.S.mode==='ride'?['call']:[],hands:{run:{on:g.running()},crouch:{on:stooping(),off:g.S.mode!=='foot'}},heading:deg(Math.sin(g.S.yaw),Math.cos(g.S.yaw)),marks:t?.to?[{icon:'journey',at:deg(t.to.x-g.me.x,t.to.z-g.me.z),goal:true}]:[],act:offer?{icon:/ride|mount|get on|off/i.test(offer)?'horse':'wave',name:offer,run:()=>g.act('use')}:null,
    extra:d.card()?[]:[...(g.S.mode==='foot'&&!matchMedia('(pointer:coarse)').matches?[{icon:'horse',name:'Call the stag',run:()=>g.act('call')}]:[]),{icon:'sun',name:g.S.rest?'Wake up':'Let time pass',on:g.S.rest,run:()=>g.act('rest')}]}},
  views:[{icon:'character',name:'Behind'},{icon:'eye',name:'Your eyes'}],view:()=>g.S.first?1:0,setView:i=>{g.S.first=i===1},
  moves:[{id:'call',icon:'horse',name:'Call the stag'},{id:'rest',icon:'sun',name:'Rest and let time pass'}],move:id=>g.act(id),
  ways:{made:'The swinging step of its first version',only:robeWays(true),why:'In Skysea you wear a long robe and no arms show: the ways that need hands are left out here.'},
  acts:{only:ROBE_ACTS,why:'Dances, yoga and training need arms and knees that the robe of Skysea does not have.',not:()=>g.S.mode==='foot'?null:'Get off the stag first'},
  thumbs:[{id:'jump',icon:'jump',name:'Leap'},{id:'run',icon:'run',name:'Run'},{id:'call',icon:'horse',name:'Call the stag',short:'Call'},STOOP_THUMB],thumb:(id,down)=>{if(down)(id==='crouch'?stoop():g.act(id))},
  get rows():Side['rows']{const name='Back to the village',home:Row[]=d.leave&&village?[{id:'sky-home',icon:'out',name,line:'Through the door you came by',group:'Skysea',text:'You leave Skysea. What you found and answered stays with you.',acts:[{icon:'foot',gold:true,name:'Go back',run:go(d.leave)}],main:{name:'Go back',run:go(d.leave)}}]:[];return{
   'map/places':home,'map/travel':home,
   'journey/missions':d.calls().map((c):Row=>({id:'call-'+c.id,icon:c.done?'check':'water',name:c.title,line:c.now?'You are answering this now':c.done?'Answered':c.open?'A call to answer':'Opens after '+c.after+' others',later:!c.open,group:'Calls of Skysea',text:c.why,
    tale:{steps:c.open?c.steps.map(t=>({name:t,done:c.done})):undefined,learn:c.done?c.learned:undefined,hint:'Calls are play. They give no points, tokens or rewards.'},
    acts:c.now?[{icon:'out',name:'Set it down',run:go(d.setDown)}]:c.open?[{icon:'foot',gold:true,name:c.done?'Answer again':'Answer it',run:go(()=>g.take(c.id))}]:[],main:c.open&&!c.now?{name:'Answer it',run:go(()=>g.take(c.id))}:undefined})),
   'journey/found':[{id:'sky-finds',icon:'water',name:'Skysea',line:d.finds().filter(f=>f.got).length+' of 12 found',text:'Twelve things to find, on the sand and in the sky.',tale:{finds:d.finds().map(f=>f.got?{got:true,name:f.text}:{name:'Still hidden'})}}],
   'journey/done':[{id:'today',icon:'sun',name:'Today in Skysea',line:'Three small things, new each day',text:'Missing one costs nothing.',tale:{steps:d.today().map(t=>({name:t.text+(t.of>1&&!t.done?' · '+t.got+' of '+t.of+(t.unit?' '+t.unit:''):''),done:t.done}))}}],
   'journey/people':[{id:'sky-together',icon:'people',name:'Together in Skysea',line:'Everyone of your shared world who comes through',group:'Community',text:d.here(),acts:[...(company?[{icon:'people',name:'Who is here',run:go(company)}]:[]),...(d.share?[{icon:'people',name:d.share.on()?'Stop sharing':'Share with another tab',run:go(()=>d.share!.set(!d.share!.on()))}]:[])]}],
   'settings/account':[{id:'sky-forget',icon:'water',name:'Your Skysea save',line:g.save.found.length+' found, '+g.save.calls.length+' answered',group:'Skysea',text:accountProgress?'Completed calls and finds join your account practice save when capacity and sync allow. Use the account journey reset to clear progress.':'Forgetting makes the world new again on this device: every find and every answered call goes.',acts:accountProgress?[]:[{icon:'out',name:'Forget everything done',run:()=>void askInGame({name:'Forget everything done',text:'Forget every find and every answered call of Skysea on this device?',yes:'Forget everything',no:'Keep them',icon:'out',careful:true}).then(ok=>{if(ok)go(()=>d.forget())()})}]}]}},
  get options():Side['options']{return{
   'settings/graphics':{rows:[{type:'pick',icon:'gem',name:'Quality',value:s.quality,options:[{id:'auto',name:'Automatic'},{id:'light',name:'Light'},{id:'full',name:'Full'}],set:((v:Settings['quality'])=>tune({quality:v})) as never},onOff('line','Frame rate',s.fps,fps=>tune({fps}))],reset:()=>tune({quality:std.quality,fps:std.fps})},
   'settings/camera':{rows:[{type:'pick',icon:'eye',name:'View',value:g.S.first?'1':'0',options:[{id:'0',name:'Behind'},{id:'1',name:'Your eyes'}],set:((v:string)=>{g.S.first=v==='1'}) as never},{type:'range',icon:'journey',name:'Look speed',value:Math.round((s.look-.3)/2.2*100),set:((v:number)=>tune({look:.3+v/100*2.2})) as never},onOff('line','Reverse up and down',s.invert,invert=>tune({invert}))],reset:()=>{tune({look:std.look,invert:std.invert});g.S.first=false}},
   'settings/controls':{hint:'These keys belong to Skysea.',rows:([['W A S D','Walk, ride'],['Mouse','Look around'],['Shift','Run, gallop'],['Space','Leap'],['Q','Call the stag']] as const).map(([k,name])=>({type:'text' as const,icon:'keys',name,value:k}))},
   'settings/sound':{rows:[{type:'range',icon:'sound',name:'Everything',value:Math.round(s.volume*100),set:((v:number)=>tune({volume:v/100})) as never}],reset:()=>tune({volume:std.volume})},
   'settings/comfort':{rows:[onOff('sit','Calmer camera in Skysea',s.calm,calm=>tune({calm}))],reset:()=>tune({calm:std.calm})}}},
 };
}
