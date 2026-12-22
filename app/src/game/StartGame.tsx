// L61-07 / lane 4: the Start Game step of the arrival screen. One main button, one line under it, and the six
// destinations folded under "Choose another place". The Sanctuary starts inside the portal through the arrival
// screen's own entry (character save included); Black Mountain opens the real 3D map on its own site (a full
// navigation); the rest are existing routes. Practice only; no wallet, purchase or reward.
import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Play} from 'lucide-react';
import {Button} from '../shared/ui/button';
import {DESTINATIONS,ago,destination,readStart,resumeLine,suggestedDestination,writeStart,type DestinationId} from './start-game';
import {TWIN_MAP_URL} from './twin-transition';
import type {Campaign} from './sanctuary-campaign';
import type {JourneyContext} from './game-start';
import {accountSaveLine,useAccountSave,useStartGuard} from '../plugs/account-save';

export function StartGame({scope,campaign,context,hasJourney,hasCharacter,disabled,onSanctuary,onChooseCharacter,enterLabel}:{scope:string;campaign:Campaign;context:JourneyContext;hasJourney:boolean;hasCharacter:boolean;disabled:boolean;onSanctuary:()=>void;onChooseCharacter:()=>void;enterLabel:string}){
 const navigate=useNavigate();const account=useAccountSave();const accountLine=accountSaveLine(account.state);
 const [last]=useState(()=>{try{return readStart(localStorage,scope)}catch{return null}});
 const [choice,setChoice]=useState<DestinationId>(()=>suggestedDestination(last));
 const chosen=destination(choice);
 const returning=Boolean(last)||hasJourney;const {waiting,blind}=useStartGuard(returning);
 function start(){
  try{writeStart(localStorage,scope,choice)}catch{/* the start record is an optional device note */}
  if(choice==='sanctuary')onSanctuary();
  else if(choice==='black-mountain')window.location.assign(TWIN_MAP_URL);// another site: a full navigation, not the router
  else navigate(chosen.href);
 }
 const target=choice==='black-mountain'?'Opens the 3D map of Black Mountain on its own site. ':'';
 return <section aria-labelledby="start-game" className="start-game rounded-xl border bg-[#102d28] p-3 text-[#f7f0df] sm:p-4 space-y-2" data-start-game={choice}>
  <div className="flex flex-wrap items-baseline justify-between gap-x-2"><h3 id="start-game" className="text-lg font-semibold">Start Game</h3>
   <p role="status" aria-label="Save status" className="text-xs text-[#c9dfd1]">{last?'Last played '+destination(last.destination).title+' · '+ago(last.at):hasJourney?'Saved progress found on this device':'New game · progress saves on this device'}</p></div>
  {accountLine&&<p role="status" aria-label="Account save" data-testid="account-save" data-state={account.state} className="text-xs text-[#c9dfd1]">{accountLine}</p>}
  {account.guest&&<p className="flex flex-wrap items-center gap-2 text-sm"><span>This device has a journey you played as a guest.</span><Button variant="outline" className="min-h-11 border-[#e3c689] bg-transparent text-[#f7f0df] hover:bg-white/10" onClick={account.addGuest}>Add it to my account</Button></p>}
  {!hasCharacter&&<p className="flex flex-wrap items-center gap-2 text-sm" data-testid="choose-first"><span>First, choose your character. Then press Start Game.</span><Button variant="outline" className="min-h-11 border-[#e3c689] bg-transparent text-[#f7f0df] hover:bg-white/10" aria-haspopup="dialog" onClick={onChooseCharacter}>Choose your character</Button></p>}
  <Button className="min-h-11 w-full bg-[#e3c689] text-[#153b35] hover:bg-[#ecd6a2]" disabled={disabled||waiting} onClick={start}><Play className="mr-1 h-4 w-4"/>{returning?'Resume Game':blind?'Start a new game anyway':'Start Game'}</Button>
  {blind&&<p role="status" className="text-sm">Your account has not answered. If you start now, this becomes your saved place.</p>}
  {returning
   ?<p className="text-sm" data-testid="resume-line">{target}{resumeLine(campaign,last,context)}{last?' · last played '+ago(last.at):''}</p>
   :<p className="text-sm" data-testid="first-activity">{target}Goes to {chosen.title}. First activity: {chosen.firstActivity}</p>}
  <details className="rounded-lg border border-white/25 [&_summary::-webkit-details-marker]:hidden">
   <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-sm font-medium"><span>Choose another place</span><span aria-hidden="true" className="text-xs text-[#e3c689]">{chosen.title}</span></summary>
   <div className="space-y-2 p-3 pt-1">
    <fieldset><legend className="text-sm">Choose a destination</legend>
     <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{DESTINATIONS.map(d=><label key={d.id} className={'flex min-h-11 cursor-pointer gap-2 rounded-lg border p-2 text-sm '+(choice===d.id?'border-[#e3c689] bg-white/10':'border-white/25 hover:bg-white/5')}>
      <input type="radio" name="start-destination" value={d.id} checked={choice===d.id} onChange={()=>setChoice(d.id)} className="mt-1 accent-[#e3c689]"/>
      <span><strong className="block">{d.title}{d.id==='living-earth'&&!hasJourney?' · recommended first':''}</strong><span className="block text-xs text-[#c9dfd1]">{d.summary}</span><span className="block text-xs text-[#e3c689]">{d.status} · about {d.minutes} min</span></span>
     </label>)}</div>
    </fieldset>
    <p className="text-sm"><Link to="/worlds/black-mountain" className="inline-flex min-h-11 items-center underline">Read the Black Mountain Ranch proposal page</Link></p>
    {/* the same entry as the Sanctuary start, kept as a plain way in */}
    <Button variant="outline" className="min-h-11 w-full border-white/40 bg-transparent text-[#f7f0df] hover:bg-white/10" disabled={disabled} onClick={onSanctuary}>{enterLabel}</Button>
   </div>
  </details>
 </section>;
}
