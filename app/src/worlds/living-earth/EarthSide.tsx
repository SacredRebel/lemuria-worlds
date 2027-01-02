// Living Earth in the one game menu (game/new-menu): what stays on the screen while walking, and this
// world's own pages as rows of the menu (the pages themselves are in LivingEarth.tsx).
import {bearing} from '../../game/start-game';
import type {ReactNode} from 'react';
import {doneRows,foundRows,missionRows,peopleRows,storyRows} from '../../game/new-menu/base-rows';
import type {Act,Option,Row,Side} from '../../game/new-menu/side';
import type {Target} from './interact';
import {ACTIONS,allowedKey,keyName,rebind,type Action,type Keys} from './input';
import {freshComfort,type Comfort,type Earth} from './save';
import type {KitMove} from '../../avatar-pack/motion-kit';
import {DESTINATIONS,person} from './tale/places';
import {TOUR} from './tale/arrival';
import {shownPlaces} from './tale/TalePanels';
import type {TaleGame} from './tale/useTale';
import type {View} from './view';

type At={x:number;z:number};
/** The five views of the menu, and which of this world's cameras each one is. */
const VIEW:[View,string,string][]=[['third','character','Behind'],['far','people','Further back'],['first','eye','Your eyes'],['drone','map','From above'],['free','wing','Free fly']];
const ACT_ICON:Record<string,string>={tide:'worlds',explore:'worlds',tale:'talk',bed:'leaf',plot:'leaf',station:'water',work:'build',place:'build',remove:'out',read:'book',photo:'picture',raise:'people',shared:'leaf',live:'people',animal:'foot'};
export type EarthParts={
 playing:boolean;arriving:string|null;/** The tide door's own card stands on the screen and asks the same thing. */tide:boolean;view:View;yaw:number;at:At;target:Target|null;use:()=>void;goView:(v:View)=>void;act:(a:Action)=>void;/** A thumb stays on a button: a longer jump. */hold:(a:Action,down:boolean)=>void;running:boolean;crouched:boolean;riding:boolean;move:(m:KitMove)=>void;shoot:()=>void;
 lead:{icon:string;name:string;line:string}|null;goal:(At&{label:string})|null;keys:Keys;comfort:Comfort;change:(f:(e:Earth)=>Earth)=>void;tale:TaleGame;earth:Earth;hud:()=>void;
 travel:(x:number,z:number,name:string,to?:At)=>void;film:()=>void;close:()=>boolean;/** Close the menu and bring the player to what is followed now. */toGoal:()=>void;together?:()=>void;mini:(c:HTMLCanvasElement)=>void;
 sheets:Record<'sights'|'map'|'plan'|'pack'|'gathered'|'community'|'lab'|'guide'|'journal'|'together'|'settings'|'vr',ReactNode>;openVr:()=>void;over:()=>void};
const onOff=(icon:string,name:string,value:boolean,set:(v:boolean)=>void,line?:string):Option=>({type:'pick',icon,name,line,value:value?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>set(v==='on')) as never});

