// The Lost Star Calendar: every mission and every rule, with nothing drawn. The story is invented. Numbers marked as
// historical in records.ts come from published work; the puzzles only borrow the arithmetic.
export type Vec={x:number;h:number;n:number};
/** touch: look closely, once each. dial: turn things until they agree. pair: two places held at the same time. order: a sequence. */
export type Step=
 |{kind:'touch';id:string;at:string[];say:string;verb:string}
 |{kind:'dial';id:string;at:string[];goal:number[];size:number;start:number[];say:string;verb:string;/** What a dial position is called. */names?:string[]}
 |{kind:'days';id:string;at:string[];add:number[];goal:number;say:string;verb:string}
 |{kind:'pair';id:string;at:[string,string];say:string;verb:string}
 |{kind:'order';id:string;at:string[];goal:number[];say:string;verb:string};
export type Mission={id:string;title:string;place:string;zone:string;tell:string;hint:string;steps:Step[];/** A page of the star book, if this mission gives one. */page?:string;opens?:string;after:string};
const seq=(p:string,n:number)=>Array.from({length:n},(_,i)=>p+(i+1));
export const COUNTS=[90,8,250,236,177,584] as const,CROPS=['maize','beans','squash','cacao'] as const;
export const MISSIONS:readonly Mission[]=[
 {id:'gate',title:'The Gate Remembers',place:'Gate of First Light',zone:'gateway',tell:'Read the two standing stones, then light both braziers at the same time.',hint:'One on each brazier. Alone, touch one and run to the other before it dies down.',opens:'gate.door',after:'The door drops into the ground. It was built so that nobody could open it alone.',
  steps:[{kind:'touch',id:'stones',at:seq('gate.stela',2),say:'Read the standing stones',verb:'Read'},{kind:'pair',id:'fires',at:['gate.fireL','gate.fireR'],say:'Light both braziers together',verb:'Kindle'}]},
 {id:'bridge',title:'Two Banks',place:'River Causeway',zone:'bridge',tell:'The middle of the bridge has sunk. Hold both levers to bring it up.',hint:'The two levers stand side by side before the gap.',opens:'bridge.span',after:'The span locks level. The city is across the water.',
  steps:[{kind:'pair',id:'levers',at:['bridge.leverL','bridge.leverR'],say:'Hold both bridge levers',verb:'Pull'}]},
 {id:'market',title:'Count Like a Trader',place:'Market of Many Roads',zone:'market',tell:'Set the four counters to seven, thirteen, one and zero, using dots, bars and a shell.',hint:'A dot is one, a bar is five, a shell is nothing. The last two read together, upper and lower: one twenty and no ones.',page:'numbers',after:'Tally laughs. “One twenty and nothing left over. You will do well here.”',
  steps:[{kind:'dial',id:'counts',at:seq('market.count',4),goal:[7,13,1,0],size:20,start:[4,4,4,4],say:'Set the counters: 7, 13, 1, 0',verb:'Add one'}]},
 {id:'calendar',title:'Two Wheels',place:'Calendar Courtyard',zone:'calendar',tell:'Turn the wheels until number nine meets day-sign seven.',hint:'The levers move 1, 13 and 20 days. Thirteen days leave the small wheel where it was. Twenty leave the great wheel where it was.',page:'wheels',after:'Nine and seven stand together. That pairing will not return for two hundred and sixty days.',
  steps:[{kind:'days',id:'day',at:seq('cal.lever',3),add:[1,13,20],goal:86,say:'Bring 9 and sign 7 together',verb:'Turn'}]},
 {id:'sun',title:'Mirrors of the Sun',place:'Temple of the Sun',zone:'sun',tell:'Turn three mirrors to carry the light into the dark room.',hint:'The first sends light south, the second north-east, the third east through the door.',page:'sun',after:'Light runs from mirror to mirror and the disc at the back wakes.',
  steps:[{kind:'dial',id:'mirrors',at:seq('sun.mirror',3),goal:[4,1,2],size:8,start:[1,6,5],say:'Turn the mirrors toward each other',verb:'Turn',names:['north','north-east','east','south-east','south','south-west','west','north-west']}]},
 {id:'moon',title:'Six Moons',place:'Temple of the Moon',zone:'moon',tell:'Six moons make one hundred and seventy-seven days. Set each stone to thirty or twenty-nine, never the same twice in a row.',hint:'Begin with a long month: thirty, twenty-nine, thirty…',page:'moon',after:'Three long months and three short ones: 177 days, half a year of moons.',
  steps:[{kind:'dial',id:'months',at:seq('moon.tile',6),goal:[0,1,0,1,0,1],size:2,start:[0,0,0,0,0,0],say:'Six months that add up to 177 days',verb:'Change',names:['30','29']}]},
 {id:'jaguar',title:'Both Eyes Open',place:'Temple of the Jaguar',zone:'jaguar',tell:'Stand on both eyes at once. The mouth is a door.',hint:'The two bright plates before the great face.',opens:'jag.door',after:'The jaw slides aside. Cool air comes up from a stair.',
  steps:[{kind:'pair',id:'eyes',at:['jag.eyeL','jag.eyeR'],say:'Stand on both eyes',verb:'Wake'}]},
 {id:'water',title:'Still Water',place:'Still Water Cenote',zone:'cenote',tell:'Go down to the water and take rubbings of three stones.',hint:'Down the stair under the jaguar and through the caves, or by the long stair round the shaft.',page:'water',after:'Three rubbings. The carvings show a sky, with the water as its mirror.',
  steps:[{kind:'touch',id:'rubbings',at:seq('cen.rub',3),say:'Take rubbings beside the water',verb:'Take a rubbing'}]},
 {id:'falls',title:'Keeper of Rain',place:'Waterfall Temples',zone:'falls',tell:'Set three sluices so that the curtain of water parts.',hint:'High, low, high: the river goes round the shrine instead of over it.',opens:'falls.door',after:'The curtain parts down the middle. There was a door behind it all along.',
  steps:[{kind:'dial',id:'sluices',at:seq('falls.sluice',3),goal:[2,0,2],size:3,start:[0,1,0],say:'Set the sluices: high, low, high',verb:'Move',names:['low','middle','high']}]},
 {id:'under',title:'Echo Street',place:'City Under the City',zone:'undercity',tell:'The wall shows five marks. Sound the hanging stones in that order.',hint:'Second, fourth, first, fifth, third, counting from the west.',page:'echo',after:'The last note stays in the air longer than it should, and a hundred small lamps answer it.',
  steps:[{kind:'touch',id:'wall',at:['under.wall'],say:'Read the marks on the wall',verb:'Read'},{kind:'order',id:'chimes',at:seq('under.chime',5),goal:[1,3,0,4,2],say:'Sound the stones: 2, 4, 1, 5, 3',verb:'Sound'}]},
 {id:'library',title:'The Folded Book',place:'House of Folded Books',zone:'library',tell:'Put Venus back in order: its four seasons add up to 584 days.',hint:'Morning star 236, hidden 90, evening star 250, hidden 8.',page:'venus',after:'236, 90, 250, 8. Folio closes the book very gently.',
  steps:[{kind:'dial',id:'seasons',at:seq('lib.slot',4),goal:[3,0,2,1],size:6,start:[4,5,0,3],say:'Four seasons of Venus that make 584',verb:'Turn the page',names:COUNTS.map(String)}]},
 {id:'garden',title:'Forest Garden',place:'Forest Garden',zone:'garden',tell:'Tend the beds in the order that helps them: a pole, a climber, a cover, and shade last.',hint:'Maize, then beans, then squash, then cacao.',after:'Fern nods. “Each one makes room for the next. People still farm like this.”',
  steps:[{kind:'order',id:'beds',at:seq('garden.bed',4),goal:[0,1,2,3],say:'Tend maize, beans, squash, cacao',verb:'Tend'}]},
 {id:'mountain',title:'What the Mountain Saw',place:'Mountain Sanctuary',zone:'sanctuary',tell:'Climb to the sanctuary and read where three stars rise.',hint:'The path begins behind the Star Round.',after:'Three directions, copied down: two, seven, eleven.',
  steps:[{kind:'touch',id:'views',at:seq('mount.view',3),say:'Read the three horizon stones',verb:'Read'}]},
 {id:'stars',title:'Three Sighting Stones',place:'Temple of the Stars',zone:'stars',tell:'Point the three sights where the mountain stones said: two, seven, eleven.',hint:'Twelve notches on each. The first to two, the second to seven, the third to eleven.',opens:'obs.door',after:'Three sights, three stars. Far below, something heavy unlocks in the Star Round.',
  steps:[{kind:'dial',id:'sights',at:seq('stars.stone',3),goal:[2,7,11],size:12,start:[0,0,0],say:'Turn the sights to 2, 7 and 11',verb:'Turn'}]},
 {id:'round',title:'Five and Eight',place:'Star Round',zone:'observatory',tell:'Five rounds of Venus take as long as eight years. Set the rings to five and eight, then hold both plates.',hint:'5 × 584 = 8 × 365 = 2,920 days.',after:'Both rings turn at once and come back to the start together. The observatory is awake.',
  steps:[{kind:'dial',id:'rings',at:['obs.ringA','obs.ringB'],goal:[5,8],size:13,start:[1,1],say:'Gold ring to 5, green ring to 8',verb:'Turn'},{kind:'pair',id:'hold',at:['obs.holdA','obs.holdB'],say:'Hold both plates',verb:'Hold'}]},
 {id:'summit',title:'The Lost Star Calendar',place:'Stair of the Nine Skies',zone:'pyramid',tell:'Climb the great stair and set both discs together.',hint:'The discs stand either side of the summit door.',opens:'portal.ring',after:'The calendar is whole. In the plaza below, the ring opens toward Lemuria.',
  steps:[{kind:'pair',id:'discs',at:['summit.discL','summit.discR'],say:'Turn both discs together',verb:'Turn'}]},
];
export const PAGES:readonly {id:string;title:string}[]=[{id:'numbers',title:'The page of counting'},{id:'wheels',title:'The page of days'},{id:'sun',title:'The page of light'},{id:'moon',title:'The page of months'},{id:'water',title:'The page of still water'},{id:'echo',title:'The page of sounds'},{id:'venus',title:'The page of the bright star'}];
/** Seconds a pressed place stays held: enough for one person to run to the other. */
export const HOLD=9,TOGETHER=1.5;
export const stepKey=(m:Mission,s:Step)=>`${m.id}.${s.id}`;
const FACTS=new Map<string,{m:Mission;s:Step}>();const KNOWN=new Set<string>();
for(const m of MISSIONS)for(const s of m.steps){FACTS.set(stepKey(m,s),{m,s});KNOWN.add(stepKey(m,s));if(s.kind==='touch')for(const a of s.at)KNOWN.add(stepKey(m,s)+':'+a)}
const DIALS=new Map<string,{size:number;start:number}>();
for(const m of MISSIONS)for(const s of m.steps){if(s.kind==='dial')s.at.forEach((a,i)=>DIALS.set(a,{size:s.size,start:s.start[i]}));if(s.kind==='days')DIALS.set('days',{size:260,start:0});if(s.kind==='order')DIALS.set(stepKey(m,s),{size:s.goal.length+1,start:0})}

