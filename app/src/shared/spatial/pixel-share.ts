// Keeps a plain three.js world quick on any screen: it draws fewer pixels as soon as the machine falls behind, and gives them back
// when there is room. Shapes, colours and light stay as they are; only the sharpness gives way.
/** Pixels a picture starts with. A wide screen has two to four times as many, and an office computer cannot fill those at speed. */
const START=2.3e6,FLOOR=.45;
/** What the last world settled on, so the next one starts there. */
let found:number|null=null;
export class PixelShare{
 k:number;private top=1;private ms:number[]=[];private sum=0;private calm=0;private since=1e9;private stuck=0;private before=1;/** The picture in the middle of the last half second. */private mid=150;
 constructor(w:number,h:number,ratio:number){this.k=found??Math.max(FLOOR,Math.min(1,Math.sqrt(START/Math.max(1,w*h*ratio*ratio))))}
 /** At its fewest pixels: what is still slow now needs less to draw, not less sharpness. */
 get low(){return this.k<=FLOOR+.001}
 /** One picture took `ms`. True when the size of the pictures changed. */
 tick(ms:number):boolean{
  if(ms>600||ms>150&&ms>4*this.mid&&++this.stuck<4){this.ms.length=this.sum=0;return false}// a load, a tab that was away, or one picture that stuck
  if(ms<=150)this.stuck=0;this.ms.push(ms);this.sum+=ms;if(this.ms.length<5||this.ms.length<30&&this.sum<500)return false;
  const mid=this.ms.sort((a,b)=>a-b)[this.ms.length>>1],was=this.k;this.calm=mid<18?this.calm+this.sum:0;this.since+=this.sum;this.mid=mid;this.ms.length=this.sum=0;
  if(mid>22){if(this.since<12000){this.k=this.top=this.before;this.since=1e9}else this.k=Math.max(FLOOR,was*(mid>60?.7:mid>34?.82:.91))}// too sharp a moment ago: back, and stay there
  else if(this.calm>6000&&was<this.top-.01){this.before=was;this.k=Math.min(this.top,was*1.5);this.calm=this.since=0}// one large step: every change of size is a small stutter
  found=this.k;return Math.abs(this.k-was)>.005;
 }
}
