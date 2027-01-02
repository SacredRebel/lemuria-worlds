// The Sanctuary city on paper: where everything stands, how high the ground is, what stands in the way. Pure data and arithmetic, so
// the scene, the walker, the camera, the menu's map and the tests all read the same plan. Metres; x east, z south, y up.
import {DOORS,worldOf} from '../../menu/worlds.mjs';
import {builtRealms,isBuilt} from '../../game/multiverse/worlds';

export type P2={x:number;z:number};
export const SIZE=100,TERRACE=1,PLAZA={r:20,y:TERRACE+.72,steps:4,rise:.18,run:.44},TEMPLE={r:8.1,y:TERRACE+.72+.9,steps:5,rise:.18,run:.4,columns:12,ring:6.7,high:7},CRYSTAL={y:TEMPLE.y+18.6,r:2.5,high:15};
export const ARRIVE={x:.5,z:75.1,yaw:Math.PI};
const {sin,cos,hypot,abs,min,max,PI}=Math;
export const smooth=(a:number,b:number,v:number)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Small repeatable random numbers, so the city is the same on every visit. */
export function dice(seed:number){return()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(x:number,z:number)=>{const s=sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
export function noise(x:number,z:number){const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)}

// ---- the ten doors stand on a ring, in the order of the menu's list; the Lost Star Calendar, where a build holds it, stands between them on the west --
/** `yaw`: the way the door looks, towards the crystal. */
export type Door=P2&{id:string;yaw:number;y:number};
export const DOOR={r:3,columns:8,high:3.7,steps:2,rise:.17,run:.4,arch:1.45};
const REALM_AT:Record<string,number>={'star-calendar':113.3};
/** What stands behind a door, by its name. */
export const placeOf=(id:string)=>worldOf(id)??builtRealms().find(w=>w.id===id)??null;
export const doors:Door[]=[...DOORS,...Object.keys(REALM_AT).filter(id=>builtRealms().some(w=>w.id===id))].map((id:string,i:number)=>{const a=(REALM_AT[id]??30+i*100/3)*PI/180,x=-56*sin(a),z=56*cos(a);return{id,x,z,yaw:Math.atan2(-x,-z),y:TERRACE+DOOR.steps*DOOR.rise}});
export const doorOf=(id:string)=>doors.find(d=>d.id===id);

// ---- the places between them. `id` is the name today's village and courtyard use, so nothing that was ever saved is lost ------------
export type Spot=P2&{id:string;name:string;line:string;/** Where a visitor is led to, and looks. */at:P2&{yaw:number};r:number};
const spot=(id:string,name:string,line:string,x:number,z:number,r:number,ax:number,az:number):Spot=>({id,name,line,x,z,r,at:{x:ax,z:az,yaw:Math.atan2(x-ax,z-az)}});
export const MARKET={x:-15.6,z:37.5,r:5.6,y:TERRACE+.45,floor:TERRACE+4.55,columns:12,ramp:{from:1.02*PI,sweep:-1.12*PI,wide:1.7}};
/** Where the balustrade of the roof begins again beside the head of the ramp, as an angle: wide enough to turn in without touching it. And how far the landing goes, as a part of the ramp. */
export const GAP=.16,LANDING=39/36;
/** Whether this angle at the edge of the roof has to stay free of urns and green: the way in from the ramp, and the sky door. */
export const roofFree=(a:number)=>{const end=MARKET.ramp.from+MARKET.ramp.sweep,d=(b:number)=>Math.abs(((a-b)%(2*PI)+3*PI)%(2*PI)-PI);return d(end-.1)<.4||SKY!==null&&d(end+PI)<.34};
/** From this part of the ramp on there is room to stand below it. */
export const UNDER=.5;
/** A door up in the sky: on the roof garden, opposite the head of the ramp. It has no keeper and no lock, whoever climbs up may go through. Only in a build that holds its world. */
export const SKY:Door|null=(()=>{const a=MARKET.ramp.from+MARKET.ramp.sweep,r=-3.55;return isBuilt('celestial')?{id:'celestial',x:MARKET.x+r*sin(a),z:MARKET.z+r*cos(a),yaw:a,y:MARKET.floor}:null})();
export const HOMES=[{x:66,z:6,yaw:.2},{x:77,z:7.5,yaw:-.25},{x:67,z:22.5,yaw:PI-.2},{x:78,z:21,yaw:PI+.3}],HOME={r:3.3};
export const WISDOM={x:-21,z:-31.5,r:4.6,y:TERRACE+.36},WATER={x:39.5,z:-23,r:3.6,y:TERRACE+.36},WORK={x:-33,z:27.5,r:4.8,y:TERRACE+.18},FIRE={x:-20.5,z:17.6,r:4.4},ORCHARD={x:47,z:52},GARDEN={x:-35,z:-3.5},LOOKOUT={x:0,z:-68.5,r:5.6,y:5.7};
export const spots:Spot[]=[
 spot('arrival','The arrival','Where every visit begins, under the old tree',.5,72,4,.5,75.1),
 spot('sanctuary','The Crystal Temple','The middle of the city',0,0,8,0,11.6),
 spot('market','The market terrace','Fruit, bread and craft. A ramp leads up to the quiet roof garden',MARKET.x,MARKET.z,6,-7.8,38.6),
 spot('circle','The fire circle','Music and dancing in the evening',FIRE.x,FIRE.z,4.5,-15.4,14.2),
 spot('soil','The living gardens','Beds to plant and to water',GARDEN.x,GARDEN.z,9,-29.5,-3.3),
 spot('wisdom','The house of wisdom','Lessons and quiet talk',WISDOM.x,WISDOM.z,5,-15.6,-24.8),
 spot('water','The water house','The creek, its fish and its care',WATER.x,WATER.z,4,34.6,-19.2),
 spot('workshops','The craft quarter','Benches, timber and clay',WORK.x,WORK.z,5,-27.5,24.2),
 spot('orchard','The orchard','Fruit trees and raised beds',ORCHARD.x,ORCHARD.z,8,41.5,44.5),
 spot('homesteads','Cedar Lane','Round stone homes with gardens',72,14,8,61.5,14),
 spot('lookout','The waterfall lookout','High over the falls',LOOKOUT.x,LOOKOUT.z,5,0,-65.5),
];
export const spotOf=(id:string)=>spots.find(s=>s.id===id);

// ---- the creek: from the falls, round the middle, over the terrace's edge into the lily pool ----------------------------------------
export const POOL={x0:3.35,x1:11.2,z0:60.6,z1:72.4,round:2.4,level:.27,bed:-.35,rim:.42,wide:.5};
const bends:[number,number][]=[[4,-77],[9,-67],[9.6,-56],[9.4,-47],[13.5,-37],[24,-23.5],[33,-8],[33.6,5],[30.5,17],[21.5,28],[11.5,37],[8.2,46],[7.6,54],[7.2,59.4]];
export const creek:(P2&{s:number})[]=(()=>{const out:(P2&{s:number})[]=[];let s=0;const at=(i:number)=>bends[max(0,min(bends.length-1,i))];
 for(let i=0;i<bends.length-1;i++)for(let k=0;k<12;k++){const t=k/12,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],f=(n:0|1)=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t),p={x:f(0),z:f(1)},q=out[out.length-1];if(q)s+=hypot(p.x-q.x,p.z-q.z);out.push({...p,s})}
 const e=bends[bends.length-1],q=out[out.length-1];out.push({x:e[0],z:e[1],s:s+hypot(e[0]-q.x,e[1]-q.z)});return out})();
