// Where the camera stands while somebody talks: behind the player's shoulder, the other person large above the words. Pure.
export type Spot={x:number;y:number;z:number};
export type TalkView={eye:Spot;aim:Spot;fov:number};
/** How far one can go from `from` along the unit vector `dir` before a wall or the ground, at most `want`. */
type Clear=(from:Spot,dir:Spot,want:number)=>number;
/** Behind the shoulder first, then closer and wider, each time on both sides. */
const PLACES=[[1.15,.62],[.75,.8],[.3,.95],[-.15,.9]] as const;
export function talkView(me:Spot,other:Spot&{tall:number},portrait:boolean,clear:Clear,trunks:readonly{x:number;z:number;r:number}[]):TalkView|null{
 const dx=other.x-me.x,dz=other.z-me.z,far=Math.hypot(dx,dz);if(far<.3)return null;
 const fx=dx/far,fz=dz/far,face={x:other.x,y:other.y+other.tall*.92,z:other.z},fov=portrait?46:34;
 for(const[back,out]of PLACES)for(const s of[1,-1]){
  const eye={x:me.x-fx*back-fz*out*s,y:me.y+1.62,z:me.z-fz*back+fx*out*s},x=eye.x-face.x,y=eye.y-face.y,z=eye.z-face.z,l=Math.hypot(x,y,z),dir={x:x/l,y:y/l,z:z/l};
  if(l<1||clear(face,dir,l)<l-.05)continue;
  // the two who talk are solid themselves; they never count as something in the way
  if(trunks.some(t=>{if(Math.hypot(t.x-other.x,t.z-other.z)<.3||Math.hypot(t.x-me.x,t.z-me.z)<.3)return false;const k=Math.max(0,Math.min(1,((t.x-face.x)*x+(t.z-face.z)*z)/(x*x+z*z)));return Math.hypot(face.x+x*k-t.x,face.z+z*k-t.z)<t.r+.2}))continue;
  // the face stands in the upper part of the picture, clear of the strip of words
  const flat=Math.hypot(x,z),down=Math.atan((portrait?.5:.4)*Math.tan(fov*Math.PI/360)),aim=eye.y+flat*Math.tan(Math.atan2(face.y-eye.y,flat)-down);
  return{eye,aim:{x:face.x,y:aim,z:face.z},fov};
 }
 return null;
}
