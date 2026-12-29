// What stands behind the open menu: one small, soft picture of the world as it was a moment ago. The world itself sleeps meanwhile and is
// covered. A blur over the living canvas would be worked out anew for every picture of the menu, which stopped slower computers for up to a second.
export type Stills={soft:HTMLCanvasElement;clear:HTMLCanvasElement};
export const makeStills=():Stills=>{const make=(name:string)=>{const c=document.createElement('canvas');c.className='nm-still '+name;c.setAttribute('aria-hidden','true');return c};return{soft:make('soft'),clear:make('clear')}};
/** The largest canvas of the scene in front. Called in the same frame the world has drawn, after it: its picture can still be read then. */
export function takeStill(s:Stills,scene:Element|null):boolean{
 const all=[...(scene?.querySelectorAll('canvas')??[])].filter(c=>c.width>200&&c.getClientRects().length),from=all.sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];if(!from)return false;
 const wide=from.clientWidth/Math.max(1,from.clientHeight);
 for(const[c,w,blur,shade]of[[s.soft,Math.round(150*Math.sqrt(wide)),2.2,.38],[s.clear,Math.round(420*Math.sqrt(wide)),1.2,.3]]as const){
  c.width=w;c.height=Math.max(1,Math.round(w/wide));const x=c.getContext('2d');if(!x)return false;x.filter=`blur(${blur}px)`;try{x.drawImage(from,-3,-3,c.width+6,c.height+6)}catch{return false}
  x.filter='none';x.fillStyle=`rgba(4,18,16,${shade})`;x.fillRect(0,0,c.width,c.height)}
 return true;
}
/** Two layers for the pictures of the start and of the wide pages: the next one is unpacked first, then fades in over the last. Nothing jumps when it arrives. */
export function backdrop(){
 const box=document.createElement('div'),layers=[0,1].map(()=>document.createElement('i'));box.className='nm-back';box.append(...layers);let on=0,now='',job=0;
 return{box,show(url:string,position:string,size:string){
  const key=url+position+size;if(key===now)return;now=key;const mine=++job;if(!url){for(const l of layers)l.dataset.on='';return}
  const put=()=>{if(mine!==job)return;const was=layers[on],next=layers[on^=1];next.style.backgroundImage=`url(${url})`;next.style.backgroundPosition=position;next.style.backgroundSize=size;next.style.zIndex='1';was.style.zIndex='0';next.dataset.on='1';window.setTimeout(()=>{if(mine===job)was.dataset.on=''},340)};
  const img=new Image();img.src=url;(img.decode?.()??Promise.resolve()).then(put,put)}};
}