const LONG=creek[creek.length-1].s;
/** The water's height, `s` metres from the falls. */
export const creekLevel=(s:number)=>mix(.78,.58,s/LONG);
export const CREEK={half:1.45,deep:.55};
const seg=(p:P2,a:P2,b:P2)=>{const vx=b.x-a.x,vz=b.z-a.z,t=max(0,min(1,((p.x-a.x)*vx+(p.z-a.z)*vz)/(vx*vx+vz*vz||1)));return{d:hypot(p.x-a.x-vx*t,p.z-a.z-vz*t),t}};
/** The nearest point of the creek: how far, and how far down it. */
export function toCreek(x:number,z:number){let d=1e9,s=0;const p={x,z};for(let i=1;i<creek.length;i++){const a=creek[i-1],b=creek[i];if(min(abs(a.x-x),abs(b.x-x))-4>d||min(abs(a.z-z),abs(b.z-z))-4>d)continue;const q=seg(p,a,b);if(q.d<d){d=q.d;s=mix(a.s,b.s,q.t)}}return{d,s}}

// ---- the paths -------------------------------------------------------------------------------------------------------------------
export type Path={id:string;half:number;line:P2[]};
const line=(id:string,half:number,...p:[number,number][]):Path=>({id,half,line:p.map(([x,z])=>({x,z}))});
export const RING=49.6;
export const paths:Path[]=[
 line('main',2.6,[.2,82],[.2,17]),
 {id:'ring',half:1.6,line:Array.from({length:97},(_,i)=>({x:RING*sin(i/96*2*PI),z:RING*cos(i/96*2*PI)}))},
 ...doors.map(d=>line('to-'+d.id,1.15,[d.x*.36,d.z*.36],[d.x*.94,d.z*.94])),
 line('north',1.2,[0,-18],[0,-52],[-1.6,-57],[0,-66]),
 line('to-market',1.3,[-2,39.2],[-8.6,38.4]),line('to-circle',1.1,[-9.5,17.5],[-16,17.4]),line('to-wisdom',1,[-10.6,-17.6],[-17.6,-26.8]),
 line('to-water',1,[25,-26],[36,-24.4]),line('to-water2',1,[33.5,-22.5],[42,-32]),line('to-workshops',1,[-20,20.6],[-28.6,25.4]),line('to-workshops2',1,[-35.6,31],[-38.5,33.4]),
 line('to-orchard',1.1,[35.4,34.6],[42,45.5],[47,52]),line('to-homes',1.4,[48.6,10],[60,13.6],[84,14.4]),
];
export function toPath(x:number,z:number,skip?:string){let d=1e9,id='';const p={x,z};for(const w of paths){if(w.id===skip)continue;if(w.id==='ring'){const e=abs(hypot(x,z)-RING)-w.half;if(e<d){d=e;id=w.id}continue}for(let i=1;i<w.line.length;i++){const e=seg(p,w.line[i-1],w.line[i]).d-w.half;if(e<d){d=e;id=w.id}}}return{d,id}}

