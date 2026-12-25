// The small community that grows on the land as the player builds with it: water, energy, food, homes, soil, wildlife,
// learning, making and togetherness, joined by a few plain rules. A teaching model with invented numbers. It measures
// nothing real, predicts nothing about the ranch, and no engineering or yield claim rests on it. Pure and deterministic.
import {rains,type Garden} from './garden';
import {seasonOf,type Season} from './climate';

export type WorkId='rain-tanks'|'solar-roof'|'battery'|'reed-bed'|'food-forest'|'hedgerow'|'creek'|'earth-home'|'seed-library'|'open-kitchen'|'makers';
export type Sector='water'|'energy'|'food'|'homes'|'soil'|'life'|'learning'|'making'|'together';
export type Material='basket'|'compost'|'mulch';
export type Work={id:WorkId;name:string;helps:readonly Sector[];stages:readonly string[];uses:readonly (Material|null)[];/** Living works keep growing after the last stage. */grows:boolean;why:string};
export const WORKS:readonly Work[]=[
 {id:'rain-tanks',name:'Rain tanks',helps:['water'],stages:['Set the stone base','Raise the tanks','Join the gutters'],uses:[null,null,null],grows:false,why:'Storage turns one wet day into many dry ones.'},
 {id:'solar-roof',name:'Solar roof',helps:['energy'],stages:['Set the posts','Frame the roof','Lay the panels'],uses:[null,null,null],grows:false,why:'It makes the most in summer and little on a rainy day.'},
 {id:'battery',name:'Battery shed',helps:['energy'],stages:['Set the base','Raise the shed','Connect the cells'],uses:[null,null,null],grows:false,why:'It carries sunny hours into the evening and through a grey day.'},
 {id:'reed-bed',name:'Reed bed',helps:['water','life'],stages:['Shape the basin','Lay gravel and soil','Plant the reeds'],uses:[null,'compost',null],grows:true,why:'Plants and gravel let the community use its washing water again for the trees.'},
 {id:'food-forest',name:'Food forest',helps:['food','soil','life'],stages:['Sheet-mulch the ground','Plant the canopy trees','Plant the layers below'],uses:['mulch','compost','compost'],grows:true,why:'Trees, shrubs and ground cover feed people and soil together, slowly at first.'},
 {id:'hedgerow',name:'Pollinator hedgerow',helps:['life','soil'],stages:['Mark the line','Plant native shrubs','Mulch the roots'],uses:[null,'compost','mulch'],grows:true,why:'A strip of native shrubs gives insects and birds food and cover through the year.'},
 {id:'creek',name:'Planted water line',helps:['water','soil','life'],stages:['Lay brush across the flow','Plant willow stakes','Seed the banks'],uses:['mulch',null,'compost'],grows:true,why:'Slowing rain where it runs lets more of it soak in.'},
 {id:'earth-home',name:'Earthen homes',helps:['homes'],stages:['Lay the stone footing','Ram the earth walls','Raise the roof'],uses:[null,null,null],grows:false,why:'Thick earth walls take in heat by day and give it back at night. They need a dry footing and a good roof.'},
 {id:'seed-library',name:'Seed library',helps:['learning','food'],stages:['Raise the frame','Build the drawers','Share the first seeds'],uses:[null,null,'basket'],grows:false,why:'Saved and shared seed keeps knowledge and variety alive.'},
 {id:'open-kitchen',name:'Open kitchen',helps:['together','food'],stages:['Lay the floor','Build the earth oven','Cook the first meal'],uses:[null,null,'basket'],grows:false,why:'People who cook together waste less and talk more.'},
 {id:'makers',name:'Makers’ shelter',helps:['making','learning'],stages:['Set the posts','Raise the roof','Set out the benches'],uses:[null,null,null],grows:false,why:'Shared tools let everyone make and mend.'},
];
export const workOf=(id:WorkId)=>WORKS.find(w=>w.id===id)!;
export const isWork=(v:unknown):v is WorkId=>WORKS.some(w=>w.id===v);

