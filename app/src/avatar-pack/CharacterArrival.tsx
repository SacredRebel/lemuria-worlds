import {useHumanAvatar} from './HumanAvatarContext';

/** One quiet line while the body downloads; plain words and a way to try again if it never arrives. */
export function CharacterArrival(){
 const {arrival,model,importStock}=useHumanAvatar();
 if(!arrival)return null;
 // It lies over the land under the compass and takes no room of its own; only "Try again" takes the pointer.
 return <div className="pointer-events-none fixed inset-x-0 top-[72px] z-[55] flex justify-center px-3">
  <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 rounded-[2px] border border-[#ecd08f]/40 bg-[#09221e]/90 px-4 py-1.5 text-center text-sm text-[#f8f2e2]">
   {arrival.failed
    ?<><span>Your character could not arrive. {model?'Your current one stays.':'The simple figure stands in for now.'}</span><button type="button" className="pointer-events-auto min-h-11 font-medium underline" onClick={()=>void importStock(arrival.id)}>Try again</button></>
    :<span>Your character is arriving… <span aria-hidden="true" className="tabular-nums">{arrival.percent}%</span></span>}
  </p>
 </div>;
}