// ---- bridges, wherever a path meets the creek --------------------------------------------------------------------------------------
export type Bridge=P2&{/** Along the way over it. */yaw:number;half:number;long:number;y:number;rise:number};
export const bridges:Bridge[]=(()=>{const out:Bridge[]=[];for(const w of paths)for(let i=1;i<w.line.length;i++){const a=w.line[i-1],b=w.line[i];for(let k=1;k<creek.length;k++){const c=creek[k-1],d=creek[k],rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,q=rx*sz-rz*sx;if(abs(q)<1e-9)continue;const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/q,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/q;if(t<0||t>1||u<0||u>1)continue;
   const x=a.x+rx*t,z=a.z+rz*t;if(out.some(o=>hypot(o.x-x,o.z-z)<3))continue;const lean=abs(q)/(hypot(rx,rz)*hypot(sx,sz));out.push({x,z,yaw:Math.atan2(rx,rz),half:max(1.25,w.half),long:min(5.4,(CREEK.half+1.5)/max(.55,lean)+w.half*.25),y:TERRACE,rise:.62})}}return out})();
const onBridge=(b:Bridge,x:number,z:number,more=0)=>{const dx=x-b.x,dz=z-b.z,l=dx*sin(b.yaw)+dz*cos(b.yaw),w=dx*cos(b.yaw)-dz*sin(b.yaw);return abs(l)<b.long+more&&abs(w)<b.half+more?{l,w}:null};
export const bridgeHeight=(b:Bridge,l:number)=>b.y+b.rise*max(0,cos(min(1,abs(l)/b.long)*PI/2)**1.0);