export const CHOICES={
 water:{ask:'How does the community use water?',options:[{id:'easy',label:'Freely',effect:'More comfort, more water used'},{id:'careful',label:'With care',effect:'A quarter less water used'}]},
 light:{ask:'How bright are the nights?',options:[{id:'bright',label:'Bright paths',effect:'More making at night, more energy, less wildlife'},{id:'soft',label:'Dark skies',effect:'Less energy, calmer wildlife'}]},
 land:{ask:'What is the open ground for?',options:[{id:'fields',label:'More fields',effect:'More food, less room for wildlife'},{id:'wild',label:'Left wild',effect:'More wildlife and soil life, less food'}]},
} as const;
export type ChoiceId=keyof typeof CHOICES;
export type Choices={water:'easy'|'careful';light:'bright'|'soft';land:'fields'|'wild'};
export type Built={stage:0|1|2|3;/** Garden day of the last stage worked. */day:number};
/** One simulated day: stores, how well needs were met (0–1), and how the land and people are doing (0–100). */
export type Day={day:number;water:number;energy:number;food:number;life:number;people:number;met:number};
export type Civic={day:number;people:number;stores:{water:number;energy:number;food:number};met:{water:number;energy:number;food:number};soil:number;life:number;learning:number;making:number;together:number;steady:number;baskets:number;works:Partial<Record<WorkId,Built>>;choices:Choices;history:Day[]};
export const HISTORY=40,START_PEOPLE=4,BASE_HOMES=6,MORE_HOMES=8;
export const freshCivic=():Civic=>({day:1,people:START_PEOPLE,stores:{water:14,energy:4,food:14},met:{water:1,energy:1,food:1},soil:35,life:22,learning:10,making:10,together:20,steady:0,baskets:0,works:{},choices:{water:'easy',light:'bright',land:'fields'},history:[]});

const clamp=(v:number,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v)),r1=(v:number)=>Math.round(v*10)/10;
export const stageOf=(c:Civic,id:WorkId)=>c.works[id]?.stage??0;
export const built=(c:Civic,id:WorkId)=>stageOf(c,id)>=3;
export const builtCount=(c:Civic)=>WORKS.filter(w=>built(c,w.id)).length;
/** Days a planted work takes to reach its full effect. */
export const GROW_DAYS=8;
export function strength(c:Civic,id:WorkId){const b=c.works[id];if(!b||b.stage<3)return 0;return workOf(id).grows?Math.max(.2,Math.min(1,.2+.8*(c.day-b.day)/GROW_DAYS)):1}
export const homes=(c:Civic)=>BASE_HOMES+(built(c,'earth-home')?MORE_HOMES:0);
export const room=(c:Civic)=>({water:20+(built(c,'rain-tanks')?40:0),energy:6+(built(c,'battery')?24:0),food:20+(built(c,'seed-library')?20:0)});
const SUN:Record<Season,number>={spring:12,summer:15,autumn:11,winter:8};

