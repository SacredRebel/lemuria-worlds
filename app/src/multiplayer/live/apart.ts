// Nobody on top of somebody else: names on the screen, and people who arrive on the very same spot. Pure.
export type Box={x:number;y:number;w:number;h:number};
const over=(a:Box,b:Box,gap=2)=>a.x<b.x+b.w+gap&&b.x<a.x+a.w+gap&&a.y<b.y+b.h+gap&&b.y<a.y+a.h+gap;
/** Names of players, the nearest first. Each rises until it is free of the nearer ones and of what somebody is saying. */
export function rise(names:readonly Box[],words:readonly Box[]=[]):number[]{
 const set:Box[]=[...words],out:number[]=[];
 for(const n of names){let y=n.y;for(let i=0;i<12;i++){const hit=set.find(s=>over({...n,y},s));if(!hit)break;y=hit.y-n.h-4}set.push({...n,y});out.push(Math.round(n.y-y))}return out;
}
/** Which signs of villagers and places lie under a player's name and step back. */
export const under=(signs:readonly Box[],names:readonly Box[])=>signs.map(s=>names.some(n=>over(s,n)));
type P={x:number;z:number};
export const TOO_CLOSE=.8,ARRIVED_MS=25_000;
/** A free spot beside somebody who stands exactly where one has arrived, or null when there is room already. */
export function aside(me:P,others:readonly P[],seed:number):P|null{
 if(!others.some(o=>Math.hypot(o.x-me.x,o.z-me.z)<TOO_CLOSE))return null;
 for(const r of[1.5,2.6,3.8])for(let i=0;i<8;i++){const a=(seed+i*5)%8*Math.PI/4,q={x:me.x+Math.sin(a)*r,z:me.z+Math.cos(a)*r};if(others.every(o=>Math.hypot(o.x-q.x,o.z-q.z)>=1.3))return q}return null;
}
/** Both may arrive at once and see each other at once. One of the two waits longer, so only one of them moves. */
export const patience=(me:string,other:string)=>me>other?700:2600;
// ---- On the page ----
const box=(e:Element):Box=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}};
/** `near`: how far the one with this name is, so that the nearest keeps its place. */
export function tidyNames(near:(name:HTMLElement)=>number){
 const all=[...document.querySelectorAll<HTMLElement>('.live-tag')].filter(e=>e.dataset.seen!==undefined||e.dataset.says||e.dataset.speaking||e.dataset.state!=='online').sort((a,b)=>near(a)-near(b));
 const at=all.map(e=>{const b=box(e);return{...b,y:b.y+Number(e.dataset.up??0)}}),words=[...document.querySelectorAll('[data-testid=villager-talk]')].map(box),up=rise(at,words);
 all.forEach((e,i)=>{if(Number(e.dataset.up??0)===up[i])return;e.dataset.up=String(up[i]);e.style.translate=up[i]?'0 '+-up[i]+'px':''});
 const signs=[...document.querySelectorAll<HTMLElement>('.earth-sign,.earth-peer')],hid=under(signs.map(box),at.map((b,i)=>({...b,y:b.y-up[i]})));signs.forEach((e,i)=>e.toggleAttribute('data-under-name',hid[i]));
}