// ---- the lie of the land ---------------------------------------------------------------------------------------------------------
const flatNear:(P2&{r:number})[]=[...doors.map(d=>({x:d.x,z:d.z,r:5.5})),{...MARKET,r:10},...HOMES.map(h=>({x:h.x,z:h.z,r:5})),{...WISDOM,r:7},{...WATER,r:6},{...WORK,r:7.5},{...FIRE,r:6.5},{x:GARDEN.x,z:GARDEN.z,r:11},{x:35.8,z:-38.9,r:3.5},{x:-8.6,z:-42.6,r:3.8},{x:44.6,z:-5.25,r:4}];
export const STAIR={z0:60.3,z1:58.2,half:2.6,n:6};
/** The land without water, steps and buildings. */
export function land(x:number,z:number){
 const r=hypot(x,z),south=smooth(.3,.62,z/(r||1)),north=smooth(.7,.93,-z/(r||1));let y=TERRACE;
 y=mix(y,0,smooth(58.2,63.5,r)*south);
 /* the way up to the lookout is done climbing where its steps begin */const up=smooth(.984,.997,-z/(r||1)),hill=mix(4.75*smooth(55,67,r),4.36*smooth(49.5,62.2,r)+.39*smooth(64,67,r),up)*north;y+=hill;
 if(north>0){const gorge=smooth(73.6,77.5,r)*north;y=mix(y,-1.6,gorge)}
 let calm=max(0,min(1,(toPath(x,z).d-.6)/5));calm=min(calm,smooth(21,29,r));for(const f of flatNear)calm=min(calm,smooth(f.r,f.r+6,hypot(x-f.x,z-f.z)));if(z>55&&abs(x)<14)calm=min(calm,.35);
 y+=calm*((noise(x*.09+7,z*.09)-.42)*2.1+(noise(x*.31,z*.31+3)-.5)*.35)*(1-smooth(70,78,r)*north);
 // Out past the city the valley's sides rise.
 const side=smooth(88,150,r)*(1-north*.9);y+=side*(16+22*noise(x*.021+3,z*.021))+smooth(80,96,r)*(1-north)*(noise(x*.07,z*.07+9))*3;
 return y;
}
const inPool=(x:number,z:number,more=0)=>{const p=POOL,cx=(p.x0+p.x1)/2,cz=(p.z0+p.z1)/2,qx=abs(x-cx)-(p.x1-p.x0)/2+p.round,qz=abs(z-cz)-(p.z1-p.z0)/2+p.round;return hypot(max(0,qx),max(0,qz))+min(0,max(qx,qz))-p.round-more};
/** Metres to the pool's water; negative in it. */
export const toPool=(x:number,z:number)=>inPool(x,z);
function shaped(x:number,z:number){
 let y=land(x,z);const c=toCreek(x,z);
 if(c.d<9&&c.s<LONG-.5){const w=creekLevel(c.s),bed=w-CREEK.deep*(1-(min(c.d,CREEK.half)/CREEK.half)**2)-.02,bank=w-.02+max(0,c.d-CREEK.half)*.62+max(0,c.d-CREEK.half-.8)*.5;y=c.d<CREEK.half?min(y,bed):min(y,bank)}
 const p=inPool(x,z);if(p<1.2)y=p<.1?POOL.bed:min(y,mix(POOL.bed,0,smooth(.1,.5,p)));
 const main=abs(x-.2)<STAIR.half+.25;if(main&&z>STAIR.z1-.4&&z<64)y=min(y,z>STAIR.z1?-.03:y);
 return y;
}
/** Heights on a grid of one metre; the picture's ground is made from the very same points, so feet stand on what the eye sees. */
export const GRID=SIZE*2+1;
let heights:Float32Array|null=null;
export function heightsOf(){if(heights)return heights;const h=heights=new Float32Array(GRID*GRID);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)h[j*GRID+i]=shaped(i-SIZE,j-SIZE);return h}
/** What was dug or heaped since (land/land.mjs); nothing until the garden says otherwise. */
export const dug={at:(_x:number,_z:number)=>0};
export function terrain(x:number,z:number){
 return base(x,z)+dug.at(x,z);
}
function base(x:number,z:number){
 const u=x+SIZE,v=z+SIZE;if(u<0||v<0||u>=GRID-1||v>=GRID-1)return land(x,z);const h=heightsOf(),i=u|0,j=v|0,a=u-i,b=v-j,k=j*GRID+i;
 // Two triangles a square, cut the way the mesh is cut.
 return a+b<=1?h[k]+(h[k+1]-h[k])*a+(h[k+GRID]-h[k])*b:h[k+GRID+1]+(h[k+GRID]-h[k+GRID+1])*(1-a)+(h[k+1]-h[k+GRID+1])*(1-b);
}
/** Round steps: a floor of height `top` and radius `r`, with n steps of `run` going down outside it; `ramps` are the ways a ramp leads up. */
const drum=(d:number,r:number,top:number,n:number,rise:number,run:number)=>d<=r?top:d<r+n*run?top-rise*Math.ceil((d-r)/run):-Infinity;
export const RAMPS=[PI/4,PI*.75,-PI/4,-PI*.75],RAMP={plaza:4.6,temple:4.4,half:1.05};
function rampTop(x:number,z:number,r:number,top:number,fall:number,long:number,ways=RAMPS,half=RAMP.half){for(const a of ways){const l=x*sin(a)+z*cos(a),w=x*cos(a)-z*sin(a);if(abs(w)<half&&l>r-.05&&l<r+long)return top-fall*(l-r)/long}return-Infinity}
/** The ramp round the market terrace: 0 at its foot to 1 on the roof, or null. */
export function marketRamp(x:number,z:number){const m=MARKET,dx=x-m.x,dz=z-m.z,d=hypot(dx,dz);if(d<m.r-.2||d>m.r+m.ramp.wide)return null;let a=(Math.atan2(dx,dz)-m.ramp.from)/m.ramp.sweep;const turn=2*PI/abs(m.ramp.sweep);while(a<-.04)a+=turn;while(a>=turn-.04)a-=turn;return a<=1.09?max(0,min(1,a)):null}
const near=(x:number,z:number,p:P2,r:number)=>abs(x-p.x)<r&&abs(z-p.z)<r;
/** Everything one can stand on over the land; the highest that is not above the knee of somebody at `from` counts. */
export function ground(x:number,z:number,from=1e9,step=.46):number{
 const reach=from+step;let y=terrain(x,z);if(y>reach&&from<1e8){/* a bank: the walker is stopped by its slope, not lifted through it */}
 const take=(h:number)=>{if(h>y&&h<=reach)y=h};const d=hypot(x,z);
 if(d<25.5){take(drum(d,PLAZA.r,PLAZA.y,PLAZA.steps,PLAZA.rise,PLAZA.run));take(rampTop(x,z,PLAZA.r,PLAZA.y,.72,RAMP.plaza));take(drum(d,TEMPLE.r,TEMPLE.y,TEMPLE.steps,TEMPLE.rise,TEMPLE.run));take(rampTop(x,z,TEMPLE.r,TEMPLE.y,.9,RAMP.temple))}
 else if(d>50&&d<62)for(const q of doors)if(near(x,z,q,5)){take(drum(hypot(x-q.x,z-q.z),DOOR.r+.35,q.y,DOOR.steps,DOOR.rise,DOOR.run))}
 if(abs(x-.2)<STAIR.half+.3&&z<STAIR.z0+.05&&z>STAIR.z1-.6)take(TERRACE*max(0,min(1,Math.ceil((STAIR.z0-z)/((STAIR.z0-STAIR.z1)/STAIR.n))/STAIR.n)));
 const m=MARKET;if(near(x,z,m,8.6)){const q=hypot(x-m.x,z-m.z);take(drum(q,m.r+.25,m.y,3,.15,.38));if(q<m.r+.1)take(m.floor);const t=marketRamp(x,z);if(t!==null)take(mix(TERRACE,m.floor,t))}
 for(const w of [WISDOM,WATER,WORK])if(near(x,z,w,8)){const n=Math.round((w.y-TERRACE)/.18);take(drum(hypot(x-w.x,z-w.z),w.r+.3,w.y,n,.18,.42))}
 if(d>60)for(const h of HOMES)if(near(x,z,h,5))take(drum(hypot(x-h.x,z-h.z),HOME.r+.3,TERRACE+.16,1,.16,.4));
 if(near(x,z,LOOKOUT,9))take(drum(hypot(x-LOOKOUT.x,z-LOOKOUT.z),LOOKOUT.r,LOOKOUT.y,2,.17,.45));
 for(const b of bridges){const q=near(x,z,b,8)&&onBridge(b,x,z);if(q)take(bridgeHeight(b,q.l))}
 if(z>58&&z<75&&x>0&&x<14){const p=inPool(x,z);if(p>0&&p<POOL.wide)take(POOL.rim)}
 return y;
}
export const water=(x:number,z:number)=>{if(z>59&&inPool(x,z)<0)return POOL.level;const c=toCreek(x,z);return c.d<CREEK.half+.4&&c.s<LONG?creekLevel(c.s):-Infinity};