/** What the travellers share. Facts only ever get added; a dial remembers its latest turn. */
export type Shared={v:1;facts:string[];dials:Record<string,[value:number,turn:number]>;finds:Record<string,string>};
export const fresh=():Shared=>({v:1,facts:[],dials:{},finds:{}});
export const dial=(q:Shared,id:string)=>q.dials[id]?.[0]??DIALS.get(id)?.start??0;
export const has=(q:Shared,f:string)=>q.facts.includes(f);
export const stepDone=(q:Shared,m:Mission,s:Step)=>has(q,stepKey(m,s));
export const missionDone=(q:Shared,m:Mission)=>m.steps.every(s=>stepDone(q,m,s));
export const current=(q:Shared)=>MISSIONS.find(m=>!missionDone(q,m))??null;
export const currentStep=(q:Shared)=>{const m=current(q);return m?{m,s:m.steps.find(s=>!stepDone(q,m,s))!}:null};
export const doneCount=(q:Shared)=>MISSIONS.filter(m=>missionDone(q,m)).length;
export const pagesOf=(q:Shared)=>PAGES.filter(p=>MISSIONS.some(m=>m.page===p.id&&missionDone(q,m)));
export const isOpen=(q:Shared,what:string)=>MISSIONS.some(m=>m.opens===what&&missionDone(q,m));
/** The small wheel shows 1–13 and the great wheel sign 1–20, counted from day zero. */
export const dayOf=(d:number)=>({number:d%13+1,sign:d%20+1});
export type Did={q:Shared;/** what changed, for sound and words */did:'nothing'|'touched'|'turned'|'wrong'|'step'|'mission';mission?:Mission};
const add=(q:Shared,f:string):Shared=>has(q,f)?q:{...q,facts:[...q.facts,f]};
const turn=(q:Shared,id:string,v:number):Shared=>({...q,dials:{...q.dials,[id]:[v,(q.dials[id]?.[1]??0)+1]}});
const finish=(q:Shared,m:Mission,s:Step):Did=>{const w=add(q,stepKey(m,s));return{q:w,did:missionDone(w,m)?'mission':'step',mission:m}};
/** One traveller uses one place. `held` says how long ago each place was last pressed by anyone, in seconds. */
export function touch(q:Shared,at:string,held:Record<string,number>={},way:1|-1=1):Did{
 const c=currentStep(q);if(!c)return{q,did:'nothing'};const{m,s}=c,i=s.at.indexOf(at);if(i<0)return{q,did:'nothing'};
 if(s.kind==='touch'){const w=add(q,stepKey(m,s)+':'+at);return s.at.every(a=>has(w,stepKey(m,s)+':'+a))?finish(w,m,s):{q:w,did:w===q?'nothing':'touched'}}
 if(s.kind==='pair'){const other=s.at[1-i];return(held[other]??1e9)<=HOLD?finish(q,m,s):{q,did:'touched'}}
 if(s.kind==='days'){const w=turn(q,'days',(dial(q,'days')+s.add[i])%260);return dial(w,'days')===s.goal?finish(w,m,s):{q:w,did:'turned'}}
 if(s.kind==='order'){const k=stepKey(m,s),n=dial(q,k);if(s.goal[n]!==i){const back=s.goal[0]===i?1:0;return{q:turn(q,k,back),did:'wrong'}}const w=turn(q,k,n+1);return n+1===s.goal.length?finish(w,m,s):{q:w,did:'touched'}}
 const w=turn(q,at,(dial(q,at)+way+s.size)%s.size);return s.at.every((a,j)=>dial(w,a)===s.goal[j])?finish(w,m,s):{q:w,did:'turned'};
}
/** Two travellers' worlds become one: every fact of both, the later turn of each dial, the first finder's name. */
export function merge(a:Shared,b:Shared):Shared{
 const facts=[...a.facts,...b.facts.filter(f=>!a.facts.includes(f))],dials={...a.dials};
 for(const[k,v]of Object.entries(b.dials)){const w=dials[k];if(!w||v[1]>w[1]||(v[1]===w[1]&&v[0]>w[0]))dials[k]=v}
 return{v:1,facts,dials,finds:{...b.finds,...a.finds}};
}
/** Exact and bounded: used for saves and for what another tab sends. Unknown parts are dropped. */
export function readShared(raw:unknown,records:readonly string[]):Shared{
 const q=fresh();if(!raw||typeof raw!=='object')return q;const r=raw as Partial<Shared>;
 if(Array.isArray(r.facts))q.facts=[...new Set(r.facts.filter((f):f is string=>typeof f==='string'&&KNOWN.has(f)))];
 // A finished step without the ones before it cannot happen by playing, so it is not believed.
 let gap=false;const ok=new Set<string>();for(const m of MISSIONS)for(const s of m.steps){const k=stepKey(m,s);if(!gap)for(const f of q.facts)if(f===k||f.startsWith(k+':'))ok.add(f);if(!ok.has(k))gap=true}
 q.facts=q.facts.filter(f=>ok.has(f));
 if(r.dials&&typeof r.dials==='object')for(const[k,v]of Object.entries(r.dials)){const d=DIALS.get(k);if(d&&Array.isArray(v)&&v.length===2&&Number.isSafeInteger(v[0])&&v[0]>=0&&v[0]<d.size&&Number.isSafeInteger(v[1])&&v[1]>0&&v[1]<1e6)q.dials[k]=[v[0],v[1]]}
 if(r.finds&&typeof r.finds==='object')for(const[k,v]of Object.entries(r.finds))if(records.includes(k)&&typeof v==='string')q.finds[k]=v.replace(/[^\p{L}\p{N} .'-]/gu,'').slice(0,24)||'A traveller';
 return q;
}
/** What one traveller has done themselves. Nobody else can earn these for them. */
export type Mine={finds:string[];together:number;talked:string[];caves:boolean;summit:boolean};
export const freshMine=():Mine=>({finds:[],together:0,talked:[],caves:false,summit:false});
export const DEEDS:readonly {id:string;title:string;say:string;won:(m:Mine)=>boolean}[]=[
 {id:'first',title:'First Note',say:'Find one field note yourself',won:m=>m.finds.length>=1},{id:'keen',title:'Keen Eyes',say:'Find nine field notes yourself',won:m=>m.finds.length>=9},{id:'all',title:'Every Page',say:'Find all eighteen field notes yourself',won:m=>m.finds.length>=18},
 {id:'pair',title:'In Step',say:'Work a two-person mechanism with someone, at the same moment',won:m=>m.together>=1},{id:'pairs',title:'Four Hands',say:'Do it five times',won:m=>m.together>=5},
 {id:'talk',title:'Good Company',say:'Talk with everyone who will talk',won:m=>m.talked.length>=10},{id:'caves',title:'Under Everything',say:'Walk the city under the city',won:m=>m.caves},{id:'summit',title:'Nine Skies',say:'Climb the great stair',won:m=>m.summit},
];
export function readMine(raw:unknown,records:readonly string[],people:readonly string[]):Mine{const q=freshMine();if(!raw||typeof raw!=='object')return q;const r=raw as Partial<Mine>;const list=(v:unknown,of:readonly string[])=>Array.isArray(v)?[...new Set(v.filter(x=>of.includes(x)))]:[];q.finds=list(r.finds,records);q.talked=list(r.talked,people);q.together=Number.isSafeInteger(r.together)?Math.min(999,Math.max(0,r.together!)):0;q.caves=r.caves===true;q.summit=r.summit===true;return q}
