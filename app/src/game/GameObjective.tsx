import {Link} from 'react-router-dom';
import {nextPracticeGoal,directionTo,JOURNEY_CHAPTERS,type JourneyContext} from './game-start';
import type {Campaign} from './sanctuary-campaign';
import type {Portal} from '../worlds/future-earth/global-world';
import type {Position} from '../avatar-pack/higher-self';

/** The action label names where a journey link goes, so every objective says truthfully what it opens. */
export function linkLabel(href:string){const path=href.split('?')[0];return ({'/sanctuary':'Open the full Sanctuary','/worlds':'Open the Seven Worlds','/worlds/black-mountain':'Open the Black Mountain proposal','/worlds/residences':'Open the Founders Collection','/worlds/village':'Open Lemuria Village','/worlds/sacred':'Open the Sacred Collection','/worlds/masterworks':'Open the Masterworks','/world-builder':'Open the World Builder'} as Record<string,string>)[path]??'Open'}
/** The current journey objective: chapter, task, direction and progress. Practice only. */
export function GameObjective({campaign,context,position,portals,shared,connected,onAction}:{campaign:Campaign;context?:JourneyContext;position:Position;portals:Portal[];shared:boolean;connected:boolean;onAction?:(kind:'social'|'contribution')=>void}){
 const goal=nextPracticeGoal(campaign,context);
 const target=goal.target??(goal.portalId?portals.find(p=>p.id===goal.portalId):undefined);
 const direction=target?directionTo(position.x,position.z,target):null;
 const action=goal.href?<Link className="text-sm underline" to={goal.href}>{linkLabel(goal.href)}</Link>
  :goal.kind==='social'||goal.kind==='contribution'?<button type="button" className="text-sm underline" onClick={()=>onAction?.(goal.kind as 'social'|'contribution')}>{goal.kind==='social'?'Open Meet':'Open real contribution board'}</button>:null;
 return <section className="rounded-xl border bg-card p-3 space-y-2" aria-label="Current game objective"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span className="uppercase tracking-wider">{goal.kind==='complete'?goal.chapterTitle:'Chapter '+goal.chapter+' of '+JOURNEY_CHAPTERS+' · '+goal.chapterTitle}</span><span>{shared?(connected?'Shared room connected':'Shared room connecting / unavailable'):'Solo / local exploration'}</span></div><h3 className="font-semibold">{goal.title}</h3><p className="text-sm">{goal.detail}</p>{direction&&<p className="text-sm font-medium">{direction}</p>}<progress aria-label="Current quest progress" className="block h-2 w-full accent-emerald-600" max={goal.total} value={goal.progress}/><p className="text-xs text-muted-foreground">{goal.progress}/{goal.total} in this chapter · Practice only; verified XP comes from reviewed contributions on Playground.</p>{action}</section>
}
