// Land one can dig (docs/tasks/M6-land.md). Only what was changed is kept, never the height itself: ground = the place's land + this.
// Pure: state and a wish go in, the new state or a refusal with its reason comes out. No drawing, no clock, no chance of its own.

/** Metres between two points of the fine ground, and of one step of height. */
export const CELL=.25,STEP=.02;
/** The practice bed in the Sanctuary's garden: whole metres, on flat ground, between the beds. */
export const PLOT={x:-43,z:-8,w:16,d:9};
export const NX=PLOT.w/CELL+1,NZ=PLOT.d/CELL+1,DEEPEST=1.2,HIGHEST=.8;
/** The most two neighbouring points may differ, in steps: no face of the ground is steeper than 39 degrees, so one always walks out. */
const SLIDE=7;
const LOW=-Math.round(DEEPEST/STEP),TOP=Math.round(HIGHEST/STEP),PAST=40,TREES=12;
const STONES=[{x:-33.5,z:-1.5},{x:-36,z:-5},{x:-31,z:-4.5}];

export const newLand=()=>({h:new Int16Array(NX*NZ),trees:[],stones:STONES.map((s,i)=>({id:i,...s})),held:null,past:[]});

const inside=(x,z)=>x>=PLOT.x&&x<=PLOT.x+PLOT.w&&z>=PLOT.z&&z<=PLOT.z+PLOT.d;
/** Metres the ground stands higher (or lower) here. Cut in triangles the way the mesh is cut, so feet stand on what the eye sees. */
export function heightAt(state,x,z){
 if(!inside(x,z))return 0;const u=(x-PLOT.x)/CELL,v=(z-PLOT.z)/CELL,i=Math.min(NX-2,u|0),j=Math.min(NZ-2,v|0),a=u-i,b=v-j,k=j*NX+i,h=state.h;
 return STEP*(a+b<=1?h[k]+(h[k+1]-h[k])*a+(h[k+NX]-h[k])*b:h[k+NX+1]+(h[k+NX]-h[k+NX+1])*(1-a)+(h[k+1]-h[k+NX+1])*(1-b));
}

const near=(a,x,z,r)=>Math.hypot(a.x-x,a.z-z)<r;
/** Five sizes; one more for every day on which it was watered. */
export const treeSize=t=>Math.min(5,1+t.watered.length);
/** Three days without water: it hangs its leaves and waits. It does not die. */
export const thirsty=(t,day)=>day-(t.watered.at(-1)??t.planted)>=3;
export const treeAt=(state,x,z,r=.9)=>state.trees.find(t=>near(t,x,z,r));
export const stoneAt=(state,x,z,r=1.2)=>state.stones.filter(s=>s.id!==state.held&&near(s,x,z,r)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
/** Why this spot may not be changed, or null. `blocked` is the place's own word about paths, beds and seats. */
export function why(x,z,blocked){if(!inside(x,z)||x<PLOT.x+.5||x>PLOT.x+PLOT.w-.5||z<PLOT.z+.5||z>PLOT.z+PLOT.d-.5)return'This ground stays as it is. Try the middle of the garden.';return blocked?.(x,z)??null}

/** Which points may move: not the rim, and nothing the place keeps. */
function loose(blocked){const m=new Uint8Array(NX*NZ);for(let j=2;j<NZ-2;j++)for(let i=2;i<NX-2;i++)m[j*NX+i]=blocked?.(PLOT.x+i*CELL,PLOT.z+j*CELL)?0:1;return m}
/** A bowl of change round a spot: `steps` at its middle, none at the radius. Returns what really moved. */
function bowl(h,free,x,z,r,steps){let sum=0;for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(!free[k])continue;const q=Math.hypot(PLOT.x+i*CELL-x,PLOT.z+j*CELL-z)/r;if(q>=1)continue;const to=Math.max(LOW,Math.min(TOP,h[k]+Math.round(steps*(1-q*q))));sum+=to-h[k];h[k]=to}return sum}
/** Loose earth slides until the walls hold. */
function slide(h,free){for(let pass=0;pass<400;pass++){let moved=false;for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;for(const n of[i<NX-1?k+1:-1,j<NZ-1?k+NX:-1]){if(n<0)continue;const d=h[k]-h[n];if(Math.abs(d)<=SLIDE)continue;const hi=d>0?k:n,lo=d>0?n:k,by=Math.ceil((Math.abs(d)-SLIDE)/2);
   // the rim and what is kept never move; their neighbour gives way alone
   if(free[hi]){h[hi]-=by;moved=true}if(free[lo]){h[lo]+=by;moved=true}}}if(!moved)break}}

const keep=(s)=>({h:s.h.slice(),trees:s.trees.map(t=>({...t,watered:[...t.watered]})),stones:s.stones.map(q=>({...q}))});
const done=(s,next,said)=>({state:{...next,held:next.held??null,past:[...s.past.slice(1-PAST),keep(s)]},said});

