// Five worked examples of how something joins the shared world: a power, a piece of changed land, an animal, a trade with the
// satchel, a step of a story. Not part of the game. docs/design/shared-things.md explains them; plug-in.test.ts runs them.
import {away,count,isAlias,isWhere,no,onlyKeys,plain,yes,type Context,type Json,type Thing,type Where} from '../../app/src/multiplayer/shared/contract';

// ---- 1. A power: "Kindle" lights a lamp that is in reach. 'glow:<the player>' is that player's own energy and rest. ----
// The power's numbers stay in Duet's rules.mjs; this stands in for it with the same plain question and answer.
const KINDLE={reach:5,cost:20,rest:1000},FULL=100,BACK=5/* a second */;
const mayKindle=(q:{learned:boolean;energy:number;rested:boolean;metres:number})=>!q.learned?'You have not learned that yet.':q.energy<KINDLE.cost?'Breathe a little first.':!q.rested?'One moment.':q.metres>KINDLE.reach?'Too far away.':null;
export type Glow={energy:number;at:number;used:number;knows:string[]};
export const glow:Thing<Glow,{do:'kindle';lamp:string}|{do:'learn';power:string}>={
 kind:'glow',keep:true,start:k=>isAlias(k)?{energy:FULL,at:0,used:0,knows:[]}:null,
 state:(v):v is Glow=>plain(v)&&onlyKeys(v,'energy,at,used,knows')&&typeof v.energy==='number'&&v.energy>=0&&v.energy<=FULL&&count(v.at,1e14)&&count(v.used,1e14)&&Array.isArray(v.knows)&&v.knows.length<=100&&v.knows.every(k=>typeof k==='string'&&k.length<24),
 wish:(v):v is {do:'kindle';lamp:string}|{do:'learn';power:string}=>plain(v)&&(v.do==='kindle'?onlyKeys(v,'do,lamp')&&typeof v.lamp==='string'&&v.lamp.length<40:v.do==='learn'&&onlyKeys(v,'do,power')&&v.power==='kindle'),
 rule(s,w,c){
  if(c.key!==c.who)return no('That is not yours.');// a power acts for the one who uses it, and never on a person
  if(w.do==='learn')return s.knows.includes(w.power)?no('You know that already.'):yes({...s,knows:[...s.knows,w.power]});
  const lamp='torch:'+w.lamp,o=c.read(lamp) as Torch|null;if(!o)return no('There is nothing to light.');if(o.lit)return no('It is burning already.');
  const t=Math.floor(c.time),energy=Math.min(FULL,s.energy+(t-s.at)/1000*BACK),why=mayKindle({learned:s.knows.includes('kindle'),energy,rested:t-s.used>=KINDLE.rest,metres:away(c.where,o.at)});
  return why?no(why):yes({...s,energy:energy-KINDLE.cost,at:t,used:t},[[lamp,{...o,lit:true} as unknown as Json]]);// the energy and the lamp: both, or neither
 },
 visible:(_s,c)=>c.key===c.who,// only the lamp is everybody's business
};
export type Torch={at:Where;lit:boolean};
export const torch:Thing<Torch,{do:'rest'}>={kind:'torch',keep:true,start:k=>k==='gate'?{at:{place:'earth',x:0,y:0,z:0},lit:false}:null,state:(v):v is Torch=>plain(v)&&onlyKeys(v,'at,lit')&&isWhere(v.at)&&typeof v.lit==='boolean',wish:(v):v is {do:'rest'}=>plain(v)&&onlyKeys(v,'do')&&v.do==='rest',rule:(s,_w,c)=>away(c.where,s.at)<4?yes({...s,lit:false}):no('Come a little closer.'),visible:()=>true};

// ---- 2. Changed land: one piece of 8 × 8 m, heights on a 25 cm grid in steps of 2 cm. 'land:<place>:<px>:<pz>' ----
export const PIECE=8,CELLS=32,DEEPEST=-120,HIGHEST=100/* steps of 2 cm: 2.4 m down, 2 m up */;
/** Only what differs from the recorded land is kept: cell number → steps. Duet's own sums for the slope go where `dig` is. */
export type Land={h:{readonly [cell:string]:number};day:number};
const pieceOf=(k:string)=>{const m=/^([a-z0-9-]{1,40}):(-?\d{1,4}):(-?\d{1,4})$/.exec(k.replace(/\+/g,'-'));return m?{place:m[1],x:+m[2]*PIECE,z:+m[3]*PIECE}:null};
const dig=(h:Land['h'],cx:number,cz:number,by:number):Land['h']=>{const o:Record<string,number>={...h};for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++){if(x<0||z<0||x>=CELLS||z>=CELLS)continue;const i=z*CELLS+x,k=Math.hypot(x-cx,z-cz);if(k>2.3)continue;const v=Math.max(DEEPEST,Math.min(HIGHEST,(o[i]??0)+Math.round(by*(1-k/3.2))));if(v)o[i]=v;else delete o[i]}return o};
export const land:Thing<Land,{do:'dig'|'heap';x:number;z:number}>={
 kind:'land',keep:true,start:k=>pieceOf(k)?.place==='earth'?{h:{},day:0}:null,
 state:(v):v is Land=>plain(v)&&onlyKeys(v,'h,day')&&count(v.day,1e6)&&plain(v.h)&&Object.entries(v.h).every(([i,n])=>count(+i,CELLS*CELLS-1)&&count(n,HIGHEST,DEEPEST)&&n!==0),
 wish:(v):v is {do:'dig'|'heap';x:number;z:number}=>plain(v)&&onlyKeys(v,'do,x,z')&&(v.do==='dig'||v.do==='heap')&&count(v.x,CELLS-1)&&count(v.z,CELLS-1),
 rule(s,w,c){const p=pieceOf(c.key)!,spot={place:p.place,x:p.x+w.x/4,z:p.z+w.z/4};if(away(c.where,spot)>3.5)return no('Come a little closer.');
  // Nobody loses the ground under their feet: the game sees people in reach, and so does the rule.
  const h=dig(s.h,w.x,w.z,w.do==='dig'?-8:8);return Object.keys(h).length>600?no('This piece of ground has been worked enough.'):yes({h,day:Math.floor(c.time/86_400_000)})},
 visible:(_s,c)=>{const p=pieceOf(c.key)!;return away(c.where,p)<250},// far pieces are told when somebody comes near
};

