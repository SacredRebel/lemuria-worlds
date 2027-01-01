// The small shared things: a stone for two, a door, seats, lamps, a plant, a piece of ground. Each is one pure rule.
import {away,count,isAlias,isWhere,no,onlyKeys,plain,real,round,yes,type Context,type Thing,type Where} from '../contract';
import {BEDS,DOORS,LAMPS,SEATS,SOIL,STONES} from '../spots';
const does=<T extends string>(v:unknown,all:readonly T[]):v is {do:T}=>plain(v)&&onlyKeys(v,'do')&&all.includes(v.do as T);
const near=(a:Where,b:Where,m:number)=>away(a,b)<=m;
const by=(all:Readonly<Record<string,Where>>,key:string)=>Object.keys(all).includes(key)?all[key]:null;
const TOO_FAR='Come a little closer.';
/** Whoever does something with a thing that has a fixed place stands beside it. */
const beside=(c:Context,all:Readonly<Record<string,Where>>,m=3.2)=>{const at=by(all,c.key);return Boolean(at&&near(c.where,at,m))};

// ---- A stone that two people can carry ----
/** `at` is where it lies, or where it was lifted; while it is carried it is drawn between the two. */
export type Stone={at:Where;/** Who holds an end, in the order they came. */hold:string[];/** When both had it: from then on it is in the air. */up:number};
export const LIFTERS=2,APART=5;
export const middle=(a:Where,b:Where):Where=>({place:a.place,x:round((a.x+b.x)/2),y:round(Math.min(a.y,b.y)),z:round((a.z+b.z)/2)});
const setDown=(s:Stone,at:(a:string)=>Where|null,leaves:readonly string[]):Stone=>{const p=s.hold.map(at),put=s.up&&p[0]&&p[1]&&near(p[0],p[1],APART*2)?middle(p[0],p[1]):s.at;return{hold:s.hold.filter(h=>!leaves.includes(h)),up:0,at:put}};
export const stone:Thing<Stone,{do:'hold'|'down'}>={
 kind:'stone',keep:true,start:k=>{const at=by(STONES,k);return at&&{at,hold:[],up:0}},rest:s=>({...s,hold:[],up:0}),
 state:(v):v is Stone=>plain(v)&&onlyKeys(v,'at,hold,up')&&isWhere(v.at)&&Array.isArray(v.hold)&&v.hold.length<=LIFTERS&&v.hold.every(isAlias)&&new Set(v.hold).size===v.hold.length&&count(v.up,1e14)&&(v.up===0||v.hold.length===LIFTERS),
 wish:(v):v is {do:'hold'|'down'}=>does(v,['hold','down'] as const),
 rule(s,w,c){
  if(w.do==='down')return s.hold.includes(c.who)?yes(setDown(s,a=>a===c.who?c.where:c.at(a),/* set down by one is set down for both */s.up?s.hold:[c.who])):no('You are not holding it.');
  if(s.hold.includes(c.who))return no('You already have your end.');if(s.hold.length>=LIFTERS)return no('Two people are already carrying it.');
  if(!near(c.where,s.at,3))return no(TOO_FAR);if(c.all('stone').some(([,o])=>(o as Stone).hold.includes(c.who)))return no('Your hands are full.');
  const hold=[...s.hold,c.who];return yes({at:s.at,hold,up:hold.length===LIFTERS?Math.floor(c.time):0});
 },
 visible:()=>true,gone:(s,who,_why,c)=>s.hold.includes(who)?yes(setDown(s,c.at,[who])):null,
 // Whoever walks off alone has let go. Nobody is pulled along.
 watch(s,c){if(!s.hold.length)return null;const p=s.hold.map(c.at),gone=s.hold.filter((_,i)=>!p[i]||(!s.up&&!near(p[i]!,s.at,4)));return gone.length?yes(setDown(s,c.at,gone)):s.up&&!near(p[0]!,p[1]!,APART)?yes(setDown(s,c.at,s.hold)):null},
};
// ---- A gate ----
export type Door={open:boolean;shuts:number};
export const DOOR_OPEN=12_000;
export const door:Thing<Door,{do:'open'|'shut'}>={
 kind:'door',keep:false,start:k=>by(DOORS,k)&&{open:false,shuts:0},state:(v):v is Door=>plain(v)&&onlyKeys(v,'open,shuts')&&typeof v.open==='boolean'&&count(v.shuts,1e14),wish:(v):v is {do:'open'|'shut'}=>does(v,['open','shut'] as const),
 rule:(_s,w,c)=>!beside(c,DOORS,4)?no(TOO_FAR):yes(w.do==='open'?{open:true,shuts:Math.floor(c.time)+DOOR_OPEN}:{open:false,shuts:0}),visible:()=>true,due:s=>s.open?s.shuts:null,late:()=>yes({open:false,shuts:0}),
};
// ---- Seats ----
export type Seat={who:string|null};
export const seat:Thing<Seat,{do:'sit'|'rise'}>={
 kind:'seat',keep:false,start:k=>by(SEATS,k)&&{who:null},state:(v):v is Seat=>plain(v)&&onlyKeys(v,'who')&&(v.who===null||isAlias(v.who)),wish:(v):v is {do:'sit'|'rise'}=>does(v,['sit','rise'] as const),
 rule(s,w,c){if(w.do==='rise')return s.who===c.who?yes({who:null}):no('That is not your seat.');if(!beside(c,SEATS,2.5))return no(TOO_FAR);if(s.who&&s.who!==c.who)return no('Somebody is sitting there. There is room beside them.');
  const mine=c.all('seat').find(([,o])=>(o as Seat).who===c.who);return yes({who:c.who},mine&&s.who!==c.who?[[mine[0],{who:null}]]:undefined)},
 visible:()=>true,gone:(s,who)=>s.who===who?yes({who:null}):null,
};
// ---- Lamps ----
export type Lamp={lit:boolean};
export const lamp:Thing<Lamp,{do:'light'|'rest'}>={
 kind:'lamp',keep:true,start:k=>by(LAMPS,k)&&{lit:false},state:(v):v is Lamp=>plain(v)&&onlyKeys(v,'lit')&&typeof v.lit==='boolean',wish:(v):v is {do:'light'|'rest'}=>does(v,['light','rest'] as const),
 rule:(s,w,c)=>!beside(c,LAMPS)?no(TOO_FAR):s.lit===(w.do==='light')?no(s.lit?'It is already shining.':'It is already resting.'):yes({lit:w.do==='light'}),visible:()=>true,
};
// ---- A plant ----
export const PLANTS=['apple','sage','lily'] as const;export type PlantId=typeof PLANTS[number];
export type Plant={what:PlantId|null;at:number;/** Waterings that counted, and the last one. */care:number;last:number;by:string[]};
/** A drink lasts a while; sooner it is not thirsty. Growth counts care and time, so nobody can hurry it alone by pressing. */
export const THIRST=20_000,GROWN=6;
export const plantSize=(p:Plant,time:number)=>!p.what?0:Math.min(1,.12+.88*(p.care/GROWN)*Math.min(1,.55+.45*Math.max(0,time-p.at)/90_000));
export const thirsty=(p:Plant,time:number)=>Boolean(p.what)&&p.care<GROWN&&time-p.last>=THIRST;
export const plant:Thing<Plant,{do:'plant';what:PlantId}|{do:'water'}>={
 kind:'plant',keep:true,start:k=>by(BEDS,k)&&{what:null,at:0,care:0,last:0,by:[]},
 state:(v):v is Plant=>plain(v)&&onlyKeys(v,'what,at,care,last,by')&&(v.what===null||PLANTS.includes(v.what as PlantId))&&count(v.at,1e14)&&count(v.care,GROWN)&&count(v.last,1e14)&&Array.isArray(v.by)&&v.by.length<=8&&v.by.every(isAlias),
 wish:(v):v is {do:'plant';what:PlantId}|{do:'water'}=>does(v,['water'] as const)||(plain(v)&&onlyKeys(v,'do,what')&&v.do==='plant'&&PLANTS.includes(v.what as PlantId)),
 rule(s,w,c){if(!beside(c,BEDS))return no(TOO_FAR);const t=Math.floor(c.time),who=s.by.includes(c.who)?s.by:[...s.by.slice(-7),c.who];
  if(w.do==='plant')return s.what?no('Something already grows here.'):yes({what:w.what,at:t,care:0,last:t-THIRST,by:[c.who]});
  if(!s.what)return no('Plant something first.');if(s.care>=GROWN)return no('It is fully grown.');return thirsty(s,t)?yes({...s,care:s.care+1,last:t,by:who}):no('It has enough water for now.')},
 visible:()=>true,
};
// ---- A piece of ground whose height changes ----
/** `h`: for each cell that changed, how many steps of 5 cm it is higher or lower than the land. */
export type Soil={h:Record<string,number>};
export const STEP=.05,DEEP=-8,HIGH=8;
export const cellOf=(x:number,z:number)=>{const k=SOIL.size/SOIL.cells,i=Math.floor((x-SOIL.x+SOIL.size/2)/k),j=Math.floor((z-SOIL.z+SOIL.size/2)/k);return i>=0&&j>=0&&i<SOIL.cells&&j<SOIL.cells?j*SOIL.cells+i:null};
export const soil:Thing<Soil,{do:'dig'|'fill';x:number;z:number}>={
 kind:'soil',keep:true,start:k=>k==='meadow'?{h:{}}:null,
 state:(v):v is Soil=>plain(v)&&onlyKeys(v,'h')&&plain(v.h)&&Object.entries(v.h).every(([k,n])=>/^\d{1,3}$/.test(k)&&Number(k)<SOIL.cells**2&&Number.isInteger(n)&&(n as number)>=DEEP&&(n as number)<=HIGH&&n!==0),
 wish:(v):v is {do:'dig'|'fill';x:number;z:number}=>plain(v)&&onlyKeys(v,'do,x,z')&&(v.do==='dig'||v.do==='fill')&&real(v.x,8000)&&real(v.z,8000),
 rule(s,w,c){if(c.where.place!==SOIL.place||Math.hypot(c.where.x-w.x,c.where.z-w.z)>3.5)return no(TOO_FAR);const mid=cellOf(w.x,w.z);if(mid===null)return no('The ground is too firm there. Try inside the soft patch.');
  const h={...s.h},n=SOIL.cells,i=mid%n,j=Math.floor(mid/n),down=w.do==='dig',get=(k:number)=>h[k]??0;if(down?get(mid)<=DEEP:get(mid)>=HIGH)return no(down?'Deep enough. Water would come in.':'High enough. It would slide.');
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>=n||b>=n)continue;const k=b*n+a,by=di&&dj?1:di||dj?2:3,v=Math.max(DEEP,Math.min(HIGH,get(k)+(down?-by:by)));if(v)h[k]=v;else delete h[k]}
  return yes({h})},
 visible:()=>true,
};
