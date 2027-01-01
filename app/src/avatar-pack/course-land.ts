// The practice course and the climbing park as plain numbers: what the feet stand on, what is in the way, where the water is and
// what is marked for climbing. The drawing (PracticeCourse.tsx), the kit and the tests read the same shapes. Metres, y up.
import {markClimb,type Climbable,type Place} from '../movement/index.mjs';

/** Gentle slope (12°) up to a deck, stairs (0.17 m risers) down the other side, a patch of uneven stones, a bench and a rail. */
export const RAMP={x:-4,w:2.6,z0:-1,z1:-7.6,h:1.36},DECK={z0:-7.6,z1:-9.6},STAIR={x:-.6,w:2.2,n:8,rise:.17,run:.3},SEAT={x:4.2,z:-1.4,h:.45,w:1.7,d:.5},RAIL={x:3.2,z:-6,h:1.04,l:3};
export const STONES=Array.from({length:26},(_,i)=>({x:3.6+(i%5)*.62+((i*7)%3)*.09,z:1.6+Math.floor(i/5)*.6+((i*5)%4)*.05,r:.3,h:.05+((i*37)%7)*.025}));
/** Steep slope (32°) up to a ledge three metres over the ground: down from there is a fall to roll off. */
export const STEEP={x:-9.4,w:2.4,z0:2,z1:-3.1,h:3.2,back:-5.4};
export type Box={id:string;x:number;z:number;w:number;d:number;top:number;/** Wood, stone or a painted hint. */look:'wood'|'stone'|'wall';climb?:boolean};
export const BOXES:readonly Box[]=[
 {id:'crate',x:10.4,z:3.2,w:3,d:2.2,top:.95,look:'wood',climb:true},
 {id:'low wall',x:10.4,z:-.6,w:4,d:.35,top:.95,look:'stone',climb:true},
 {id:'chest-high',x:15.4,z:3.2,w:3.2,d:2.4,top:1.8,look:'wood',climb:true},
 {id:'high wall',x:15.4,z:-1.6,w:3.2,d:2.2,top:2.7,look:'stone',climb:true},
 // Two ledges on a tall face, and one across a gap.
 {id:'ledges',x:21,z:4,w:4,d:1.6,top:5.2,look:'stone',climb:true},{id:'ledges aside',x:25.9,z:4,w:3.2,d:1.6,top:4.3,look:'stone',climb:true},
 // The tower: ladder, free wall, slide, and high enough to glide.
 {id:'tower',x:21.4,z:-7,w:4.6,d:4.6,top:6,look:'wall'},
 {id:'run wall',x:30,z:-3,w:.5,d:13,top:3.6,look:'wall'},
 // A gap to jump and a beam to walk.
 {id:'gap here',x:10.4,z:8.8,w:2.4,d:2,top:1,look:'wood',climb:true},{id:'gap there',x:10.4,z:13,w:2.4,d:2,top:1,look:'wood',climb:true},
 {id:'beam here',x:22,z:9,w:2.2,d:2,top:1.2,look:'wood',climb:true},{id:'beam there',x:22,z:15.4,w:2.2,d:2,top:1.2,look:'wood',climb:true},
 // A narrow door.
 {id:'door left',x:-10.45,z:9,w:4.05,d:.3,top:2.5,look:'wall'},{id:'door right',x:-5.55,z:9,w:4.05,d:.3,top:2.5,look:'wall'},
 // A pier to dive from.
 {id:'pier',x:-24,z:-12.2,w:3,d:3.4,top:2.4,look:'wood',climb:true},
];
export const BEAM={x:22,z0:10,z1:14.4,w:.24,y:1.2},POLE={x:13.6,z:8.8,top:4.2},ROPE={x:17.4,z:9.6,top:5,bottom:1.15},TREE={x:3,z:12.5,r:.17,top:5},LADDER={x:19.9,z:-4.68,top:6},WALL={x:23.72,z0:-9,z1:-5,top:6},SLIDE={x0:19,x1:9.6,z:-7,w:1.6,top:6};
export const LEDGES=[{x0:19.2,x1:22.8,y:2.6},{x0:19.2,x1:22.8,y:3.9},{x0:24.5,x1:27.3,y:2.9}];
/** The pool: a beach on its near side, deep water beyond. */
export const POOL={x0:-31,x1:-14,z0:-10.4,z1:8,deep:-3,shore:6,level:-.12};
const inPool=(x:number,z:number)=>x>POOL.x0&&x<POOL.x1&&z>POOL.z0&&z<POOL.z1;
export const HALF=44,RADIUS=.34;
/** Thin things: x, z, half width, half depth, bottom, top. */
const THIN:readonly(readonly[number,number,number,number,number,number])[]=[
 [BEAM.x,(BEAM.z0+BEAM.z1)/2,BEAM.w/2,(BEAM.z1-BEAM.z0)/2,BEAM.y-.12,BEAM.y],[RAIL.x,RAIL.z,.03,RAIL.l/2,0,RAIL.h+.03],[POLE.x,POLE.z,.035,.035,0,POLE.top],[TREE.x,TREE.z,.12,.12,0,TREE.top],
 [ROPE.x-1.7,ROPE.z,.08,.08,0,ROPE.top],[ROPE.x+1.7,ROPE.z,.08,.08,0,ROPE.top],[LADDER.x,LADDER.z,.27,.02,0,LADDER.top]];
