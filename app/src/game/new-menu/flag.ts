// The new game menu (docs/tasks/NEW-INTERFACE.md in playground-app) is being built behind ?menu=new. Old and new never
// show together. The choice lasts for this tab, because the game changes its own address while it is played.
const KEY='lemuria-menu';
export function menuChoice(search:string,kept:string|null):'new'|'old'{const asked=new URLSearchParams(search).get('menu');return asked==='new'?'new':asked==='old'?'old':kept==='new'?'new':'old'}
export const NEW_MENU=(()=>{if(typeof window==='undefined')return false;let kept:string|null=null;try{kept=sessionStorage.getItem(KEY)}catch{/* storage blocked: lasts for this address */}
 const v=menuChoice(window.location.search,kept);try{sessionStorage.setItem(KEY,v)}catch{/* as above */}return v==='new'})();
