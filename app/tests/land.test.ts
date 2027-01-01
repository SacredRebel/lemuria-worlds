import {describe,expect,it} from 'vitest';
import {apply,CELL,heightAt,load,newLand,NX,NZ,PLOT,save,STEP,stoneAt,thirsty,treeSize,type Land,type Wish} from '../src/land/land.mjs';

const at={x:-35,z:-3},from={x:-35,z:-4.3};
const go=(s:Land,w:Partial<Wish>)=>{const r=apply(s,{do:'dig',at,from,day:10,...w});if(!r.state)throw Error(r.no);return r.state};
const steepest=(s:Land)=>{let m=0;for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const k=j*NX+i,h=s.h;for(const[dx,dz]of[[h[k+1]-h[k],h[k+NX]-h[k]],[h[k+NX+1]-h[k+NX],h[k+NX+1]-h[k+1]]])m=Math.max(m,Math.atan(Math.hypot(dx,dz)*STEP/CELL)*180/Math.PI)}return m};

describe('land one can dig',()=>{
 it('dig, plant, water, lift a stone and set it down: the whole chain',()=>{let s=go(newLand(),{});expect(heightAt(s,at.x,at.z)).toBeLessThan(-.15);expect(apply(newLand(),{do:'plant',at}).no).toMatch(/hole/);
  s=go(s,{do:'plant'});expect(s.trees.length).toBe(1);expect(treeSize(s.trees[0])).toBe(1);s=go(s,{do:'water'});expect(treeSize(s.trees[0])).toBe(2);expect(apply(s,{do:'water',at,day:10}).no).toMatch(/enough/);expect(treeSize(go(s,{do:'water',day:11}).trees[0])).toBe(3);expect(thirsty(s.trees[0],12)).toBe(false);expect(thirsty(s.trees[0],13)).toBe(true);
  const q=s.stones[0];s=go(s,{do:'lift',at:q});expect(s.held).toBe(q.id);expect(stoneAt(s,q.x,q.z,.1)).toBeUndefined();s=go(s,{do:'drop',at:{x:-38,z:-2}});expect(s.held).toBeNull();expect(s.stones[0]).toMatchObject({x:-38,z:-2})});
 it('the earth lies at the side, not lost and not in front of the feet',()=>{const s=go(newLand(),{});let sum=0,up=0;for(const v of s.h){sum+=v;if(v>0)up+=v}expect(up).toBeGreaterThan(100);expect(Math.abs(sum)).toBeLessThan(up*.1);expect(heightAt(s,from.x,from.z)).toBeGreaterThanOrEqual(0)});
 it('however one digs and heaps, there is always a way out, and the rim stays',()=>{let s=newLand(),seed=3;const r=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<120;i++){const p={x:-38+r()*5,z:-5+r()*3},n=apply(s,{do:r()<.75?'dig':'heap',at:p,from:{x:p.x,z:p.z-1.3}});if(n.state)s=n.state}expect(steepest(s)).toBeLessThan(40);for(let i=0;i<NX;i++){expect(s.h[i]).toBe(0);expect(s.h[(NZ-1)*NX+i]).toBe(0)}for(let i=0;i<30;i++){const n=apply(s,{do:'dig',at,from});if(n.state)s=n.state}expect(heightAt(s,at.x,at.z)).toBeGreaterThanOrEqual(-1.2);expect(steepest(s)).toBeLessThan(40)});
 it('keeps what the place keeps: a path, the ground outside the garden',()=>{expect(apply(newLand(),{do:'dig',at:{x:0,z:0}}).no).toMatch(/stays/);const blocked=(x:number)=>x<-35?'A path':null;expect(apply(newLand(),{do:'dig',at:{x:-36,z:-3},blocked}).no).toBe('A path');const s=go(newLand(),{blocked});expect(heightAt(s,-35.5,-3)).toBe(0);expect(heightAt(s,PLOT.x-3,-3)).toBe(0)});
 it('undoes, gives the land back, and saves only what changed',()=>{const s=go(go(newLand(),{}),{do:'plant'});const u=go(s,{do:'undo'});expect(u.trees.length).toBe(0);expect(go(u,{do:'undo'}).h.every(v=>v===0)).toBe(true);expect(go(s,{do:'back'}).h.every(v=>v===0)).toBe(true);
  const b=load(save(s));expect(Array.from(b.h)).toEqual(Array.from(s.h));expect(b.trees).toEqual(s.trees);expect(save(s).length).toBeLessThan(2000)});
 it('old saves without these fields, and broken ones, are the untouched garden',()=>{for(const t of[null,'','{','{}','{"h":5,"trees":{}}','[1]']){const s=load(t as string);expect(s.h.every(v=>v===0)).toBe(true);expect(s.trees).toEqual([]);expect(s.stones.length).toBe(3)}});
});
