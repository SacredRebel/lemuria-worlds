// L61-07: the Start Game step of the arrival screen. Choose where to begin, then start.
// The Sanctuary starts inside the portal through the arrival screen's own entry (character save included);
// every other destination is an existing route. Practice only; no wallet, purchase or reward.
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Play} from 'lucide-react';
import {Button} from '../shared/ui/button';
import {DESTINATIONS,ago,destination,readStart,resumeLine,suggestedDestination,writeStart,type DestinationId} from './start-game';
import type {Campaign} from './sanctuary-campaign';
import type {JourneyContext} from './game-start';

export function StartGame({scope,campaign,context,hasJourney,disabled,onSanctuary}:{scope:string;campaign:Campaign;context:JourneyContext;hasJourney:boolean;disabled:boolean;onSanctuary:()=>void}){
 const navigate=useNavigate();
 const [last]=useState(()=>{try{return readStart(localStorage,scope)}catch{return null}});
 const [choice,setChoice]=useState<DestinationId>(()=>suggestedDestination(last));
 const chosen=destination(choice);
 function start(){
  try{writeStart(localStorage,scope,choice)}catch{/* the start record is an optional device note */}
  if(choice==='sanctuary')onSanctuary();else navigate(chosen.href);
 }
 return <section aria-labelledby="start-game" className="start-game rounded-xl border bg-[#102d28] p-3 text-[#f7f0df] sm:p-4 space-y-3" data-start-game={choice}>
  <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 id="start-game" className="text-lg font-semibold">Start Game</h3>
   <p role="status" aria-label="Save status" className="text-xs text-[#c9dfd1]">{last?'Last played '+destination(last.destination).title+' · '+ago(last.at):hasJourney?'Saved progress found on this device':'New game · progress saves on this device'}</p></div>
  {(hasJourney||last)&&<p className="text-sm" data-testid="resume-line">{resumeLine(campaign,last,context)}</p>}
  <fieldset><legend className="text-sm">Choose a destination</legend>
   <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{DESTINATIONS.map(d=><label key={d.id} className={'flex cursor-pointer gap-2 rounded-lg border p-2 text-sm '+(choice===d.id?'border-[#e3c689] bg-white/10':'border-white/25 hover:bg-white/5')}>
    <input type="radio" name="start-destination" value={d.id} checked={choice===d.id} onChange={()=>setChoice(d.id)} className="mt-1 accent-[#e3c689]"/>
    <span><strong className="block">{d.title}{d.id==='sanctuary'&&!hasJourney?' · recommended first':''}</strong><span className="block text-xs text-[#c9dfd1]">{d.summary}</span><span className="block text-[11px] text-[#e3c689]">{d.status} · about {d.minutes} min</span></span>
   </label>)}</div>
  </fieldset>
  <p className="text-xs" data-testid="first-activity">First activity: {chosen.firstActivity}</p>
  <Button className="w-full bg-[#e3c689] text-[#153b35] hover:bg-[#ecd6a2]" disabled={disabled} onClick={start}><Play className="mr-1 h-4 w-4"/>Start Game</Button>
 </section>;
}