export type Flow={label:string;amount:number};
/** Everything that adds to or takes from a store on one day, in words, so the dashboard can show why. */
export function flows(c:Civic,g:Garden,day=c.day):Record<'water'|'energy'|'food',Flow[]>{
 const wet=rains(day),season=seasonOf(day),careful=c.choices.water==='careful'?.75:1,beds=g.beds.filter(b=>b.crop).length;
 const only=(l:Flow[])=>l.map(f=>({...f,amount:r1(f.amount)})).filter(f=>f.amount!==0);
 return{
  water:only([{label:'Well',amount:5},{label:'Rain into the tanks',amount:wet&&built(c,'rain-tanks')?26:0},{label:'Rain held by the water line',amount:wet?8*strength(c,'creek'):0},{label:'Reused through the reed bed',amount:.25*c.people*careful*strength(c,'reed-bed')},
   {label:'People',amount:-c.people*careful},{label:'Garden beds',amount:-.15*beds*careful},{label:'Young trees',amount:built(c,'food-forest')&&!wet?-1.5*(1-strength(c,'food-forest')):0}]),
  energy:only([{label:'Starter panel',amount:wet?2:4},{label:'Solar roof',amount:built(c,'solar-roof')?SUN[season]*(wet?.35:1):0},{label:'Homes',amount:-.7*c.people},{label:'Path lights',amount:c.choices.light==='bright'?-2:-.4},{label:'Makers’ tools',amount:built(c,'makers')?-1.5:0},{label:'Open kitchen',amount:built(c,'open-kitchen')?-1:0}]),
  food:only([{label:'Brought in',amount:2.5},{label:'Small fields',amount:c.choices.land==='fields'?3:1},{label:'Food forest',amount:8*strength(c,'food-forest')*(season==='winter'?.6:1)},{label:'Baskets you shared',amount:2*c.baskets},{label:'Less waste in the kitchen',amount:built(c,'open-kitchen')?.12*c.people:0},{label:'People',amount:-c.people}]),
 };
}
const sum=(l:Flow[],sign:1|-1)=>l.reduce((a,f)=>a+(f.amount*sign>0?Math.abs(f.amount):0),0);
/** Where each score is heading with things as they are now. */
export function aims(c:Civic,g:Garden){
 const beds=g.beds.reduce((a,b)=>a+b.life,0)/g.beds.length,short=Math.min(c.met.water,c.met.energy,c.met.food)<1,wild=c.choices.land==='wild';
 return{
  soil:clamp(22+26*beds+18*strength(c,'food-forest')+12*strength(c,'hedgerow')+16*strength(c,'creek')+(wild?8:0)),
  life:clamp(16+16*strength(c,'food-forest')+18*strength(c,'hedgerow')+18*strength(c,'creek')+10*strength(c,'reed-bed')+.12*c.soil+(wild?10:0)-(c.choices.light==='bright'?8:0)),
  learning:clamp(10+34*Number(built(c,'seed-library'))+22*Number(built(c,'makers'))+3*builtCount(c)),
  making:clamp(10+44*Number(built(c,'makers'))+12*Number(built(c,'earth-home'))+(c.choices.light==='bright'?8:0)+2*builtCount(c)),
  together:clamp(20+30*Number(built(c,'open-kitchen'))+2*c.people+2*builtCount(c)+(c.choices.water==='easy'?4:0)-(short?22:0)),
 };
}
/** One day passes. Shortages make life harder and slow newcomers; nobody is ever sent away. */
export function nextCivicDay(c:Civic,g:Garden):Civic{
 const day=c.day+1,f=flows(c,g,day),cap=room(c),stores={...c.stores},met={...c.met};
 for(const k of['water','energy','food'] as const){const have=stores[k]+sum(f[k],1),need=sum(f[k],-1);met[k]=need>0?Math.round(Math.min(1,have/need)*100)/100:1;stores[k]=r1(clamp(have-need,0,cap[k]))}
 const now={...c,day,stores,met},aim=aims(now,g),ease=(v:number,to:number)=>r1(v+(to-v)*.18),enough=met.water>=1&&met.energy>=1&&met.food>=1;
 const people=enough&&c.together>=24&&c.people<homes(c)&&day%2===0?c.people+1:c.people;
 const next:Civic={...now,people,soil:ease(c.soil,aim.soil),life:ease(c.life,aim.life),learning:ease(c.learning,aim.learning),making:ease(c.making,aim.making),together:ease(c.together,aim.together),steady:enough?Math.min(999,c.steady+1):0,baskets:0};
 next.history=[...c.history,{day,water:stores.water,energy:stores.energy,food:stores.food,life:next.life,people,met:Math.min(met.water,met.energy,met.food)}].slice(-HISTORY);
 return next;
}
/** Brings the community to the garden's day. A long gap is not simulated: time away costs nothing. */
export function catchUp(c:Civic,g:Garden):Civic{
 let n=c;for(let i=0;i<4&&n.day<g.day;i++)n=nextCivicDay(n,g);
 return n.day===g.day?n:{...n,day:g.day};
}
const HAVE:Record<Material,string>={basket:'a harvest basket',compost:'compost',mulch:'mulch'};
export const cost=(id:WorkId,stage:number)=>stage<3?workOf(id).uses[stage]:null;
export type Worked={civic:Civic;garden:Garden;ok:boolean;text:string;stage:number};
/** This place was worked on today and rests until tomorrow. */
export const settling=(c:Civic,g:Pick<Garden,'day'>,id:WorkId)=>{const b=c.works[id];return Boolean(b&&b.day>=g.day)};
/** One stage of work. Each stage needs a day to settle before the next, so work is shared between sites. */
export function workOn(c:Civic,g:Garden,id:WorkId):Worked{
 const w=workOf(id),b=c.works[id],stage=b?.stage??0,no=(text:string):Worked=>({civic:c,garden:g,ok:false,text,stage});
 if(stage>=3)return no(w.name+(w.grows&&strength(c,id)<1?' are planted and still growing.':' is finished. ')+w.why);
 if(settling(c,g,id))return no('That needs until tomorrow to settle. Work elsewhere, or rest at the garden bench.');
 const m=w.uses[stage],key=m==='basket'?'harvest':m;
 if(key&&g.stores[key]<1)return no('This step needs '+HAVE[m!]+(m==='basket'?' from the garden.':' from the heap.'));
 const garden=key?{...g,stores:{...g.stores,[key]:g.stores[key]-1}}:g,to=(stage+1) as 1|2|3;
 return{civic:{...c,works:{...c.works,[id]:{stage:to,day:g.day}}},garden,ok:true,stage:to,text:to===3?w.name+' complete. '+w.why:w.stages[stage]+': done. Next: '+w.stages[to].toLowerCase()+', tomorrow.'};
}
export const shareIn=(c:Civic):Civic=>({...c,baskets:Math.min(9,c.baskets+1)});
export const choose=<K extends ChoiceId>(c:Civic,k:K,v:Choices[K]):Civic=>({...c,choices:{...c.choices,[k]:v}});
/** "In balance": every need met for five days running with at least eight people. */
export const STEADY_DAYS=5,STEADY_PEOPLE=8;
export const balanced=(c:Civic)=>c.steady>=STEADY_DAYS&&c.people>=STEADY_PEOPLE;
/** The most useful next thing, in one sentence. */
export function advice(c:Civic,g:Garden):string{
 const f=flows(c,g),worst=(['water','energy','food'] as const).map(k=>({k,net:sum(f[k],1)-sum(f[k],-1),days:c.stores[k]})).sort((a,b)=>(a.net<0?a.days/-a.net:999+a.net)-(b.net<0?b.days/-b.net:999+b.net))[0];
 const fix:Record<typeof worst.k,WorkId[]>={water:['rain-tanks','reed-bed','creek'],energy:['solar-roof','battery'],food:['food-forest','open-kitchen','seed-library']};
 if(worst.net<0&&worst.days/-worst.net<6){const w=fix[worst.k].find(id=>!built(c,id));return(worst.k==='water'?'Water':worst.k==='energy'?'Energy':'Food')+' is running down. '+(w?workOf(w).name+' would help.':worst.k==='water'&&c.choices.water==='easy'?'Using water with care would help.':worst.k==='food'?'Share a harvest basket at the garden table.':'Darker nights would help.')}
 if(c.people>=homes(c)&&!built(c,'earth-home'))return'Every home is full. Earthen homes would make room for more people.';
 const w=WORKS.find(q=>!built(c,q.id));return w?'Needs are met. '+w.name+' could come next.':balanced(c)?'The community is in balance. See what changes when you choose differently.':'Everything is built. Keep needs met and let people arrive.';
}