/** Follow one practice mission; the story waits meanwhile. */
export const practise=(e:Earth,id:string):Earth=>({...e,followed:id,tale:{...e.tale,follow:'genesis'}});
export function earthSide(p:EarthParts):Side{
 const {comfort,tale,earth,travel,sheets}=p,set=(c:Partial<Comfort>)=>p.change(e=>({...e,comfort:{...e.comfort,...c}})),std=freshComfort(),back=<T extends unknown[]>(f:(...a:T)=>void)=>(...a:T)=>{f(...a);p.hud()};
 const line=(id:string)=>{const d=DESTINATIONS.find(q=>q.line===id);if(d)back(travel)(d.at.x,d.at.z,d.name,d.to)};
 const meet=(id:Parameters<typeof person>[0])=>{const q=person(id);back(travel)(q.at.x+2.2,q.at.z+2.2,q.name,q.at)};
 const row=(id:string,icon:string,name:string,line:string,slot:ReactNode,more?:Partial<Row>):Row=>({id,icon,name,line,slot,...more});
 return{
  name:'Living Earth',drawn:()=>!p.arriving,
  hud:()=>{if(!p.playing)return{};const heading=((-p.yaw*180/Math.PI)%360+360)%360,to=p.goal?bearing(p.at,p.goal):null,t=p.target;let act:Act|null=null;
   if(p.view==='flyover')act={icon:'foot',name:'Land and walk',run:()=>p.goView('third')};else if(t&&p.view!=='cinematic'&&!(t.kind==='tide'&&p.tide))act={icon:/^(Ride|Get off)/.test(t.label)?'horse':ACT_ICON[t.kind]??'wave',name:t.label+(t.detail?' · '+t.detail:''),run:'later'in t&&t.later||t.kind==='plot'&&!('act'in t&&t.act)?undefined:p.use};
   return{hands:{jump:{off:p.riding,name:p.view==='free'?'Up':'Jump'},sprint:{on:p.running,...(p.riding?{name:'Gallop',icon:'horse'}:{})},crouch:{off:p.riding,on:p.crouched,name:p.view==='free'?'Down':'Crouch'}},goal:p.arriving?{icon:'journey',name:p.arriving}:p.lead,heading,marks:to===null?[]:[{icon:p.lead?.icon??'journey',at:to,goal:true}],act,
    extra:[...(tale.tale.tour&&!tale.sheet&&p.view!=='free'&&p.view!=='flyover'&&!p.arriving?[{icon:'journey',name:'Guided visit: go on',run:tale.visit.here}]:[]),...(p.view==='free'?[{icon:'picture',name:'Save picture',run:p.shoot},{live:true,name:'Free fly. Choose another View to come down.'}]:[]),...(p.view==='cinematic'?[{icon:'foot',name:'End the film walk',run:()=>p.goView('third')}]:[])]}},
  views:VIEW.map(([,icon,name])=>({icon,name})),view:()=>VIEW.findIndex(v=>v[0]===p.view),setView:i=>p.goView(VIEW[i][0]),ownCamera:()=>p.view==='flyover'||p.view==='cinematic',
  pad:{jump:'A',use:'X',camera:'Y',sprint:'RT'},
  moves:[{id:'wave',icon:'wave',name:'Wave'},{id:'sit',icon:'sit',name:'Sit down'},{id:'dance',icon:'dance',name:'Sway'},{id:'dance2',icon:'dance',name:'Groove'},{id:'dance3',icon:'dance',name:'Playful'},{id:'dance4',icon:'dance',name:'Bold'},{id:'talk',icon:'talk',name:'Talk'},{id:'nod',icon:'talk',name:'Nod'},{id:'laugh',icon:'talk',name:'Laugh'},{id:'shrug',icon:'wave',name:'Shrug'},{id:'clap',icon:'wave',name:'Clap'},{id:'cheer',icon:'wave',name:'Cheer'}],
  move:id=>{if(id==='wave')p.act('wave');else p.move((id==='dance'?'dance1':id) as KitMove)},
  thumbs:[{id:'jump',icon:'jump',name:'Jump'},{id:'sprint',icon:'run',name:'Run'},{id:'crouch',icon:'crouch',name:'Crouch'}],thumb:(id,down)=>{if(id!=='sprint')p.hold(id as Action,down);if(down)p.act(id as Action)},mini:p.mini,
  get rows():Side['rows']{return{
   'map/places':[row('whole','map','The whole land','Every mark, by hand',sheets.map),row('plan','home','The masterplan','Twenty districts, and what each one is',sheets.plan),...shownPlaces(tale.tale).map(d=>({id:'to-'+d.line,icon:'home',name:d.name,line:'Destination',text:d.about,tale:undefined,nums:[[Math.round(Math.hypot(d.at.x-p.at.x,d.at.z-p.at.z))+' m','from you'] as [string,string]],acts:[{icon:'foot',gold:true,name:'Go there',run:()=>line(d.line)}],main:{name:'Go there',run:()=>line(d.line)},source:d.todo}))],
   'map/travel':[...([['gate','journey','Arrive through the main gateway','The first chapter: Arrival in Lemuria','You stand on the arrival lot, in front of the gateway. Ilan is waiting with tea. About half an hour, saved as you go.','Go to the gateway'],['guide','people','Guided visit',TOUR.length+' stops, with a few words at each','Your guide takes you from the gateway to the temple, the lake and the studios. Look around at any stop for as long as you like. No quests.','Begin the visit'],['free','foot','Explore freely','No quests and no markers','The land without a goal. Discoveries still count, and any quest can be followed again from the Journey.','Explore freely']] as const).map(([way,icon,name,line,text,go]):Row=>({id:'way-'+way,icon,name,line,text,group:'Ways to visit',acts:[{icon,gold:true,name:go,run:()=>{tale.begin(way);p.hud()}}],main:{name:go,run:()=>{tale.begin(way);p.hud()}}})),{id:'fly',icon:'wing',name:'Fly over the land',line:'A slow tour from the air',text:'The camera flies over the whole land. Land and walk whenever you like.',acts:[{icon:'wing',gold:true,name:'Set off',run:()=>{p.goView('flyover');p.hud()}}],main:{name:'Set off',run:()=>{p.goView('flyover');p.hud()}}},{id:'walkfilm',icon:'picture',name:'Cinematic walk',line:'Walk while the camera films',text:'You walk as always. The camera chooses its own places.',acts:[{icon:'foot',gold:true,name:'Set off',run:()=>{p.goView('cinematic');p.hud()}}],main:{name:'Set off',run:()=>{p.goView('cinematic');p.hud()}}},{id:'film',icon:'picture',name:'Make a film',line:'Set the shots yourself',text:'Place the camera, set its path and play it. Pictures and films stay on your device.',acts:[{icon:'picture',gold:true,name:'Open the film desk',run:()=>{p.film();p.hud()}}],main:{name:'Open the film desk',run:()=>{p.film();p.hud()}}}],
   'map/study':[{id:'note',icon:'note',name:'Take a field note',line:'Slope and water where you stand',text:earth.notes.length?'Your last notes: '+earth.notes.slice(-3).join(' · '):'A note holds the slope and the water where you stand.',acts:[{icon:'note',gold:true,name:'Take a note here',run:()=>{p.hud();p.act('note')}}],main:{name:'Take a note here',run:()=>{p.hud();p.act('note')}}},row('lab','study','Field lab','Soil, plants and water at this spot',sheets.lab),row('higher','spark','Higher Self','Your guide on the land',sheets.guide)],
   'journey/story':storyRows(tale.tale,tale.world,{play:p.hud,follow:q=>{tale.put(t=>({...t,follow:q.line}));p.toGoal()}}),
   'journey/people':[...peopleRows(tale.tale,{meet}),row('works','build','What the village builds','Work together, decide together',sheets.community,{group:'Community'}),{id:'together',icon:'people',name:'Play together',line:'Two windows, or a live room',group:'Community',slot:sheets.together,acts:p.together?[{icon:'people',name:'Who is here',run:p.together}]:undefined}],
   'journey/missions':missionRows(earth.progress,earth.followed,id=>{p.change(e=>practise(e,id));p.toGoal()}),
   'journey/found':[row('sights','home','Architectural discoveries',tale.found+' of '+tale.findable+' found',sheets.sights),...foundRows(tale.tale,line)],
   'journey/done':[...doneRows(tale.tale,tale.world),row('genesis','leaf','Field journal of Living Earth','Practice, wildlife, notes and tides',sheets.journal)],
   'character/pack':[row('gathered','leaf','Gathered and made','What you carry, tools and recipes',sheets.gathered),row('pieces','home','Garden and sanctuary','Seeds, pieces, name and colours',sheets.pack)],
   'settings/account':[row('save','lock','Your Living Earth save','Backup, checkpoints, every key',sheets.settings,{group:'Living Earth'}),{id:'over',icon:'leaf',name:'Start over',line:'A new game in Living Earth',group:'Living Earth',text:'Your garden, your sanctuary and unfinished steps begin again. You are asked once more before anything goes.',acts:[{icon:'leaf',name:'Start over',run:p.over}]}],
  }},
  get options():Side['options']{return{
   'settings/graphics':{hint:'Automatic lowers the picture when this device falls behind.',rows:[{type:'pick',icon:'gem',name:'Quality',value:comfort.detail,options:[{id:'auto',name:'Automatic'},{id:'light',name:'Low'},{id:'rich',name:'High'},{id:'ultra',name:'Ultra'}],set:((v:Comfort['detail'])=>set({detail:v})) as never},{type:'pick',icon:'gem',name:'Textures',line:'How fine stone, wood and cloth are up close. For High and Ultra',value:comfort.textures,options:[{id:'auto',name:'Automatic'},{id:'small',name:'Standard'},{id:'large',name:'Fine'}],set:((v:Comfort['textures'])=>set({textures:v})) as never}],reset:()=>set({detail:std.detail,textures:std.textures})},
   'settings/camera':{rows:[{type:'pick',icon:'eye',name:'View',value:p.view,options:VIEW.map(([id,,name])=>({id,name})),set:((v:View)=>p.goView(v)) as never},{type:'range',icon:'journey',name:'Look speed',value:Math.round((comfort.sensitivity-.3)/2.2*100),set:((v:number)=>set({sensitivity:Math.round((.3+v/100*2.2)*10)/10})) as never},onOff('line','Reverse up and down',comfort.invert,invert=>set({invert})),onOff('home','Your eyes indoors',comfort.indoorFirst,indoorFirst=>set({indoorFirst}))],reset:()=>{set({sensitivity:std.sensitivity,invert:std.invert,indoorFirst:std.indoorFirst});p.goView('third')}},
   'settings/controls':{hint:'These keys belong to Living Earth. Choose one, then press the new key. C, R and Tab stay with the menu.',rows:[...ACTIONS.filter(a=>!['journal','map','pack','guide','view'].includes(a.id)).map(a=>({type:'key' as const,id:a.id,icon:'keys',name:a.label,value:keyName(p.keys[a.id])})),onOff('wing','Hold to run',comfort.hold,hold=>set({hold}))],reset:()=>p.change(e=>({...e,keys:{},comfort:{...e.comfort,hold:std.hold}}))},
   'settings/sound':{rows:[{type:'range',icon:'sound',name:'Everything',value:Math.round(comfort.volume*100),set:((v:number)=>set({volume:v/100})) as never}],reset:()=>set({volume:std.volume})},
   'settings/comfort':{rows:[onOff('spark','Tips from your Higher Self',comfort.guide,guide=>set({guide})),onOff('sit','Calm camera',comfort.reduced,reduced=>set({reduced}),'The view in this land glides and sways less'),onOff('text','Larger words on the land',comfort.largeText,largeText=>set({largeText}),'Signs, names and your task while you walk'),{type:'do',icon:'eye',name:'Virtual reality',line:'This land in a headset. Not yet tried on a real one',value:'Open',run:p.openVr}],reset:()=>set({guide:std.guide,reduced:std.reduced,largeText:std.largeText})},
  }},
  setKey:(id,code)=>{if(!allowedKey(code))return false;const n=rebind(p.keys,id as Action,code);if(!n)return false;p.change(e=>({...e,keys:n}));return true},largeWords:comfort.largeText,rimRuns:true,
  escape:p.close,
 };
}
/** The round map: the land in its own colours, north up, about 420 m across. */
export function drawMini(c:HTMLCanvasElement,ground:{height:(x:number,z:number)=>number;far:(x:number,z:number)=>number;world:{channels:readonly(readonly number[])[];buildings:readonly{x:number;z:number}[]}},at:At,yaw:number,goal:At|null){
 const x=c.getContext('2d');if(!x)return;const n=58,span=420,step=span/n,img=x.createImageData(n,n);
 for(let r=0;r<n;r++)for(let q=0;q<n;q++){const X=at.x-span/2+q*step,Z=at.z-span/2+r*step,v=ground.far(X,Z),light=Math.max(.3,Math.min(1.35,.82+(v-ground.far(X-14,Z-14))*.06)),i=(r*n+q)*4;img.data[i]=104*light;img.data[i+1]=122*light;img.data[i+2]=80*light;img.data[i+3]=255}
 const small=document.createElement('canvas');small.width=small.height=n;small.getContext('2d')!.putImageData(img,0,0);const s=c.width/span,P=(a:number,b:number):[number,number]=>[c.width/2+(a-at.x)*s,c.height/2+(b-at.z)*s];
 x.imageSmoothingEnabled=true;x.drawImage(small,0,0,c.width,c.height);x.strokeStyle='#9fd0e0aa';x.lineWidth=3;for(const l of ground.world.channels){x.beginPath();for(let i=0;i<l.length;i+=2)x.lineTo(...P(l[i],l[i+1]));x.stroke()}
 x.fillStyle='rgba(248,242,226,.8)';for(const b of ground.world.buildings)if(Math.abs(b.x-at.x)<230&&Math.abs(b.z-at.z)<230){const [a,d]=P(b.x,b.z);x.fillRect(a-3,d-3,6,6)}
 if(goal){let [a,d]=P(goal.x,goal.z);const k=Math.hypot(a-c.width/2,d-c.height/2),R=c.width/2-14;if(k>R){a=c.width/2+(a-c.width/2)/k*R;d=c.height/2+(d-c.height/2)/k*R}x.fillStyle='#ffd34a';x.beginPath();x.arc(a,d,7,0,7);x.fill()}
 x.save();x.translate(c.width/2,c.height/2);x.rotate(-yaw);x.fillStyle='#fff';x.strokeStyle='rgba(6,24,22,.8)';x.lineWidth=2.5;x.beginPath();x.moveTo(0,-13);x.lineTo(9,10);x.lineTo(0,5);x.lineTo(-9,10);x.closePath();x.stroke();x.fill();x.restore();
}