// ---- what stands in the way --------------------------------------------------------------------------------------------------------
/** A round thing, or a wall from a to b as thick as 2r. `thin`: the camera looks past it. */
export type Solid={x:number;z:number;bx?:number;bz?:number;r:number;y0:number;y1:number;thin?:boolean;id?:string};
const ringOf=(c:P2,r:number,n:number,turn:number)=>Array.from({length:n},(_,i)=>{const a=turn+(i+.5)/n*2*PI;return{x:c.x+r*sin(a),z:c.z+r*cos(a),a}});
export const columns={temple:ringOf({x:0,z:0},TEMPLE.ring,TEMPLE.columns,0),market:ringOf(MARKET,MARKET.r-.45,MARKET.columns,PI/12),marketIn:[] as ReturnType<typeof ringOf>,door:(d:Door)=>ringOf(d,DOOR.r-.25,DOOR.columns,d.yaw),wisdom:ringOf(WISDOM,WISDOM.r-.3,10,Math.atan2(-WISDOM.x,-WISDOM.z)),water:ringOf(WATER,WATER.r-.25,8,Math.atan2(-WATER.x,-WATER.z)),work:ringOf(WORK,WORK.r-.3,10,Math.atan2(-WORK.x,-WORK.z))};
/** Curved walls as short straight ones: from angle a to b round c. */
const curve=(c:P2,r:number,a:number,b:number,y0:number,y1:number,thick:number,more?:Partial<Solid>):Solid[]=>{const n=max(1,Math.ceil(abs(b-a)*r/1.1));return Array.from({length:n},(_,i)=>{const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n;return{x:c.x+r*sin(p),z:c.z+r*cos(p),bx:c.x+r*sin(q),bz:c.z+r*cos(q),r:thick,y0,y1,...more}})};
/** Half the way in, as an angle, for the round houses. */
export const HOUSE={door:.2,high:2.7};
export const TREE={x:-4.85,z:69,r:1.0};
export const cypress:P2[]=[[-24.6,35.4],[-7.6,30.4],[-24.6,47.4],[-6.2,25.6],[6.6,25.8],[-26,9.6],[-14.6,24.4],[13.8,25.2],[24.6,10.4],[25.6,-9.8],[-25.8,-11.6],[-10.8,-26.6],[8.2,-27.4],[-4.4,-44],[4.6,-44.6],[-43.3,15.9],[-43.6,-15.6],[49.9,-20.3],[44.6,8.4],[36.2,28.7],[17.6,42.8],[21.4,54.2],[-21.2,56.6],[-36.6,45.6],[-57,14],[-60,-22],[-33,-50.6],[33,-50.6],[60.5,-22],[60,2.4],[58.6,26.4],[86,2],[87,27],[57,48],[-3.6,-61.8],[4.4,-61.6]].map(([x,z])=>({x,z}));
export const ARCH={x:-2.3,z:53.6,yaw:.30,r:4.5,thick:.55};
/** How much of the half round still stands, and how high its line runs. */
export const BREAK=.64,archHigh=(R:number,a:number)=>1.6+(7.0+R-ARCH.r)*sin(a);
/** The foot of the broken arch and of its other half, lying in the grass. */
export const archFeet=[{x:ARCH.x-ARCH.r*cos(ARCH.yaw),z:ARCH.z+ARCH.r*sin(ARCH.yaw)}];
export const fruit:P2[]=[[43,54],[48,58.5],[53,54.5],[52.5,48.5],[57.5,51],[46.8,47.4]].map(([x,z])=>({x,z}));
/** Six in the gardens (three of them for whoever comes), three in the orchard: the last one is for your own tree. */
export const beds:(P2&{w:number;d:number;yaw:number;plot?:string})[]=[[-31,-10.2],[-36.4,-10.8],[-31,2.6],[-36.4,3.2],[-42,-12.4],[-42,4],[42.4,52.2],[48.6,56],[50.3,50.6]].map(([x,z],i)=>({x,z,w:3.6,d:1.7,yaw:0,plot:['herbs','vegetables','wildflowers'][i]}));
/** Where in a bed a visitor's own seed goes, on the side towards the garden's middle, and where they stand for it. */
export const OWN=beds[8];
export const seedOf=(b:{x:number;z:number;d:number})=>{const side=Math.sign(GARDEN.z-b.z)||1;return{x:b.x+.55,z:b.z+side*.42,side,stand:{x:b.x+.55,z:b.z+side*(b.d/2+.42)}}};
/** Juno's rocket on its feet with the workbench beside it, and Anselm's books beside the way in. */
export const ROCKET={x:-24.5,z:31.5,r:1.2,high:4.6,bench:{x:-21.9,z:31.3,yaw:-PI/2}},BOOKS={x:5.2,z:36,yaw:-PI/2,wide:3.2};
/** A point of the bookshop: so far along the shelf, so far out towards the path. */
export const inBooks=(a:number,b:number):P2=>({x:BOOKS.x+a*cos(BOOKS.yaw)+b*sin(BOOKS.yaw),z:BOOKS.z-a*sin(BOOKS.yaw)+b*cos(BOOKS.yaw)});
// ---- what the keepers' small tasks need, standing there on every day ------------------------------------------------------------------
/** Six lanterns along Cedar Lane; the unfinished arch and its three last stones in the grass; the dreamer's pool; the flower of life; the seven signs. */
export const LANTERNS:P2[]=[[52.4,8.3],[57.0,15.6],[62.4,11.2],[68.8,16.6],[74.4,11.6],[81.4,16.9]].map(([x,z])=>({x,z}));
export const MASON={x:35.8,z:-38.9,yaw:.72,r:1.35,pier:1.5,thick:.42,stones:[[41.4,-44.2],[31.0,-46.0],[27.4,-38.6]].map(([x,z])=>({x,z}))};
export const DREAM={x:-8.6,z:-42.6,r:1.75};
export const FLOWER={x:44.6,z:-5.25,r:1.5};
export const SIGNS:(P2&{y:number})[]=([[3.1,-3.2,TEMPLE.y],[-18.3,38.6,MARKET.y],[2.7,-70.2,LOOKOUT.y],[-23.2,-33.9,WISDOM.y],[41.2,-24.6,WATER.y],[45.7,53.8,-1],[-43.6,-4.6,-1]] as const).map(([x,z,y])=>({x,z,y}));
export const solids:Solid[]=[
 ...columns.temple.map(c=>({x:c.x,z:c.z,r:.5,y0:TEMPLE.y,y1:TEMPLE.y+TEMPLE.high})),{x:0,z:0,r:1.5,y0:TEMPLE.y,y1:TEMPLE.y+1.1,thin:true,id:'altar'},
 ...doors.flatMap(d=>[...columns.door(d).map(c=>({x:c.x,z:c.z,r:.24,y0:d.y,y1:d.y+DOOR.high,thin:true})),...[-1,1].map(s=>({x:d.x+cos(d.yaw)*s*DOOR.arch,z:d.z-sin(d.yaw)*s*DOOR.arch,r:.26,y0:d.y,y1:d.y+3,thin:true}))]),
 ...columns.market.map(c=>({x:c.x,z:c.z,r:.34,y0:MARKET.y,y1:MARKET.floor-.3})),{x:MARKET.x,z:MARKET.z,r:.9,y0:MARKET.y,y1:MARKET.floor-.3,id:'stem'},
 ...columns.wisdom.map(c=>({x:c.x,z:c.z,r:.28,y0:WISDOM.y,y1:WISDOM.y+4})),...columns.water.map(c=>({x:c.x,z:c.z,r:.24,y0:WATER.y,y1:WATER.y+3.6})),...columns.work.map(c=>({x:c.x,z:c.z,r:.24,y0:WORK.y,y1:WORK.y+3.4})),
 ...HOMES.flatMap(h=>curve(h,HOME.r-.18,h.yaw+HOUSE.door,h.yaw+2*PI-HOUSE.door,TERRACE,TERRACE+HOUSE.high,.2)),
 {x:TREE.x,z:TREE.z,r:TREE.r,y0:-1,y1:6},{x:TREE.x-1.5,z:TREE.z+1.4,r:.8,y0:-1,y1:1,thin:true},
 ...archFeet.map(p=>({...p,r:.85,y0:0,y1:8})),
 ...cypress.map(p=>({...p,r:.42,y0:-2,y1:9,thin:true})),...fruit.map(p=>({...p,r:.2,y0:-2,y1:4,thin:true})),
 ...beds.flatMap(b=>[{x:b.x-b.w/2+b.d/2,z:b.z,bx:b.x+b.w/2-b.d/2,bz:b.z,r:b.d/2,y0:terrain(b.x,b.z)-.5,y1:terrain(b.x,b.z)+.42,thin:true}]),
 ...LANTERNS.map(p=>({...p,r:.13,y0:TERRACE-.5,y1:TERRACE+2.1,thin:true})),{x:DREAM.x,z:DREAM.z,r:DREAM.r+.12,y0:TERRACE-.5,y1:TERRACE+.42,thin:true},
 ...[-1,1].map(e=>({x:MASON.x+cos(MASON.yaw)*MASON.r*e,z:MASON.z-sin(MASON.yaw)*MASON.r*e,r:.3,y0:TERRACE-.5,y1:TERRACE+3,thin:true})),
 {x:FIRE.x,z:FIRE.z,r:.95,y0:0,y1:1.6,thin:true},
 {x:ROCKET.x,z:ROCKET.z,r:ROCKET.r,y0:TERRACE-.5,y1:TERRACE+ROCKET.high,id:'rocket'},{x:ROCKET.bench.x,z:ROCKET.bench.z-.7,bx:ROCKET.bench.x,bz:ROCKET.bench.z+.7,r:.4,y0:TERRACE-.5,y1:TERRACE+1,thin:true},
 (([a,b])=>({x:a.x,z:a.z,bx:b.x,bz:b.z,r:.26,y0:TERRACE-.5,y1:TERRACE+2.2,thin:true,id:'books'}))([inBooks(-1.5,-.7),inBooks(1.5,-.7)]),...[-1.65,1.65].map(a=>({...inBooks(a,1.15),r:.08,y0:TERRACE-.5,y1:TERRACE+2.3,thin:true})),{...inBooks(-1.15,.55),r:.45,y0:TERRACE-.5,y1:TERRACE+.8,thin:true},
 ...curve(LOOKOUT,LOOKOUT.r-.15,PI*.62,PI*1.38,LOOKOUT.y,LOOKOUT.y+.95,.14,{thin:true}),
 ...bridges.flatMap(b=>[-1,1].map(s=>{const w=(b.half+.08)*s,cx=b.x+cos(b.yaw)*w,cz=b.z-sin(b.yaw)*w,l=b.long*.82;return{x:cx-sin(b.yaw)*l,z:cz-cos(b.yaw)*l,bx:cx+sin(b.yaw)*l,bz:cz+cos(b.yaw)*l,r:.12,y0:b.y-.5,y1:b.y+1.5,thin:true}})),
];
if(SKY)for(const s of[-1,1])solids.push({x:SKY.x+cos(SKY.yaw)*s*DOOR.arch,z:SKY.z-sin(SKY.yaw)*s*DOOR.arch,r:.26,y0:SKY.y,y1:SKY.y+3,thin:true});
/** The roof garden's balustrade, open where the ramp arrives. */
{const m=MARKET,g=m.ramp,end=g.from+g.sweep;solids.push(...curve(m,m.r-.12,end+GAP,end+2*PI-.36,m.floor-.2,m.floor+.95,.12,{thin:true}));
 // and the ramp's outer rail
 const n=22;for(let i=1;i<n;i++){const a=g.from+g.sweep*i/n,b=g.from+g.sweep*(i+1)/n,r=m.r+g.wide+.02,y=mix(TERRACE,m.floor,i/n);solids.push({x:m.x+r*sin(a),z:m.z+r*cos(a),bx:m.x+r*sin(b),bz:m.z+r*cos(b),r:.1,y0:y-.4,y1:y+1.05,thin:true})}
 // and round the landing at its head, outside and across its end
 const last=g.from+g.sweep*LANDING,o=m.r+g.wide+.02;solids.push(...curve(m,o,end,last,m.floor-.4,m.floor+1.05,.1,{thin:true}),{x:m.x+(m.r-.05)*sin(last),z:m.z+(m.r-.05)*cos(last),bx:m.x+o*sin(last),bz:m.z+o*cos(last),r:.1,y0:m.floor-.4,y1:m.floor+1.05,thin:true});
 // under the high part of the ramp nobody walks through its wall
 for(let i=4;i<n;i++){const a=g.from+g.sweep*i/n,b=g.from+g.sweep*(i+1)/n,y=mix(TERRACE,m.floor,i/n);for(const r of[m.r+.12,m.r+g.wide-.12])if(i/n<UNDER)solids.push({x:m.x+r*sin(a),z:m.z+r*cos(a),bx:m.x+r*sin(b),bz:m.z+r*cos(b),r:.1,y0:0,y1:y-.35,thin:true})}}

