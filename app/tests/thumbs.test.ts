// The buttons of a phone: which show, where they sit, what a player keeps.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {BUTTONS,cleanButtons,layout,moveButton,readButtons,setShown,shows,writeButtons,flick,rest,rubber,spring} from '../src/menu/thumbs.mjs';
const store=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)} as unknown as Storage};
type Spot={x:number;y:number;d:number};
const sizes=[[320,568],[360,740],[390,780],[430,932],[667,375],[844,390],[932,430],[820,1180],[1180,820]] as const,sets=[['jump','run','crouch'],['jump','sprint','dash'],['jump','run','sit'],['jump','run','call'],['jump','run'],[]];
describe('the buttons for the thumbs',()=>{
 it('makes Run the largest and leaves Crouch out until it is wanted',()=>{const kept=cleanButtons({});expect(shows(kept,'run')).toBe(true);expect(shows(kept,'crouch')).toBe(false);expect(shows(setShown(kept,'crouch',true),'crouch')).toBe(true);expect(shows(setShown(kept,'sprint',false),'run')).toBe(false);const at=layout({w:390,h:780,thumbs:['jump','sprint','dash']}) as Record<string,Spot>;expect(at.sprint.d).toBeGreaterThan(at.jump.d);expect(at.sprint.x).toBeGreaterThan(at.jump.x)});
 it('keeps every button on the screen, apart from the others and clear of the walking thumb, in every size',()=>{for(const [w,h] of sizes)for(const thumbs of sets)for(const mini of [true,false])for(const edge of w<h?[{},{top:47,bottom:34}]:[{},{left:47,right:47,bottom:21}]){const at=layout({w,h,thumbs,tools:mini?['bag','view','rest']:['map','bag','view','rest'],mini,edge,prompt:[160,50]}) as Record<string,Spot>,all=Object.entries(at);
  for(const [id,p] of all)if(id!=='use'){expect(p.x-p.d/2,`${id} ${w}x${h}`).toBeGreaterThanOrEqual(0);expect(p.x+p.d/2).toBeLessThanOrEqual(w);expect(p.y+p.d/2).toBeLessThanOrEqual(h);expect(p.y-p.d/2).toBeGreaterThanOrEqual(0);if(p.y>h-160)expect(p.x-p.d/2,`${id} ${w}`).toBeGreaterThan(Math.min(150,w*.46))}
  for(let i=0;i<all.length;i++)for(let k=i+1;k<all.length;k++){const [a,p]=all[i],[b,q]=all[k];if(a==='use'||b==='use')continue;expect(Math.hypot(p.x-q.x,p.y-q.y),`${a} ${b} ${w}x${h}`).toBeGreaterThan((p.d+q.d)/2)}}});
 it('keeps an own place for each way of holding the phone, and forgets it again',()=>{const s=store();let k=moveButton(readButtons(s),'jump',100,400,390,780);writeButtons(k,s);k=readButtons(s);expect(layout({w:390,h:780,thumbs:['jump','run'],kept:k}).jump).toMatchObject({x:100,y:400,moved:true});expect(layout({w:844,h:390,thumbs:['jump','run'],kept:k}).jump.moved).toBe(false);writeButtons({},s);expect(s.getItem(BUTTONS)).toBeNull()});
 it('takes nothing strange from the record',()=>{expect(cleanButtons({on:['crouch','<b>',4],off:['crouch','jump'],size:9,at:{tall:{jump:[2000,3],run:[1,2]},wide:7}})).toEqual({v:1,on:['crouch'],off:['jump'],size:1,at:{tall:{run:[1,2]},wide:{}}})});
});
describe('a page that follows the finger',()=>{
 it('goes where a flick is thrown, never further than the next place, and back after a small pull',()=>{
  expect(rest([0,280,780],200,0,1)).toBe(280);expect(rest([0,280,780],250,-1500,1)).toBe(0);expect(rest([0,280,780],20,6000,0)).toBe(280);expect(flick(100,0)).toBe(100)});
 it('follows less and less past the end, and comes to rest without swinging over, with the speed of the hand',()=>{
  expect(rubber(100,200)).toBeLessThan(100);expect(rubber(400,200)/400).toBeLessThan(rubber(100,200)/100);
  let s={x:0,v:0},most=0;for(let i=0;i<90;i++){s=spring(s.x,s.v,100,1/60);most=Math.max(most,s.x)}expect(most).toBeLessThanOrEqual(100);expect(s.x).toBeCloseTo(100,1);
  expect(spring(0,900,100,1/60).x).toBeGreaterThan(spring(0,0,100,1/60).x)});
});

describe('the free spot for three actions',()=>{
 const css=readFileSync(new URL('../src/menu/menu.css',import.meta.url),'utf8'),px=(re:RegExp)=>css.match(re)!.slice(1).map(Number),[d]=px(/--actions-d: (\d+)px/),[gap]=px(/--actions-gap: (\d+)px/),[right]=px(/--actions-right: calc\((\d+)px \+ env/),[rise,room]=px(/--actions-bottom: calc\((\d+)px \* var\(--thumbs-z, 1\) \+ (\d+)px/),[beside,off]=px(/--actions-right: calc\((\d+)px \* var\(--thumbs-z, 1\) \+ (\d+)px/),[low]=px(/--actions-bottom: calc\((\d+)px \+ var/);
 it('is at least 44 px a button and touches no thumb button and not the golden one, upright and sideways, at every size',()=>{expect(d).toBeGreaterThanOrEqual(44);
  for(const [w,h] of [[360,740],[390,844],[430,932],[740,360],[844,390],[932,430]] as const)for(const size of [1,1.15,1.3])for(const thumbs of [['jump','run'],['jump','run','sit'],['jump','sprint','dash','crouch']]){const wide=w>h,edge=wide?{left:47,right:47,bottom:21}:{top:47,bottom:34},at=layout({w,h,thumbs,edge,kept:cleanButtons({size}),prompt:[190,50]}) as Record<string,Spot>,er=wide?47:0,eb=wide?21:34;
   const r=w-er-(wide?beside*size+off:right),b=h-eb-(wide?low:rise*size+room),l=r-3*d-2*gap,t=b-d;expect(l).toBeGreaterThan(wide?150+47:0);
   for(const [id,q] of Object.entries(at)){const hw=id==='use'?95:q.d/2,hh=id==='use'?25:q.d/2,free=q.x+hw<=l||q.x-hw>=r||q.y+hh<=t||q.y-hh>=b;expect(free,`${id} ${w}x${h} size ${size}`).toBe(true)}}});
});
