import {useHumanAvatar} from './HumanAvatarContext';

/** One quiet line while the body downloads; plain words and a way to try again if it never arrives. */
export function CharacterArrival(){
 const {arrival,model,importStock}=useHumanAvatar();
 if(!arrival)return null;
 return <div className="pointer-events-none fixed inset-x-2 top-2 z-[80] flex justify-center">
  <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 rounded-full border bg-card/95 px-3 py-1.5 text-center text-sm text-card-foreground shadow">
   {arrival.failed
    ?<><span>Your character could not arrive. {model?'Your current one stays.':'The simple figure stands in for now.'}</span><button type="button" className="pointer-events-auto min-h-8 font-medium underline" onClick={()=>void importStock(arrival.id)}>Try again</button></>
    :<span>Your character is arriving… <span aria-hidden="true" className="tabular-nums">{arrival.percent}%</span></span>}
  </p>
 </div>;
}