const CELL=4,cells=new Map<number,Solid[]>(),cellKey=(i:number,j:number)=>i*4096+j;
const file=(s:Solid)=>{const x0=min(s.x,s.bx??s.x)-s.r-.6,x1=max(s.x,s.bx??s.x)+s.r+.6,z0=min(s.z,s.bz??s.z)-s.r-.6,z1=max(s.z,s.bz??s.z)+s.r+.6;for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=cellKey(i,j);const l=cells.get(k);if(l)l.push(s);else cells.set(k,[s])}};
solids.forEach(file);
/** Something new in the way (a stall, a person's bench); returns how to take it away. */
export function putSolid(s:Solid){solids.push(s);file(s);return()=>{solids.splice(solids.indexOf(s),1);for(const l of cells.values()){const i=l.indexOf(s);if(i>=0)l.splice(i,1)}}}
export const solidsAt=(x:number,z:number)=>cells.get(cellKey(Math.floor(x/CELL),Math.floor(z/CELL)))??[];
const BODY=.27;
/** The way really gone from here by that much: along walls, never through them, and not up a bank that is too steep. */
export function move(from:{x:number;y:number;z:number},by:P2):P2{
 let x=from.x+by.x,z=from.z+by.z;const far=hypot(x,z);if(far>SIZE-6){const k=(SIZE-6)/far;x*=k;z*=k}
 for(let pass=0;pass<4;pass++){let hit=false;for(const s of solidsAt(x,z)){if(from.y+1.7<s.y0||from.y+.3>s.y1)continue;const q=s.bx===undefined?s:(()=>{const t=seg({x,z},s,{x:s.bx!,z:s.bz!}).t;return{x:mix(s.x,s.bx!,t),z:mix(s.z,s.bz!,t)}})();const dx=x-q.x,dz=z-q.z,d=hypot(dx,dz),need=s.r+BODY;if(d<need-1e-6){hit=true;if(d<1e-5){x+=need;continue}x=q.x+dx/d*need;z=q.z+dz/d*need}}if(!hit)break}
 const y=ground(x,z,from.y);if(y>from.y+.47)return{x:0,z:0};
 // The gorge under the falls has an edge.
 if(y<-1&&from.y>-1)return{x:0,z:0};
 return{x:x-from.x,z:z-from.z};
}
/** How much of the way from a to b is free for the camera, 0 to 1. */
export function clear(a:number[],b:number[]):number{
 let best=1;const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1],seen=new Set<Solid>(),n=max(1,Math.ceil(hypot(dx,dz)/2));
 for(let i=0;i<=n;i++)for(const s of solidsAt(a[0]+dx*i/n,a[2]+dz*i/n)){if(s.thin||seen.has(s))continue;seen.add(s);const r=s.r+.18,L=dx*dx+dz*dz;if(L<1e-6)continue;
  const ex=(s.bx??s.x)-s.x,ez=(s.bz??s.z)-s.z,parts=s.bx===undefined?1:max(1,Math.ceil(hypot(ex,ez)/.5));for(let k=0;k<=(s.bx===undefined?0:parts);k++){const cx=s.x+ex*k/parts-a[0],cz=s.z+ez*k/parts-a[2],t=(cx*dx+cz*dz)/L,d2=cx*cx+cz*cz-t*t*L;if(d2>r*r)continue;const h=Math.sqrt((r*r-d2)/L),u=t-h;if(u<=0||u>=best)continue;const y=a[1]+dy*u;if(y>s.y0&&y<s.y1)best=u}}
 // Under a floor the camera stays under it.
 const m=MARKET;if(hypot(a[0]-m.x,a[2]-m.z)<m.r&&a[1]<m.floor-.3&&b[1]>m.floor-.45)best=min(best,max(.05,(m.floor-.45-a[1])/max(.01,dy)));
 return best;
}
export const place={ground,move,water,clear};