/** wish: {do: dig|heap|plant|water|lift|drop|undo|back, at:{x,z}, from:{x,z}, day, chance, blocked(x,z)} */
export function apply(s,wish){
 const{do:what,at,from,day=0,chance=.5,blocked}=wish;
 if(what==='undo'){const last=s.past.at(-1);return last?{state:{...keep(last),held:null,past:s.past.slice(0,-1)},said:'Undone'}:{no:'Nothing to undo'}}
 if(what==='back'){const fresh=newLand();return done(s,fresh,'The land is as it was')}
 if(what==='lift'){if(s.held!==null)return{no:'Your hands are already holding one'};const q=stoneAt(s,at.x,at.z);return q?{state:{...s,held:q.id},said:'Up it comes'}:{no:'No loose stone there'}}
 const no=why(at.x,at.z,blocked);if(no)return{no};
 const next=keep(s);
 if(what==='drop'){if(s.held===null)return{no:'Your hands are empty'};if(treeAt(s,at.x,at.z,.6)||stoneAt(s,at.x,at.z,.5))return{no:'Something stands there already'};Object.assign(next.stones.find(q=>q.id===s.held),{x:at.x,z:at.z});return done(s,next,'Set down')}
 if(what==='water'){const t=treeAt(next,at.x,at.z);if(!t)return{no:'Nothing here to water. Plant a tree first.'};if(t.watered.at(-1)===day)return{no:'It has had enough for today'};t.watered.push(day);if(t.watered.length>9)t.watered.shift();return done(s,next,treeSize(t)<5?'It drinks, and grows':'It drinks, and stands tall')}
 if(treeAt(s,at.x,at.z,what==='plant'?1.4:1))return{no:'Your tree has its roots there. A few steps further.'};
 const free=loose(blocked);
 if(what==='plant'){if(heightAt(s,at.x,at.z)>-.08)return{no:'Dig a little hole first'};if(s.trees.length>=TREES)return{no:'The garden is full of trees'};
  // the earth goes back round the roots
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(free[k]&&next.h[k]<-3&&Math.hypot(PLOT.x+i*CELL-at.x,PLOT.z+j*CELL-at.z)<.7)next.h[k]=-3}slide(next.h,free);
  next.trees.push({id:s.trees.length?Math.max(...s.trees.map(t=>t.id))+1:1,x:at.x,z:at.z,planted:day,watered:[],seed:chance});return done(s,next,'Planted. Now it needs water.')}
 if(what==='dig'){if(heightAt(s,at.x,at.z)<=-DEEPEST+.1)return{no:'Rock. That is deep enough.'};const taken=-bowl(next.h,free,at.x,at.z,.75,-11);if(!taken)return{no:'The shovel finds nothing to move here'};
  // the same earth goes to a heap at the side, never in front of the feet
  const dx=at.x-(from?.x??at.x),dz=at.z-(from?.z??at.z-1),l=Math.hypot(dx,dz)||1;for(const side of[1,-1]){const x=at.x-dz/l*1.5*side,z=at.z+dx/l*1.5*side;if(why(x,z,blocked)||treeAt(s,x,z,1.2))continue;let weight=0;const probe=new Int16Array(NX*NZ);weight=bowl(probe,free,x,z,.75,40)/40;if(weight>1){bowl(next.h,free,x,z,.75,taken/weight);break}}
  slide(next.h,free);return done(s,next)}
 if(what==='heap'){if(heightAt(s,at.x,at.z)>=HIGHEST-.1)return{no:'High enough'};if(from&&near(from,at.x,at.z,.8))return{no:'Not on your own feet'};if(!bowl(next.h,free,at.x,at.z,.75,11))return{no:'No earth can lie here'};slide(next.h,free);return done(s,next)}
 return{no:'That cannot be done here'};
}

/** What is kept on the device: only what differs from the untouched garden. A stone in the hands is kept where it was lifted. */
export const save=s=>JSON.stringify({v:1,h:Array.from(s.h.keys()).filter(k=>s.h[k]).map(k=>[k,s.h[k]]),trees:s.trees,stones:s.stones});
/** Anything missing or unreadable is the untouched garden: an old save has none of this. */
export function load(text){const s=newLand();let d;try{d=JSON.parse(text)}catch{return s}if(!d||typeof d!=='object')return s;
 for(const[k,v]of Array.isArray(d.h)?d.h:[])if(Number.isInteger(k)&&k>=0&&k<s.h.length&&Number.isFinite(v))s.h[k]=Math.max(LOW,Math.min(TOP,Math.round(v)));
 const ok=q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&inside(q.x,q.z);
 if(Array.isArray(d.trees))s.trees=d.trees.filter(ok).slice(0,TREES).map((t,i)=>({id:Number(t.id)||i+1,x:t.x,z:t.z,planted:Number(t.planted)||0,watered:Array.isArray(t.watered)?t.watered.filter(Number.isFinite):[],seed:Number(t.seed)||0}));
 if(Array.isArray(d.stones))for(const q of d.stones.filter(ok)){const mine=s.stones.find(x=>x.id===q.id);if(mine)Object.assign(mine,{x:q.x,z:q.z})}
 return s;
}
