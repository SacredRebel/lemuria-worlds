// Menus by gamepad: the D-pad or left stick moves between buttons, A presses, B closes. Arrow keys move the same way.
import {useEffect,useRef} from 'react';
const all=(box:Element)=>[...box.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,summary')].filter(e=>e.offsetParent!==null);
export function step(box:Element,dx:number,dy:number){
 const list=all(box),now=document.activeElement as HTMLElement|null;if(!list.length)return;if(!now||!list.includes(now)){(list.find(e=>e.tagName!=='A'&&!/^Close /.test(e.getAttribute('aria-label')??''))??list[0]).focus();return}
 const a=now.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;let best:HTMLElement|null=null,least=1e9;
 for(const e of list){if(e===now)continue;const b=e.getBoundingClientRect(),ex=b.x+b.width/2-x,ey=b.y+b.height/2-y,along=ex*dx+ey*dy;if(along<4)continue;const d=along+Math.abs(dx?ey:ex)*2.2;if(d<least){least=d;best=e}}
 best??=list[(list.indexOf(now)+(dx+dy>0?1:list.length-1))%list.length];best.focus();best.scrollIntoView({block:'nearest'});
}
export function usePadMenu(open:boolean,close:()=>void){
 const shut=useRef(close);shut.current=close;
 useEffect(()=>{if(!open)return;const box=()=>document.querySelector('.earth-sheet');let held:string|null='first',again=0;// 'first': the button that opened this menu is still down
  const read=()=>{let pad:Gamepad|undefined;try{if(!document.hidden)pad=Array.from(navigator.getGamepads?.()??[]).find((g):g is Gamepad=>Boolean(g?.connected&&g.mapping==='standard'))}catch{/* gamepads blocked */}if(!pad)return;const b=(i:number)=>Boolean(pad!.buttons[i]?.pressed),x=pad.axes[0]??0,y=pad.axes[1]??0;
   const now=b(12)||y<-.6?'up':b(13)||y>.6?'down':b(14)||x<-.6?'left':b(15)||x>.6?'right':b(0)?'a':b(1)?'b':b(2)?'other':null,t=performance.now();if(held==='first'){if(!now)held=null;return}
   if(now===held&&!(now&&now.length>2&&t>again))return;const fresh=now!==held;held=now;const el=box();if(!now||!el)return;again=t+(fresh?420:140);
   if(now==='a'){const f=document.activeElement as HTMLElement|null;if(f&&f!==el&&el.contains(f))f.click();else step(el,0,1)}else if(now==='b')shut.current();else if(now!=='other'){const f=document.activeElement;if(f instanceof HTMLInputElement&&f.type==='range'&&(now==='left'||now==='right')){const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;const n=fresh?1:Math.max(1,Math.round((Number(f.max)-Number(f.min))/Number(f.step||1)/25));/* held: across in under four seconds */if(now==='left')f.stepDown(n);else f.stepUp(n);const v=f.value;set.call(f,v);f.dispatchEvent(new Event('input',{bubbles:true}));return}step(el,now==='left'?-1:now==='right'?1:0,now==='up'?-1:now==='down'?1:0)}};
  const timer=window.setInterval(read,40),key=(e:KeyboardEvent)=>{const el=box();if(!el||e.altKey||e.ctrlKey||e.metaKey||(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea')))return;const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!v)return;e.preventDefault();step(el,v[0],v[1])};
  window.addEventListener('keydown',key);return()=>{window.clearInterval(timer);window.removeEventListener('keydown',key)}},[open]);
}
