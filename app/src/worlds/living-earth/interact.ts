// What the player can use from where they stand, and where the compass should point. Pure.
import {bedSpots,species,STATIONS,stage,suggestTool,TOOLS,work,type Garden,type SpeciesId,type StationId,type Tool} from './garden';
import {settling,stageOf,strength,workOf,type Civic,type WorkId} from './civic';
import {canRaise,PARTS} from './coop';
import {canPlace,cellOf,itemAt,piece,SIDE,span,type Item,type PieceId,type Plot} from './plot';
import type {Area,EarthWorld} from './terrain';
import {toWorld} from './terrain';
import type {TaleTarget} from './tale/reach';
import type {Channels} from './scatter';
import {ACT_NAMES,crop,patchAt,patchLine,PLOT_NAMES,spotOf,suggestAct,workPatch,type Act,type Patch} from './nature/plots';
export type Target=TaleTarget
 |{kind:'animal';act:'ride'|'greet'|'off';label:string;detail:string}
 |{kind:'plot';k:number;act:Act|null;ok:boolean;label:string;detail:string}
 |{kind:'bed';bed:number;tool:Tool;label:string;detail:string}|{kind:'station';id:StationId;label:string;detail:string}
 |{kind:'place';item:Item;ok:boolean;label:string;detail:string}|{kind:'remove';index:number;label:string;detail:string}
 |{kind:'work';id:WorkId;label:string;detail:string;/** The last stage settles until tomorrow: the sign says so, and offers no key. */later?:boolean}|{kind:'raise';ok:boolean;label:string;detail:string}
 |{kind:'shared';bed:number;label:string;detail:string}|{kind:'photo';label:string;detail:string}|{kind:'read';area:Area;label:string;detail:string}|{kind:'tide';id:string;label:string;detail:string}|{kind:'explore';id:string;label:string;detail:string}|{kind:'live';activity:string;step:string;label:string;detail:string};
type P={x:number;z:number};
const within=(p:P,q:P,r:number)=>Math.hypot(p.x-q.x,p.z-q.z)<=r;
export const inPlot=(w:EarthWorld,p:P,pad=0)=>Math.abs(p.x-w.grounds.sanctuary.x)<=SIDE/2+pad&&Math.abs(p.z-w.grounds.sanctuary.z)<=SIDE/2+pad;
export const inGarden=(w:EarthWorld,p:P,pad=0)=>Math.abs(p.x-w.grounds.garden.x)<=w.grounds.garden.r+pad&&Math.abs(p.z-w.grounds.garden.z)<=w.grounds.garden.r+pad;
/** The shared row, only there while playing together. */
export const sharedSpots=Array.from({length:8},(_,i)=>({x:-7+2*i,z:-8.5}));
export const AREA_REACH=28;

