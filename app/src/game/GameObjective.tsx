import {Link} from 'react-router-dom';
import type {ReactNode} from 'react';
import {nextPracticeGoal,directionTo,JOURNEY_CHAPTERS,type JourneyContext} from './game-start';
import type {Campaign} from './sanctuary-campaign';
import type {Portal} from '../worlds/future-earth/global-world';
import type {Position} from '../avatar-pack/higher-self';

/** The action label names where a journey link goes, so every objective says truthfully what it opens. */
export function linkLabel(href:string){const path=href.split('?')[0];return ({'/sanctuary':'Open the full Sanctuary','/worlds':'Open the Seven Worlds','/worlds/black-mountain':'Open the Black Mountain proposal','/worlds/residences':'Open the Founders Collection','/worlds/village':'Open Lemuria Village','/worlds/sacred':'Open the Sacred Collection','/worlds/masterworks':'Open the Masterworks','/world-builder':'Open the World Builder'} as Record<string,string>)[path]??'Open'}
/** The current journey objective: chapter, task, direction and progress. Practice only. */
export function GameObjective({campaign,context,position,portals,shared,connected,compact=false,onOpen,onAction,wayfinding}:{wayfinding?:(target:{x:number;z:number}|undefined,title:string)=>ReactNode;campaign:Campaign;context?:JourneyContext;position:Position;portals:Portal[];shared:boolean;connected:boolean;compact?:boolean;onOpen?:()=>void;onAction?:(kind:'social'|'contribution')=>void}){
 const goal=nextPracticeGoal(campaign,context);
 const target=goal.target??(goal.portalId?portals.find(p=>p.id===goal.portalId):undefined);
 const direction=target?directionTo(position.x,position.z,target):null;
 const action=goal.href?<Link className={compact?'mt-1 inline-block rounded-lg bg-[#e3c689] px-2 py-1 text-xs font-semibold text-[#153b35]':'text-sm underline'} to={goal.href}>{linkLabel(goal.href)}</Link>
  :goal.kind==='social'||goal.kind==='contribution'?<button type="button" className={compact?'mt-1 rounded-lg bg-[#e3c689] px-2 py-1 text-xs font-semibold text-[#153b35]':'text-sm underline'} onClick={()=>onAction?.(goal.kind as 'social'|'contribution')}>{goal.kind==='social'?'Open Meet':'Open real contribution board'}</button>:null;
 if(compact)return <section aria-label="Current journey objective" className="world-hud-quest rounded-xl border border-[#d8c392]/60 bg-[#102d28]/95 px-3 py-2 text-left text-sm text-white shadow-lg">
  <p className="text-[10px] uppercase tracking-wider text-[#e3c689]">{goal.kind==='complete'?goal.chapterTitle:'Chapter '+goal.chapter+'/'+JOURNEY_CHAPTERS+' · '+goal.chapterTitle}</p>
  <p className="font-semibold leading-snug" data-testid="quest-title">{goal.title}</p>
  {direction&&<p className="text-xs text-[#c9dfd1]">{direction}</p>}
  <progress aria-label="Chapter progress" className="mt-1 block h-1.5 w-full accent-emerald-400" max={goal.total} value={goal.progress}/>
  <div className="flex flex-wrap items-center gap-2">{action}{onOpen&&<button type="button" onClick={onOpen} className="mt-1 rounded-lg border border-white/30 px-2 py-1 text-xs">Journey</button>}</div>
  {wayfinding?.(target,goal.title)}
 </section>;
 return <section className="rounded-xl border bg-card p-3 space-y-2" aria-label="Current game objective"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span className="uppercase tracking-wider">{goal.kind==='complete'?goal.chapterTitle:'Chapter '+goal.chapter+' of '+JOURNEY_CHAPTERS+' · '+goal.chapterTitle}</span><span>{shared?(connected?'Shared room connected':'Shared room connecting / unavailable'):'Solo / local exploration'}</span></div><h3 className="font-semibold">{goal.title}</h3><p className="text-sm">{goal.detail}</p>{direction&&<p className="text-sm font-medium">{direction}</p>}<progress aria-label="Current quest progress" className="block h-2 w-full accent-emerald-600" max={goal.total} value={goal.progress}/><p className="text-xs text-muted-foreground">{goal.progress}/{goal.total} in this chapter · Practice only; verified XP comes from reviewed contributions on Playground.</p>{action}</section>
}
