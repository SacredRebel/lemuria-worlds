// Which land tiles a hill hides. The land is a height field, so this needs no pictures from the graphics card: a line is
// followed from the eye to each corner of a tile, at the height of its tallest trees, and a tile is hidden only when the
// ground stands well above every one of them.
export type Box={x:number;z:number;size:number;top:number};
type P={x:number;y:number;z:number};
/** How far a hill must stand over the line, and how tall the trees on a tile may be. */
const CLEAR=4,TREES=16;
export function hidden(eye:P,b:Box,height:(x:number,z:number)=>number):boolean{
 if(eye.x>b.x-20&&eye.x<b.x+b.size+20&&eye.z>b.z-20&&eye.z<b.z+b.size+20)return false;
 for(const[i,k]of[[0,0],[1,0],[0,1],[1,1],[.5,.5],[.5,0],[0,.5],[1,.5],[.5,1]]){
  const dx=b.x+i*b.size-eye.x,dz=b.z+k*b.size-eye.z,dy=b.top+TREES-eye.y,n=Math.min(48,Math.max(6,Math.ceil(Math.hypot(dx,dz)/14)));let shut=false;
  for(let s=1;s<n*.96;s++){const t=s/n;if(height(eye.x+dx*t,eye.z+dz*t)>eye.y+dy*t+CLEAR){shut=true;break}}
  if(!shut)return false;
 }
 return true;
}