export function findTarget(s:{world:EarthWorld;at:P;yaw:number;garden:Garden;plot:Plot;tool:Tool|null;seed:SpeciesId;piece:PieceId;turn:0|1|2|3;free:boolean;indoors:boolean;shared:boolean;civic?:Civic;/** The shared frame, while a session is open. */frame?:{parts:readonly string[];me:string;others:number}|null;/** The regenerative plots: what grows, the chosen tool and what would be planted in each plot. */farm?:{patches:readonly Patch[];tank:number;act:Act|null;pick:(k:number)=>string}|null}):Target|null{
 if(s.free)return{kind:'photo',label:'Frame this view',detail:'Moves the camera only. You stay where you are.'};
 if(s.indoors)return null;
 const g=s.world.grounds.garden,here={x:s.at.x-g.x,z:s.at.z-g.z};
 if(inGarden(s.world,s.at,3)){
  const st=STATIONS.filter(q=>within(here,q,2.3)).sort((a,b)=>Math.hypot(here.x-a.x,here.z-a.z)-Math.hypot(here.x-b.x,here.z-b.z))[0];
  if(st)return{kind:'station',id:st.id,label:{tank:'Fill the watering can',heap:'Take compost and mulch',bench:'Rest until morning',table:'Share a basket'}[st.id],detail:st.label};
  const row=s.shared?sharedSpots.map((q,k)=>({k,d:Math.hypot(q.x-here.x,q.z-here.z)})).filter(q=>q.d<1.9).sort((a,b)=>a.d-b.d)[0]?.k??-1:-1;
  if(row>=0)return{kind:'shared',bed:row,label:'Tend shared bed '+(row+1),detail:'Everyone in this session sees it'};
  // Reach a little ahead of the feet, so facing a bed chooses it.
  const reach={x:here.x+Math.sin(s.yaw)*.7,z:here.z+Math.cos(s.yaw)*.7};
  const i=bedSpots.map((b,k)=>({k,d:Math.hypot(b.x-reach.x,b.z-reach.z)})).sort((a,b)=>a.d-b.d)[0];
  if(i.d<2.9){const tool=s.tool??suggestTool(s.garden,i.k),b=s.garden.beds[i.k],t=TOOLS.find(q=>q.id===tool)!.label;
   return{kind:'bed',bed:i.k,tool,label:t+(tool==='plant'?' '+species(s.seed).name.toLowerCase():''),detail:'Bed '+(i.k+1)+' · '+(b.crop?species(b.crop).name+', '+stage(b).toLowerCase():'empty')+(work(s.garden,i.k,tool,s.seed).ok?'':' · not possible now')}}
 }
 if(inPlot(s.world,s.at,1.5)){
  const o=s.world.grounds.sanctuary,c=cellOf(s.at.x-o.x+Math.sin(s.yaw)*1.9,s.at.z-o.z+Math.cos(s.yaw)*1.9),k=itemAt(s.plot,c.x,c.z);
  if(k>=0)return{kind:'remove',index:k,label:'Take back '+piece(s.plot.items[k].piece).label.toLowerCase(),detail:'It returns to your pack'};
  const size=span({piece:s.piece,turn:s.turn}),item:Item={piece:s.piece,turn:s.turn,x:c.x-Math.floor((size.w-1)/2),z:c.z-Math.floor((size.d-1)/2)},r=canPlace(s.plot,item);
  if(c.x>=0&&c.z>=0&&c.x<SIDE&&c.z<SIDE)return{kind:'place',item,ok:r.ok,label:'Place '+piece(s.piece).label.toLowerCase(),detail:r.why};
 }
 const f=s.farm,k=f?patchAt(s.world.farm,s.at,s.yaw):null;
 if(f&&k!==null){const p=f.patches[k],{plot,i}=spotOf(k),act=f.act??suggestAct(p,f.tank),where=PLOT_NAMES[plot]+' '+(i+1)+' · '+patchLine(p);
  if(!act)return{kind:'plot',k,act:null,ok:false,label:p.crop?crop(p.crop).name+' is doing well':'Nothing to do here',detail:where};
  const r=act==='water'&&f.tank<1?{ok:false}:workPatch(p,plot,act,f.pick(k));return{kind:'plot',k,act,ok:r.ok,label:ACT_NAMES[act]+(act==='plant'?' '+crop(f.pick(k)).name.toLowerCase():act==='harvest'&&p.crop?' '+crop(p.crop).name.toLowerCase():''),detail:where+(r.ok?'':' · not possible now')}}
 const site=(s.world.civic??[]).filter(q=>within(s.at,q,q.r+2.5)).sort((a,b)=>Math.hypot(a.x-s.at.x,a.z-s.at.z)-Math.hypot(b.x-s.at.x,b.z-s.at.z))[0];
 if(site?.id==='commons'){const f=s.frame;if(f&&f.parts.length<PARTS){const ok=f.others>0&&canRaise(f.parts,f.me);return{kind:'raise',ok,label:'Raise part '+(f.parts.length+1)+' of '+PARTS,detail:!f.others?'Needs another traveller here':ok?'Your turn':'Their turn: you set the last part'}}}
 else if(site&&s.civic){const id=site.id as WorkId,w=workOf(id),n=stageOf(s.civic,id);if(n>0&&n<3&&settling(s.civic,s.garden,id))return{kind:'work',id,label:w.stages[n]+' tomorrow',detail:w.name+' · stage '+(n+1)+' of 3 · today’s work settles',later:true};return{kind:'work',id,label:n<3?w.stages[n]:w.name,detail:n<3?w.name+' · stage '+(n+1)+' of 3'+(w.uses[n]?' · uses 1 '+(w.uses[n]==='basket'?'harvest basket':w.uses[n]):''):w.grows&&strength(s.civic,id)<1?'Planted and growing':'Finished'}}
 const a=s.world.areas.find(q=>within(s.at,q,4));
 return a?{kind:'read',area:a,label:'Read the marker',detail:a.name}:null;
}

/** A place in the world for a mission step's `where`, or null when it can be done anywhere. */
export function whereIs(where:string|null,world:EarthWorld,at:P,areas:readonly string[],channels:Channels):{x:number;z:number;label:string}|null{
 if(!where)return null;
 const b=world.buildings.find(q=>q.id===where);
 if(b){const p=toWorld({x:0,z:b.d/2+4},b);return{...p,label:b.name}}
 if(where==='garden')return{x:world.grounds.garden.x,z:world.grounds.garden.z,label:'Garden'};
 if(where.startsWith('farm:')){const q=world.farm?.find(v=>v.id===where.slice(5));return q?{x:q.x,z:q.z,label:PLOT_NAMES[q.id]}:null}
 if(where==='sanctuary')return{x:world.grounds.sanctuary.x,z:world.grounds.sanctuary.z,label:'Your sanctuary'};
 if(where.startsWith('work:')||where==='commons'){const id=where.replace('work:',''),q=world.civic?.find(c=>c.id===id);return q?{x:q.x,z:q.z,label:id==='commons'?'The commons':workOf(id as WorkId).name}:null}
 if(where.startsWith('folder:')){const f=where.slice(7),q=world.buildings.filter(v=>(v as {folder?:string}).folder===f).sort((m,n)=>Math.hypot(m.x-at.x,m.z-at.z)-Math.hypot(n.x-at.x,n.z-at.z))[0];return q?whereIs(q.id,world,at,areas,channels):null}
 if(where==='channel'){const c=channels.nearest(at.x,at.z);return Number.isFinite(c.d)?{x:c.x,z:c.z,label:'Drainage line'}:null}
 const near=where==='nearest-area'?[...world.areas].filter(a=>!areas.includes(a.id)).sort((a,b)=>Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z))[0]:world.areas.find(a=>a.id===where);
 return near?{x:near.x,z:near.z,label:near.name}:null;
}
/** What a field note can record here. */
/** What a field note is about. Never empty: a note on a middling slope counts as a note too. */
export function noteTopics(steepness:number,channel:number):('gentle'|'middling'|'steep'|'channel')[]{
 return[...(channel<9?['channel'] as const:[]),...(steepness<.12?['gentle'] as const:steepness>.35?['steep'] as const:['middling'] as const)];
}
export const degrees=(rise:number)=>Math.round(Math.atan(rise)*180/Math.PI);
