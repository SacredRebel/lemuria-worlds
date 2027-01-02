// How many pixels a view draws, decided from how long its pictures take. One set of rules for the land, the houses and the
// temple. Pure: the component that feeds it is ../../worlds/living-earth/render/Adaptive.tsx.
//
// A screen that shows 60 pictures a second never reports one shorter than 16.7 ms, so time to spare cannot be seen there. The
// rules before this waited for 13.5 ms, and a picture once softened stayed soft for the whole visit. Now a steady view is given a
// few more pixels now and then, and if that costs smoothness they are taken back and the next try waits twice as long.

/** What a view aims for: pictures a second, and the least share of full size (a side) it may fall to. */
export type Aim={fps:number;floor:number};
/** One measured spell: the middle time of a picture in ms, and the share of pictures that took over half as long again as the aim. */
export type Spell={mid:number;late:number;/** Seconds it lasted. */seconds:number};
export const STEP=1.06,CALM=8,LONGEST_WAIT=128;
/** Pictures this much over the aim cost pixels. */
const OVER=1.18,
/** A try for more pixels fails when pictures become this much longer than they were. */
WORSE=1.15;
const LATE=.2;

export class Pacer{
 scale=1;
 /** Fewer pixels did not make pictures shorter: the processor is what is slow, and the picture keeps its size. */
 processor=false;
 private calm=0;private wait=CALM;private was:{scale:number;mid:number}|null=null;private fell:{scale:number;mid:number}|null=null;private bad=0;
 constructor(readonly aim:Aim,start=1){this.scale=Math.min(1,Math.max(aim.floor,start))}
 /** The share of full size for the next spell. */
 feed({mid,late,seconds}:Spell):number{
  const{fps,floor}=this.aim,T=1000/fps,now=this.scale;
  this.bad=mid>T*2.7&&(now<=floor+.001||this.processor)?this.bad+1:0;
  if(this.was){// The spell after a try for more.
   const w=this.was;this.was=null;this.calm=0;
   if(mid>Math.max(w.mid*WORSE,w.mid+1)||late>LATE){this.wait=Math.min(LONGEST_WAIT,this.wait*2);return this.scale=w.scale}
   this.wait=Math.max(CALM,this.wait/2);return now;
  }
  if(mid>T*OVER||late>LATE&&mid>T*1.05){
   this.calm=0;
   if(this.processor)return now;
   // At the smallest picture: was it worth it? Under a tenth shorter than when the fall began means no.
   if(now<=floor+.001){if(this.fell&&this.fell.scale-now>.15&&mid>this.fell.mid*.9){this.processor=true;const back=this.fell.scale;this.fell=null;return this.scale=back}return now}
   this.fell??={scale:now,mid};
   // The cost goes with the area, so the side goes with the square root. Small steps would clear the buffers again and again.
   return this.scale=Math.max(floor,now*Math.min(.94,Math.max(.72,Math.sqrt(T/mid))));
  }
  this.fell=null;this.calm+=seconds;
  // Faster than it has to be, or as fast as the screen shows it: try a little more.
  if(now<1&&this.calm>=(mid<T*.7?Math.min(this.wait,LONGEST_WAIT):this.wait)&&mid<=T*1.06&&late<.05){this.was={scale:now,mid};this.processor=false;return this.scale=Math.min(1,now*STEP)}
  return now;
 }
 /** Two spells in a row far too slow with nothing left to take away. */
 get beaten(){return this.bad>=2}
}

/** Screen pixels for one CSS pixel: what the screen has, but never more than the profile allows a side or in all. Textures have a
 * size of their own (`maps`), so a small picture does not mean small textures, or the other way round. */
export function pixelRatio(screen:{ratio:number;width:number;height:number},limit:{dpr:number;pixels:number}):number{
 const area=Math.max(1,screen.width*screen.height);
 return Math.min(screen.ratio||1,limit.dpr,Math.sqrt(limit.pixels/area));
}
/** Most pixels of one picture: 1440 and 2160 lines of a wide screen, and about 1280 x 900 on a phone. */
export const LINES_1440=2560*1440,LINES_2160=3840*2160,PHONE=1_150_000;

/** A slow picture taken in short steps, in seconds, so that everyone moves at the same pace whatever their machine draws: friends in
 * one world, a guide on the path, a falling jump. Longer than `most` is a tab coming back, not a picture, and is cut. */
export function steps(ms:number,most=.25,each=.05):number[]{
 const all=Math.min(most,Math.max(0,ms/1000)),n=Math.max(1,Math.ceil(all/each-1e-9));return Array<number>(n).fill(all/n);
}