type Obj=Record<string,unknown>;const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{};
const num=(v:unknown,lo:number,hi:number,or:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):or;
/** Checks every field of a saved community; anything the rules could not produce is pulled back into range. */
export function readCivic(v:unknown,day:number):Civic{
 const c=obj(v),f=freshCivic(),s=obj(c.stores),m=obj(c.met),w=obj(c.works),ch=obj(c.choices),works:Civic['works']={};
 for(const k of WORKS){const b=obj(Object.prototype.hasOwnProperty.call(w,k.id)?w[k.id]:null);if(b.stage===1||b.stage===2||b.stage===3)works[k.id]={stage:b.stage,day:Math.floor(num(b.day,1,day,1))}}
 const pick=<K extends ChoiceId>(k:K)=>(CHOICES[k].options.some(o=>o.id===ch[k])?ch[k]:f.choices[k]) as Choices[K];
 const base:Civic={...f,day:Math.floor(num(c.day,1,day,day)),works,choices:{water:pick('water'),light:pick('light'),land:pick('land')}},cap=room(base);
 return{...base,people:Math.floor(num(c.people,START_PEOPLE,homes(base),START_PEOPLE)),stores:{water:num(s.water,0,cap.water,f.stores.water),energy:num(s.energy,0,cap.energy,f.stores.energy),food:num(s.food,0,cap.food,f.stores.food)},met:{water:num(m.water,0,1,1),energy:num(m.energy,0,1,1),food:num(m.food,0,1,1)},
  soil:num(c.soil,0,100,f.soil),life:num(c.life,0,100,f.life),learning:num(c.learning,0,100,f.learning),making:num(c.making,0,100,f.making),together:num(c.together,0,100,f.together),steady:Math.floor(num(c.steady,0,999,0)),baskets:Math.floor(num(c.baskets,0,9,0)),
  history:(Array.isArray(c.history)?c.history:[]).slice(-HISTORY).map(obj).map(h=>({day:Math.floor(num(h.day,1,day,1)),water:num(h.water,0,60,0),energy:num(h.energy,0,30,0),food:num(h.food,0,40,0),life:num(h.life,0,100,0),people:Math.floor(num(h.people,0,40,0)),met:num(h.met,0,1,1)}))};
}
