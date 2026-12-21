import type {NavigateFunction} from 'react-router-dom';
const OPEN='lemuria:open';
/** The map panel frames the Black Mountain map, whose links may open this site inside that frame. A game inside the
 * game hands its address to the outer one instead of drawing a second screen. Only a frame of this same origin counts. */
export function outerGame():Window|null{
 for(let w:Window=window;w.parent!==w;){w=w.parent;try{if(w.location.origin===window.location.origin)return w}catch{/* another site's window */}}
 return null;
}
export function handToOuterGame(navigate:NavigateFunction){
 const outer=outerGame();
 if(outer){const {pathname,search,hash}=window.location;outer.dispatchEvent(new CustomEvent(OPEN,{detail:pathname+search+hash}));return}
 const open=(e:Event)=>{const to=(e as CustomEvent<unknown>).detail;if(typeof to==='string'&&/^\/(?!\/)/.test(to))navigate(to)};
 window.addEventListener(OPEN,open);return()=>window.removeEventListener(OPEN,open);
}