// ---- 3. An animal: who is riding it. Where it runs is the rider's position; where it waits is kept here. 'animal:<name>' ----
export type Animal={at:Where;rider:string|null};const HERD:Record<string,Where>={moss:{place:'earth',x:10,y:0,z:0}};
export const animal:Thing<Animal,{do:'mount'|'dismount'}>={
 kind:'animal',keep:true,start:k=>Object.keys(HERD).includes(k)?{at:HERD[k],rider:null}:null,rest:s=>({...s,rider:null}),
 state:(v):v is Animal=>plain(v)&&onlyKeys(v,'at,rider')&&isWhere(v.at)&&(v.rider===null||isAlias(v.rider)),wish:(v):v is {do:'mount'|'dismount'}=>plain(v)&&onlyKeys(v,'do')&&(v.do==='mount'||v.do==='dismount'),
 rule(s,w,c){if(w.do==='dismount')return s.rider===c.who?yes({at:c.where,rider:null}):no('You are not riding it.');
  return s.rider===c.who?no('You are on it.'):s.rider?no('Somebody is riding already.'):c.all('animal').some(([,a])=>(a as Animal).rider===c.who)?no('One at a time.'):away(c.where,s.at)>3?no('Come a little closer.'):yes({...s,rider:c.who})},
 visible:()=>true,
 // The line broke: it waits where the rider was last seen. Back within the minute, they can get on again.
 gone:(s,who,why,c)=>s.rider===who&&why!=='blocked'?yes({at:c.at(who)??s.at,rider:null}):null,
};

// ---- 4. The satchel: a trade never moves things itself. It names both bags in `also`, and everything is kept or nothing is. ----
// kinds/people.ts has the whole of it (`trade`, `bag`). For Duet's satchel only the bag changes: what a thing is, and what stays.
export type Satchel={has:{readonly [item:string]:number};/** Quest things, friends, and gifts with a name on them. */stays:string[]};
export const canGive=(s:Satchel,pile:Satchel['has'])=>Object.entries(pile).every(([k,n])=>!s.stays.includes(k)&&(s.has[k]??0)>=n);
export function swap(a:Satchel,b:Satchel,fromA:Satchel['has'],fromB:Satchel['has']):[Satchel,Satchel]|null{
 if(!canGive(a,fromA)||!canGive(b,fromB))return null;const put=(s:Satchel,less:Satchel['has'],more:Satchel['has']):Satchel=>{const has:Record<string,number>={...s.has};for(const[k,n]of Object.entries(less))has[k]-=n;for(const[k,n]of Object.entries(more))has[k]=(has[k]??0)+n;return{...s,has:Object.fromEntries(Object.entries(has).filter(([,n])=>n>0))}};
 return[put(a,fromA,fromB),put(b,fromB,fromA)];
}

// ---- 5. A step of a story: who has done which part. 'story:<quest>'. What a step gives is given once, by the game, to whoever is named. ----
export type Story={done:{readonly [step:string]:string[]}};const STEPS:Record<string,{id:string;at:Where;hands:number}[]>={spring:[{id:'listen',at:{place:'earth',x:0,y:0,z:0},hands:1},{id:'clear',at:{place:'earth',x:4,y:0,z:0},hands:2}]};
export const story:Thing<Story,{do:'help';step:string}>={
 kind:'story',keep:true,start:k=>Object.keys(STEPS).includes(k)?{done:{}}:null,
 state:(v):v is Story=>plain(v)&&onlyKeys(v,'done')&&plain(v.done)&&Object.values(v.done).every(l=>Array.isArray(l)&&l.length<=8&&l.every(isAlias)),wish:(v):v is {do:'help';step:string}=>plain(v)&&onlyKeys(v,'do,step')&&v.do==='help'&&typeof v.step==='string'&&v.step.length<24,
 rule(s,w,c){const all=STEPS[c.key],i=all.findIndex(q=>q.id===w.step),q=all[i],full=(k:number)=>(s.done[all[k].id]?.length??0)>=all[k].hands;if(!q)return no('There is no such step.');
  if(all.some((_,k)=>k<i&&!full(k)))return no('Something else comes first.');const did=s.done[q.id]??[];if(did.includes(c.who))return no('You have done your part.');if(full(i))return no('That is done.');
  return away(c.where,q.at)>4?no('Come a little closer.'):yes({done:{...s.done,[q.id]:[...did,c.who]}})},
 visible:()=>true,
};
export type {Context};