const HEAD=1.72,THINR=.24;
const boxAt=(x:number,z:number,pad=0)=>{let b:Box|null=null;for(const q of BOXES)if(Math.abs(x-q.x)<q.w/2+pad&&Math.abs(z-q.z)<q.d/2+pad&&(!b||q.top>b.top))b=q;return b};

/** The highest floor at a place; with fromY, the highest a person at that height could stand on. */
export function courseHeight(x:number,z:number,fromY=1e9):number{
 const reach=fromY+.45;let h=0;const up=(v:number)=>{if(v>h&&v<=reach)h=v};
 if(Math.abs(x-RAMP.x)<RAMP.w/2&&z<=RAMP.z0&&z>RAMP.z1)up((RAMP.z0-z)/(RAMP.z0-RAMP.z1)*RAMP.h);
 if(z<=DECK.z0&&z>DECK.z1&&x>RAMP.x-RAMP.w/2&&x<STAIR.x+STAIR.w/2)up(RAMP.h);
 if(Math.abs(x-STAIR.x)<STAIR.w/2&&z>DECK.z0&&z<DECK.z0+STAIR.n*STAIR.run)up(Math.max(0,RAMP.h-Math.floor((z-DECK.z0)/STAIR.run+1)*STAIR.rise));
 if(Math.abs(x-STEEP.x)<STEEP.w/2&&z<=STEEP.z0&&z>STEEP.back)up(z>STEEP.z1?(STEEP.z0-z)/(STEEP.z0-STEEP.z1)*STEEP.h:STEEP.h);
 if(Math.abs(z-SLIDE.z)<SLIDE.w/2&&x<=SLIDE.x0+.2&&x>SLIDE.x1)up(Math.min(1,(x-SLIDE.x1)/(SLIDE.x0-SLIDE.x1))*SLIDE.top);
 if(Math.abs(x-BEAM.x)<BEAM.w/2+.03&&z>=BEAM.z0-.1&&z<=BEAM.z1+.1)up(BEAM.y);
 const b=boxAt(x,z);if(b)up(b.top);
 if(h===0&&inPool(x,z))return Math.max(POOL.deep,-(POOL.x1-x)/POOL.shore*-POOL.deep);
 for(const s of STONES)if(Math.hypot(x-s.x,z-s.z)<s.r)up(s.h);return h;
}
/** Is a body of this height stopped here? Sides of what is too high to step onto. */
function stopped(x:number,y:number,z:number):boolean{
 if(Math.abs(x)>HALF||Math.abs(z)>HALF)return true;
 if(Math.abs(x-SEAT.x)<SEAT.w/2+RADIUS&&Math.abs(z-SEAT.z)<SEAT.d/2+.2&&y<SEAT.h)return true;
 for(const[a,b,w,d,low,top]of THIN)if(top>y+.42&&low<y+HEAD&&Math.hypot(Math.max(0,Math.abs(x-a)-w),Math.max(0,Math.abs(z-b)-d))<THINR)return true;
 for(const b of BOXES)if(b.top>y+.42&&Math.abs(x-b.x)<b.w/2+RADIUS&&Math.abs(z-b.z)<b.d/2+RADIUS)return true;
 const side=(h:number)=>h>y+.42;// the flanks of slopes and decks
 for(const [dx,dz] of [[RADIUS,0],[-RADIUS,0],[0,RADIUS],[0,-RADIUS]])if(side(courseHeight(x+dx*.8,z+dz*.8))&&side(courseHeight(x,z)))return true;
 // the pool has a wall all round but for the beach
 return false;
}
export const move:NonNullable<Place['move']>=(from,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(by.x,by.z)/.12));let x=from.x,z=from.z;for(let i=0;i<n;i++){const a=by.x/n,c=by.z/n,here=stopped(x,from.y,z);if(here||!stopped(x+a,from.y,z+c)){x+=a;z+=c}else if(!stopped(x+a,from.y,z))x+=a;else if(!stopped(x,from.y,z+c))z+=c;else break}return{x:x-from.x,z:z-from.z}};
export const water=(x:number,z:number)=>inPool(x,z)?POOL.level:-Infinity;

