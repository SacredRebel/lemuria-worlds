import {Link} from 'react-router-dom';
import {nextPracticeGoal,directionTo} from './game-start';
import type {Campaign} from './sanctuary-campaign';
import type {Portal} from '../worlds/future-earth/global-world';
import type {Position} from '../avatar-pack/higher-self';
export function GameObjective({campaign,position,portals,shared,connected}:{campaign:Campaign;position:Position;portals:Portal[];shared:boolean;connected:boolean}){
 const goal=nextPracticeGoal(campaign),target=goal.kind==='garden'?goal.target:goal.kind==='activity'?portals.find(p=>p.id===goal.portalId):undefined;
 return <section className="rounded-xl border bg-card p-3 space-y-2" aria-label="Current game objective"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span className="uppercase tracking-wider">Next quest · practice</span><span>{shared?(connected?'Shared room connected':'Shared room connecting / unavailable'):'Solo / local exploration'}</span></div><h3 className="font-semibold">{goal.title}</h3><p className="text-sm">{goal.detail}</p>{target&&<p className="text-sm font-medium">{directionTo(position.x,position.z,target)}</p>}<progress aria-label="Current quest progress" className="block h-2 w-full accent-emerald-600" max={goal.total} value={goal.progress}/><p className="text-xs text-muted-foreground">{goal.progress}/{goal.total} · Practice only; verified XP comes from reviewed contributions.</p>{goal.kind==='complete'&&<Link className="text-sm underline" to="/community-design?mission=soil-01#field-kit">Prepare real-world contribution</Link>}</section>
}
