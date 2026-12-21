import {useHumanAvatar} from './HumanAvatarContext';

/** One quiet line while the body downloads; plain words and a way to try again if it never arrives. */
export function CharacterArrival(){
 const {arrival,model,importStock}=useHumanAvatar();
 if(!arrival)return null;
 const h=arrival.failed?'6rem':'3rem'; // failed: room for two lines and the button on a phone
 // Its own strip: while it shows, the page and its pinned menus move down by the strip's height, so it covers nothing.
 return <div className="fixed inset-x-0 top-0 z-[80] flex items-center justify-center bg-background px-2" style={{height:h}}>
  <style>{`body{padding-top:${h}}header.fixed,.lemuria-topbar,.sticky.top-0{margin-top:${h}}.game-screen .sticky.top-0{margin-top:0}.game-screen{top:${h}}`}</style>
  <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 rounded-2xl border bg-card/95 px-3 py-1.5 text-center text-sm text-card-foreground shadow">
   {arrival.failed
    ?<><span>Your character could not arrive. {model?'Your current one stays.':'The simple figure stands in for now.'}</span><button type="button" className="min-h-8 font-medium underline" onClick={()=>void importStock(arrival.id)}>Try again</button></>
    :<span>Your character is arriving… <span aria-hidden="true" className="tabular-nums">{arrival.percent}%</span></span>}
  </p>
 </div>;
}