/** The stones of the climbing wall: metres from its first corner, height. The hands and feet of a climber go from one to the next. */
export const HOLDS:readonly(readonly[number,number])[]=Array.from({length:17*10},(_,n)=>{const r=Math.floor(n/10),c=n%10;return[.16+c*.4+(r%2?.18:0)+((n*7)%5-2)*.022,.3+r*.335+((n*11)%7-3)*.018] as const}).filter(h=>h[0]<3.9);
export const MARKS:readonly object[]=[
 ...BOXES.filter(b=>b.climb).map(b=>({kind:'block',x:b.x,z:b.z,w:b.w,d:b.d,top:b.top,yaw:0})),
 ...LEDGES.map(l=>({kind:'ledge',a:[l.x0,4.8],b:[l.x1,4.8],y:l.y,n:0})),
 {kind:'ladder',x:LADDER.x,z:LADDER.z,n:0,bottom:0,top:LADDER.top},
 {kind:'wall',a:[WALL.x-.02,WALL.z0],b:[WALL.x-.02,WALL.z1],n:Math.PI/2,bottom:0,top:WALL.top,holds:HOLDS},
 {kind:'run',a:[29.75,-9.5],b:[29.75,3.5],n:-Math.PI/2,bottom:0,top:3.6},{kind:'run',a:[30.25,-9.5],b:[30.25,3.5],n:Math.PI/2,bottom:0,top:3.6},
 {kind:'pole',x:TREE.x,z:TREE.z,r:TREE.r,bottom:0,top:TREE.top},
 {kind:'pole',x:POLE.x,z:POLE.z,bottom:0,top:POLE.top},{kind:'rope',x:ROPE.x,z:ROPE.z,bottom:ROPE.bottom,top:ROPE.top},
 {kind:'slide',a:[SLIDE.x0,SLIDE.top,SLIDE.z],b:[SLIDE.x1,0,SLIDE.z],w:SLIDE.w},
 {kind:'beam',a:[BEAM.x,BEAM.z0],b:[BEAM.x,BEAM.z1],w:BEAM.w,y:BEAM.y},
];
export const CLIMB:Climbable[]=markClimb(MARKS as object[]);
/** What is underfoot, for the sound of a step. */
export function surfaceAt(x:number,z:number,y:number):'grass'|'stone'|'wood'|'sand'|'water'{
 const b=boxAt(x,z);if(b&&Math.abs(y-b.top)<.15)return b.look==='wood'?'wood':'stone';
 if(x>POOL.x0&&x<POOL.x1&&z>POOL.z0&&z<POOL.z1)return y<POOL.level-.05?'water':'sand';
 return y>.12?'wood':'grass';
}
export const COURSE:Place={ground:courseHeight,move,water,climb:CLIMB,glide:true};
/** The posts of the rope and the climbing pole: thin, but right in front of the lens they hide everybody. */
const POSTS=[[ROPE.x-1.7,ROPE.z],[ROPE.x+1.7,ROPE.z],[POLE.x,POLE.z],[TREE.x,TREE.z]] as const;
/** How much of the way from the head to the camera is free of the big things. */
export function clear(from:number[],to:number[]):number{const n=14;for(let i=1;i<=n;i++){const u=i/n,x=from[0]+(to[0]-from[0])*u,y=from[1]+(to[1]-from[1])*u,z=from[2]+(to[2]-from[2])*u,b=boxAt(x,z,.12);if(b&&y<b.top+.12||POSTS.some(p=>Math.hypot(x-p[0],z-p[1])<.42))return(i-1)/n}return 1}
/** Places to begin at, for the menu of the course and for films. x, z, yaw (0 looks along +z), height. */
export const SPOTS:Record<string,readonly[number,number,number,number?]>={
 'Start':[0,3,Math.PI],'Gentle slope':[-4,1.2,Math.PI],'Steep slope':[-9.4,3.6,Math.PI],'Stairs':[-.6,-3.6,Math.PI],'Narrow door':[-8,11.6,Math.PI],'Crate':[10.4,7,Math.PI],'Low wall':[10.4,1.7,Math.PI],'Gap':[10.4,8.1,0,1],
 'Chest-high wall':[15.4,6.2,Math.PI],'High wall':[15.4,1,Math.PI],'Two ledges':[21,7,Math.PI],'Ladder':[19.9,-3,Math.PI],'Climbing wall':[25.6,-7,-Math.PI/2],'Pole':[12,8.8,Math.PI/2],'Tree':[TREE.x,TREE.z-.7,0],'Rope':[17.4,12,Math.PI],'Beam':[22,8.6,0,1.2],
 'Slide':[21,-7,-Math.PI/2,6],'Wall run':[29,6.5,Math.PI],'Roll':[-9.4,-3.6,Math.PI,3.2],'Dive':[-24,-12.6,0,2.4],'Swim':[-15,-1,-Math.PI/2],'Glide':[21.4,-6.6,Math.PI,6],
};
