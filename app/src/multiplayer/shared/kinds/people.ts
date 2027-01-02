// Things between people: a group, something two do together, what one carries, and a trade. Nothing here happens to somebody
// who has not said yes.
import {away,count,isAlias,isWhere,no,onlyKeys,plain,word,yes,type Context,type Decision,type Json,type Thing,type Where} from '../contract';
const people=(v:unknown,most:number):v is string[]=>Array.isArray(v)&&v.length<=most&&v.every(isAlias)&&new Set(v).size===v.length;
const does=(v:unknown,all:readonly string[]):v is {do:string}=>plain(v)&&onlyKeys(v,'do')&&all.includes(v.do as string);
const withWho=(v:unknown,all:readonly string[])=>plain(v)&&onlyKeys(v,'do,who')&&all.includes(v.do as string)&&isAlias(v.who);
const now=(c:Context)=>Math.floor(c.time);

// ---- A group, up to eight. Its name is the one who began it: 'group:<alias>' ----
export type Trip={to:Where;label:string;by:string;/** When those who are ready go. */goes:number;ready:string[];stay:string[];gone:boolean};
export type Group={lead:string|null;in:string[];asked:Record<string,number>;gather:(Where&{label:string;by:string;at:number})|null;trip:Trip|null};
export type GroupWish={do:'begin'|'yes'|'no'|'leave'|'ready'|'stay'|'off'}|{do:'ask'|'lead';who:string}|{do:'gather'|'trip';to:Where;label:string};
export const GROUP=8,ASK_LASTS=60_000,READY=12_000;
const empty:Group={lead:null,in:[],asked:{},gather:null,trip:null};
export const groupOf=(all:Context['all'],who:string)=>all('group').find(([,g])=>(g as unknown as Group).in.includes(who))??null;
const without=(g:Group,who:string):Group=>{const rest=g.in.filter(x=>x!==who);if(rest.length<1)return empty;const t=g.trip;return{...g,in:rest,lead:g.lead===who?rest[0]:g.lead,trip:t&&t.by!==who?{...t,ready:t.ready.filter(x=>x!==who),stay:t.stay.filter(x=>x!==who)}:null,gather:g.gather?.by===who?null:g.gather}};
const allIn=(t:Trip,g:Group)=>g.in.every(x=>t.ready.includes(x)||t.stay.includes(x));
export const group:Thing<Group,GroupWish>={
 kind:'group',keep:false,start:k=>isAlias(k)?empty:null,
 state:(v):v is Group=>plain(v)&&onlyKeys(v,'lead,in,asked,gather,trip')&&people(v.in,GROUP)&&(v.lead===null?v.in.length===0:v.in.includes(v.lead as string))&&plain(v.asked)&&Object.entries(v.asked).length<=GROUP&&Object.entries(v.asked).every(([k,t])=>isAlias(k)&&count(t,1e14))
  &&(v.gather===null||(plain(v.gather)&&word(v.gather.label)&&isAlias(v.gather.by)&&count(v.gather.at,1e14)&&isWhere({place:v.gather.place,x:v.gather.x,y:v.gather.y,z:v.gather.z})))&&(v.trip===null||(plain(v.trip)&&isWhere(v.trip.to)&&word(v.trip.label)&&isAlias(v.trip.by)&&count(v.trip.goes,1e14)&&people(v.trip.ready,GROUP)&&people(v.trip.stay,GROUP)&&typeof v.trip.gone==='boolean')),
 wish:(v):v is GroupWish=>does(v,['begin','yes','no','leave','ready','stay','off'])||withWho(v,['ask','lead'])||(plain(v)&&onlyKeys(v,'do,to,label')&&(v.do==='gather'||v.do==='trip')&&isWhere(v.to)&&word(v.label)),
 rule(g,w,c):Decision<Group>{
  const t=now(c),mine=groupOf(c.all,c.who),inside=g.in.includes(c.who),asked=(g.asked[c.who]??0)>t;
  if(w.do==='begin')return mine?no('You are already in a group.'):g.in.length||c.key!==c.who?no('That is somebody else’s group.'):yes({...empty,lead:c.who,in:[c.who]});
  if(w.do==='yes'){if(!asked||!g.in.length)return no('That invitation has ended.');if(g.in.length>=GROUP)return no('This group is full.');const asks={...g.asked};delete asks[c.who];
   return yes({...g,in:[...g.in,c.who],asked:asks},mine?[[mine[0],without(mine[1] as unknown as Group,c.who) as unknown as Json]]:undefined)}
  if(w.do==='no'){const asks={...g.asked};if(!(c.who in asks))return no('That invitation has ended.');delete asks[c.who];return yes({...g,asked:asks})}
  if(!inside)return no('You are not in this group.');
  if(w.do==='leave')return yes(without(g,c.who));
  if(w.do==='ask'){if(g.in.includes(w.who))return no('They are already with you.');if(!c.at(w.who))return no('They are not here now.');if(!c.reach(w.who))return no('They only want to be asked by friends right now.');const open=Object.fromEntries(Object.entries(g.asked).filter(([,x])=>x>t));
   if(open[w.who])return no('You have asked them. Give them a moment.');if(g.in.length+Object.keys(open).length>=GROUP)return no('A group holds eight people.');return yes({...g,asked:{...open,[w.who]:t+ASK_LASTS}})}
  if(w.do==='lead')return g.lead!==c.who?no('Only the one who leads can hand that on.'):g.in.includes(w.who)?yes({...g,lead:w.who}):no('They are not in this group.');
  if(w.do==='gather')return yes({...g,gather:{...w.to,label:w.label,by:c.who,at:t}});
  if(w.do==='trip')return g.trip&&!g.trip.gone?no('The group is already getting ready.'):yes({...g,trip:{to:w.to,label:w.label,by:c.who,goes:t+(g.in.length>1?READY:0),ready:[c.who],stay:[],gone:false}});
  if(w.do==='off')return g.trip&&(g.trip.by===c.who||g.lead===c.who)?yes({...g,trip:null}):g.gather&&!g.trip&&(g.gather.by===c.who||g.lead===c.who)?yes({...g,gather:null}):no('Only the one who asked can call it off.');
  const trip=g.trip;if(!trip||trip.gone)return no('There is no journey to join now.');
  const ready=trip.ready.filter(x=>x!==c.who),stay=trip.stay.filter(x=>x!==c.who);(w.do==='ready'?ready:stay).push(c.who);const next={...trip,ready,stay};
  return yes({...g,trip:{...next,goes:allIn(next,g)?t:trip.goes}});
 },
 visible:(g,c)=>g.in.includes(c.who)||(g.asked[c.who]??0)>c.time,
 gone:(g,who,why)=>why==='lost'?null:g.in.includes(who)?yes(without(g,who)):who in g.asked?yes({...g,asked:Object.fromEntries(Object.entries(g.asked).filter(([k])=>k!==who))}):null,
 due:g=>{const all=[...Object.values(g.asked),...(g.trip?[g.trip.gone?g.trip.goes+4000:g.trip.goes]:[])];return all.length?Math.min(...all):null},
 // The time to get ready is over: whoever is ready goes. Nobody else is moved.
 late(g,c){const t=now(c),asked=Object.fromEntries(Object.entries(g.asked).filter(([,x])=>x>t)),q=g.trip;return yes({...g,asked,trip:!q||q.goes>t?q:!q.gone?{...q,gone:true}:q.goes+4000<=t?null:q})},
};
// ---- Two people, one move. 'duo:<the one who asks>' ----
export const DUOS=['dance','hug','lift','highfive','sit'] as const;export type DuoKind=typeof DUOS[number];
export const DUO_MS:Record<DuoKind,number>={dance:20_000,hug:3_600,lift:6_000,highfive:2_000,sit:600_000},DUO_ASK=15_000;
export type Duo={what:DuoKind|null;from:string|null;to:string|null;stage:'none'|'asked'|'on';at:number};
const calm:Duo={what:null,from:null,to:null,stage:'none',at:0};
export const duo:Thing<Duo,{do:'ask';who:string;what:DuoKind}|{do:'yes'|'no'|'stop'}>={
 kind:'duo',keep:false,start:k=>isAlias(k)?calm:null,
 state:(v):v is Duo=>plain(v)&&onlyKeys(v,'what,from,to,stage,at')&&count(v.at,1e14)&&(v.stage==='none'?v.what===null&&v.from===null&&v.to===null:(v.stage==='asked'||v.stage==='on')&&DUOS.includes(v.what as DuoKind)&&isAlias(v.from)&&isAlias(v.to)&&v.from!==v.to),
 wish:(v):v is {do:'ask';who:string;what:DuoKind}|{do:'yes'|'no'|'stop'}=>does(v,['yes','no','stop'])||(plain(v)&&onlyKeys(v,'do,who,what')&&v.do==='ask'&&isAlias(v.who)&&DUOS.includes(v.what as DuoKind)),
 rule(s,w,c){const t=now(c);
  if(w.do==='ask'){if(c.key!==c.who||w.who===c.who)return no('That does not work here.');if(s.stage!=='none'&&!(s.stage==='on'&&s.what==='sit'))return no('One thing after the other.');if(!c.nearby(w.who,5))return no('Come a little closer.');if(!c.reach(w.who))return no('They only want to be asked by friends right now.');
   return c.all('duo').some(([,d])=>{const q=d as unknown as Duo;return q.stage==='on'&&(q.from===w.who||q.to===w.who)})?no('They are busy just now.'):yes({what:w.what,from:c.who,to:w.who,stage:'asked',at:t})}
  if(w.do==='yes')return s.stage!=='asked'||s.to!==c.who?no('That question has ended.'):c.nearby(s.from!,6)?yes({...s,stage:'on',at:t+600}):no('You have walked too far apart.');
  return s.stage!=='none'&&(s.from===c.who||s.to===c.who)?yes(calm):no('That question has ended.')},
 visible:(s,c)=>s.stage==='on'||s.from===c.who||s.to===c.who,gone:()=>yes(calm),
 // Whoever gets up and goes has ended it.
 watch(s,c){if(s.stage!=='on'||c.time<s.at)return null;const a=c.at(s.from!),b=c.at(s.to!);return a&&b&&away(a,b)<=6?null:yes(calm)},
 due:s=>s.stage==='asked'?s.at+DUO_ASK:s.stage==='on'?s.at+DUO_MS[s.what!]:null,late:()=>yes(calm),
};
// ---- What one carries. Only things of the game: nothing here has a value outside it ----
export const ITEMS=['shell','feather','river-stone','flower','apple','ribbon','seed','lantern'] as const;export type Item=typeof ITEMS[number];
export type Pile=Partial<Record<Item,number>>;export type Bag={has:Pile};
export const pile=(v:unknown,most=99):v is Pile=>plain(v)&&Object.entries(v).every(([k,n])=>ITEMS.includes(k as Item)&&count(n,most,1));
const has=(a:Pile,b:Pile)=>Object.entries(b).every(([k,n])=>(a[k as Item]??0)>=n!),move=(a:Pile,less:Pile,more:Pile):Pile=>{const o:Pile={};for(const k of ITEMS){const n=(a[k]??0)-(less[k]??0)+(more[k]??0);if(n>0)o[k]=n}return o};
/** Everybody begins with the same few small things to give away. */
export const bag:Thing<Bag,{do:'look'}>={
 kind:'bag',keep:true,start:k=>isAlias(k)?{has:{shell:2,feather:1,flower:2,ribbon:1}}:null,state:(v):v is Bag=>plain(v)&&onlyKeys(v,'has')&&pile(v.has),wish:(v):v is {do:'look'}=>does(v,['look']),
 rule:(s,_w,c)=>c.key===c.who?yes(s):no('That is not yours.'),visible:(_s,c)=>c.key===c.who,
};
// ---- A trade, or something handed over. 'trade:<the one who asks>' ----
export type Side={who:string;gives:Pile;yes:boolean};
export type Trade={stage:'none'|'asked'|'open'|'done'|'off';why:string;gift:boolean;a:Side|null;b:Side|null;at:number;/** Counts the offers of this trade: who agrees says to which. */n:number};
const shut:Trade={stage:'none',why:'',gift:false,a:null,b:null,at:0,n:0};
export const TRADE_ASK=30_000,TRADE_REACH=8,TRADE_IDLE=180_000;
const sideOk=(v:unknown)=>plain(v)&&onlyKeys(v,'who,gives,yes')&&isAlias(v.who)&&pile(v.gives)&&typeof v.yes==='boolean';
export const inTrade=(all:Context['all'],who:string)=>all('trade').find(([,x])=>{const q=x as unknown as Trade;return(q.stage==='open'||q.stage==='asked')&&(q.a!.who===who||(q.stage==='open'&&q.b!.who===who))})??null;
export type TradeWish={do:'ask';who:string;gift?:Pile}|{do:'yes'|'no'|'unsure'|'clear'}|{do:'agree';n:number}|{do:'offer';gives:Pile};
const off=(s:Trade,why:string,t:number):Trade=>({...s,stage:'off',why,at:t});
export const trade:Thing<Trade,TradeWish>={
 // The trade itself is never stored. What changed hands is, in both bags at once.
 kind:'trade',keep:false,start:k=>isAlias(k)?shut:null,
 state:(v):v is Trade=>plain(v)&&onlyKeys(v,'stage,why,gift,a,b,at,n')&&count(v.n,1e6)&&['none','asked','open','done','off'].includes(v.stage as string)&&typeof v.why==='string'&&v.why.length<=80&&typeof v.gift==='boolean'&&count(v.at,1e14)&&(v.stage==='none'?v.a===null&&v.b===null:sideOk(v.a)&&sideOk(v.b)),
 wish:(v):v is TradeWish=>does(v,['yes','no','unsure','clear'])||(plain(v)&&((onlyKeys(v,'do,n')&&v.do==='agree'&&count(v.n,1e6))||(onlyKeys(v,'do,who,gift')&&v.do==='ask'&&isAlias(v.who)&&(v.gift===undefined||(pile(v.gift)&&Object.keys(v.gift).length>0)))||(onlyKeys(v,'do,gives')&&v.do==='offer'&&pile(v.gives)))),
 rule(s,w,c):Decision<Trade>{
  const t=now(c),holds=(who:string)=>(c.read('bag:'+who) as unknown as Bag|null)?.has??{};
  if(w.do==='ask'){
   if(c.key!==c.who||w.who===c.who)return no('That does not work here.');if(s.stage==='asked'||s.stage==='open'||inTrade(c.all,c.who))return no('Finish the one you have begun first.');if(!c.nearby(w.who,TRADE_REACH))return no('Come a little closer.');if(!c.reach(w.who))return no('They only want to be asked by friends right now.');
   if(inTrade(c.all,w.who))return no('They are busy just now.');if(w.gift&&!has(holds(c.who),w.gift))return no('You do not have that any more.');
   return yes({stage:'asked',why:'',gift:Boolean(w.gift),a:{who:c.who,gives:w.gift??{},yes:Boolean(w.gift)},b:{who:w.who,gives:{},yes:false},at:t,n:0});
  }
  const mine=s.a?.who===c.who?'a':s.b?.who===c.who?'b':null;if(!mine||s.stage==='none')return no('That trade has ended.');const other=mine==='a'?'b':'a';
  if(w.do==='clear')return s.stage==='done'||s.stage==='off'?yes(shut):no('It is still open.');
  if(s.stage==='done'||s.stage==='off')return no('That trade has ended.');
  if(w.do==='no')return yes(off(s,s.stage==='asked'&&mine==='b'?'Not now.':'The trade was called off.',t));
  if(!c.nearby(s[other]!.who,TRADE_REACH+2))return no('You have walked too far apart.');
  const settle=(q:Trade):Decision<Trade>=>{const A=holds(q.a!.who),B=holds(q.b!.who);if(!has(A,q.a!.gives)||!has(B,q.b!.gives))return yes(off(q,'Something is no longer there. Nothing was exchanged.',t));
   const x=move(A,q.a!.gives,q.b!.gives),y=move(B,q.b!.gives,q.a!.gives);if([...Object.values(x),...Object.values(y)].some(n=>n!>99))return no('There is no room for that many.');
   return yes({...q,stage:'done',at:t},[['bag:'+q.a!.who,{has:x} as unknown as Json],['bag:'+q.b!.who,{has:y} as unknown as Json]])};
  if(w.do==='yes')return s.stage!=='asked'||mine!=='b'?no('That question has ended.'):s.gift?settle({...s,b:{...s.b!,yes:true}}):yes({...s,stage:'open',at:t});
  if(s.stage!=='open')return no('Wait for their answer first.');
  // A changed offer takes both agreements back: nobody can slip something in at the last moment.
  if(w.do==='offer')return has(holds(c.who),w.gives)?yes({...s,a:{...s.a!,yes:false},b:{...s.b!,yes:false},[mine]:{who:c.who,gives:w.gives,yes:false},at:t,n:(s.n+1)%1e6}):no('You do not have that many.');
  if(w.do==='unsure')return yes({...s,[mine]:{...s[mine]!,yes:false}});
  // Nobody agrees to something that was not on their screen: a change that crossed this on its way counts first.
  if(w.do==='agree'&&w.n!==s.n)return no('The offer has changed. Look again before you agree.');
  const q:Trade={...s,[mine]:{...s[mine]!,yes:true},at:t};if(!Object.keys(s.a!.gives).length&&!Object.keys(s.b!.gives).length)return no('Put something down first.');return q.a!.yes&&q.b!.yes?settle(q):yes(q);
 },
 visible:(s,c)=>s.a?.who===c.who||s.b?.who===c.who,
 gone:(s,who,_why,c)=>s.stage==='asked'||s.stage==='open'?yes(off(s,(s.a!.who===who||s.b!.who===who)?'The connection broke, so nothing was exchanged.':s.why,now(c))):null,
 due:s=>s.stage==='asked'?s.at+TRADE_ASK:s.stage==='open'?s.at+TRADE_IDLE:s.stage==='done'||s.stage==='off'?s.at+20_000:null,
 late:(s,c)=>yes(s.stage==='asked'?off(s,'No answer yet. Try again later.',now(c)):s.stage==='open'?off(s,'It was quiet for a long time, so nothing was exchanged.',now(c)):shut),
};
