// The regenerative garden: eight beds, living soil and simple, visible cause and effect. A simplified teaching model,
// not agronomy advice. Pure and deterministic, so a saved garden always grows the same way.
export type SpeciesId='clover'|'beans'|'squash'|'tomato'|'yarrow'|'sage';
export type Species={id:SpeciesId;name:string;days:number;thirst:number;feeds:number;colour:string;why:string};
/** `thirst`: moisture used a day. `feeds`: soil life gained (+) or used (−) over its whole growth. */
export const SPECIES:readonly Species[]=[
 {id:'clover',name:'Clover',days:3,thirst:.08,feeds:.24,colour:'#d98fb0',why:'A living mulch: it shades the soil and its root partners fix nitrogen.'},
 {id:'beans',name:'Beans',days:4,thirst:.12,feeds:.1,colour:'#7fae52',why:'Beans fix nitrogen, so they give back some of what the last crop took.'},
 {id:'squash',name:'Squash',days:5,thirst:.15,feeds:-.18,colour:'#e0a23a',why:'Broad leaves shade the ground and keep water in it, but it is a hungry crop.'},
 {id:'tomato',name:'Tomato',days:5,thirst:.17,feeds:-.22,colour:'#cf4a35',why:'The hungriest and thirstiest crop here. Give it rich, mulched soil.'},
 {id:'yarrow',name:'Yarrow',days:4,thirst:.05,feeds:.04,colour:'#f0e3a8',why:'Needs little water and feeds pollinators and pest-eating insects.'},
 {id:'sage',name:'Sage',days:5,thirst:.04,feeds:0,colour:'#9a87c9',why:'Suited to dry summers. Too much water harms it more than too little.'},
];
export const species=(id:SpeciesId)=>SPECIES.find(s=>s.id===id)!;
export const isSpecies=(v:unknown):v is SpeciesId=>SPECIES.some(s=>s.id===v);

export const BEDS=8;
export type Bed={crop:SpeciesId|null;growth:number;health:number;water:number;life:number;mulch:number};
export type Stores={water:number;compost:number;mulch:number;harvest:number;seeds:Record<SpeciesId,number>};
export type Garden={day:number;clock:number;beds:Bed[];stores:Stores};
export const LIMIT={water:12,compost:9,mulch:9,seeds:9,harvest:99};
/** One garden day passes in this many seconds of play; the bench skips to the next morning. */
export const DAY_SECONDS=75;
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),r3=(v:number)=>Math.round(v*1000)/1000;

export const freshGarden=():Garden=>({day:1,clock:0,
 beds:Array.from({length:BEDS},(_,i)=>({crop:null,growth:0,health:1,water:[.35,.2,.3,.25,.4,.2,.3,.35][i],life:[.45,.3,.35,.25,.5,.3,.4,.35][i],mulch:0})),
 stores:{water:8,compost:4,mulch:4,harvest:0,seeds:{clover:3,beans:3,squash:2,tomato:2,yarrow:2,sage:2}}});

export type Tool='plant'|'water'|'compost'|'mulch'|'harvest';
export const TOOLS:readonly{id:Tool;label:string}[]=[{id:'plant',label:'Plant'},{id:'water',label:'Water'},{id:'compost',label:'Compost'},{id:'mulch',label:'Mulch'},{id:'harvest',label:'Harvest'}];
export type Outcome={garden:Garden;ok:boolean;text:string};
export const ripe=(b:Bed)=>b.crop!==null&&b.growth>=1;
export const stage=(b:Bed)=>!b.crop?'Empty':ripe(b)?'Ready to harvest':b.growth<.25?'Seedling':b.growth<.6?'Growing':'Flowering';

/** The most useful tool for a bed right now, so one button can do the sensible thing. */
export function suggestTool(g:Garden,i:number):Tool{
 const b=g.beds[i];if(!b||ripe(b))return'harvest';
 if(b.life<.4&&g.stores.compost>0)return'compost';
 if(!b.crop)return'plant';
 return b.water<.45||b.mulch>.5||!g.stores.mulch?'water':'mulch';
}

export function work(g:Garden,i:number,tool:Tool,seed:SpeciesId='clover'):Outcome{
 const b=g.beds[i],no=(text:string):Outcome=>({garden:g,ok:false,text});if(!b)return no('There is no bed here.');
 const yes=(bed:Partial<Bed>,stores:Partial<Stores>,text:string):Outcome=>({garden:{...g,beds:g.beds.map((q,k)=>k===i?{...q,...bed}:q),stores:{...g.stores,...stores}},ok:true,text});
 const s=g.stores;
 if(tool==='plant'){
  if(b.crop)return no(species(b.crop).name+' is already growing here.');
  if(s.seeds[seed]<1)return no('No '+species(seed).name.toLowerCase()+' seed left. Harvesting gives seed back.');
  return yes({crop:seed,growth:0,health:1},{seeds:{...s.seeds,[seed]:s.seeds[seed]-1}},species(seed).name+' planted. '+species(seed).why);
 }
 if(tool==='water'){
  if(s.water<1)return no('The watering can is empty. Refill it at the rain tank.');
  if(b.water>=.95)return no('This soil is already full of water.');
  return yes({water:r3(clamp(b.water+.35))},{water:s.water-1},'Watered. Soil moisture is now '+Math.round(clamp(b.water+.35)*100)+'%.');
 }
 if(tool==='compost'){
  if(s.compost<1)return no('No compost left. Take some from the heap.');
  if(b.life>=.97)return no('This soil is already rich.');
  return yes({life:r3(clamp(b.life+.25))},{compost:s.compost-1},'Compost worked in. Soil life is now '+Math.round(clamp(b.life+.25)*100)+'%.');
 }
 if(tool==='mulch'){
  if(s.mulch<1)return no('No mulch left. Take some from the heap.');
  if(b.mulch>=.95)return no('This bed is already mulched.');
  return yes({mulch:1},{mulch:s.mulch-1},'Mulched. Covered soil loses far less water.');
 }
 if(!b.crop)return no('Nothing is growing here yet.');
 if(!ripe(b))return no(species(b.crop).name+' is not ready: '+Math.round(b.growth*100)+'% grown.');
 const c=species(b.crop),amount=b.health>.75?3:b.health>.45?2:1;
 return yes({crop:null,growth:0,health:1,life:r3(clamp(b.life+c.feeds))},{harvest:Math.min(LIMIT.harvest,s.harvest+amount),compost:Math.min(LIMIT.compost,s.compost+1),
  seeds:{...s.seeds,[c.id]:Math.min(LIMIT.seeds,s.seeds[c.id]+2)}},c.name+' harvested: '+amount+(amount===1?' basket':' baskets')+', 2 seeds saved, trimmings to the compost.');
}
export const refill=(g:Garden):Outcome=>g.stores.water>=LIMIT.water?{garden:g,ok:false,text:'The watering can is full.'}:{garden:{...g,stores:{...g.stores,water:LIMIT.water}},ok:true,text:'Watering can filled from the rain tank.'};
export const gather=(g:Garden):Outcome=>g.stores.compost>=4&&g.stores.mulch>=4?{garden:g,ok:false,text:'You have enough compost and mulch for now.'}:{garden:{...g,stores:{...g.stores,compost:Math.max(4,g.stores.compost),mulch:Math.max(4,g.stores.mulch)}},ok:true,text:'You take compost and mulch from the heap.'};
export const share=(g:Garden,n=1):Outcome=>g.stores.harvest<n?{garden:g,ok:false,text:'Harvest something first, then share it here.'}:{garden:{...g,stores:{...g.stores,harvest:g.stores.harvest-n}},ok:true,text:'You leave a basket on the shared table.'};

/** It rains on about one day in five, the same days for everyone. */
export const rains=(day:number)=>{const v=Math.sin(day*127.1)*43758.5453;return v-Math.floor(v)<.2};
/** How well a crop grows in this soil: 0 to 1. */
export function vigour(b:Bed){
 if(!b.crop)return 0;
 const dry=species(b.crop).thirst<.06,w=dry?(b.water<.08?.3:b.water>.75?.45:1):b.water<.12?.1:b.water<.3?.55:b.water>.97?.8:1;
 return w*(.55+.45*clamp(b.life/.6));
}
export function nextDay(g:Garden):Garden{
 const day=g.day+1,wet=rains(day);
 return{...g,day,clock:0,beds:g.beds.map(b=>{
  const c=b.crop?species(b.crop):null,v=vigour(b);
  const shade=c&&(c.id==='squash'||c.id==='clover')&&b.growth>.4?.5:1,loss=(.14*(1-.65*b.mulch)*shade)+(c?c.thirst*(.4+.6*b.growth):0);
  return{...b,growth:c?r3(clamp(b.growth+v/c.days)):0,health:c?r3(clamp(b.health+(v>.7?.08:v<.35?-.22:-.05))):1,
   water:r3(clamp(b.water-loss+(wet?.4:0))),life:r3(clamp(b.life+(b.mulch>.2?.02:-.01))),mulch:r3(clamp(b.mulch-.12))};
 }),stores:{...g.stores,water:wet?LIMIT.water:g.stores.water}};
}
/** Play time moves the garden on. Time away does not: nothing dies while the player is gone. */
export function tick(g:Garden,seconds:number):Garden{
 let s=Number.isFinite(seconds)&&seconds>0?Math.min(seconds,5):0,n=g;
 while(s>0){const left=DAY_SECONDS-n.clock;if(s<left)return{...n,clock:n.clock+s};s-=left;n=nextDay(n)}
 return n;
}
export const soilLine=(b:Bed)=>`Moisture ${Math.round(b.water*100)}% · soil life ${Math.round(b.life*100)}% · ${b.mulch>.2?'mulched':'no mulch'}`;
/** Bed centres around the practice ground, in metres from its middle: two rows of four. */
export const bedSpots=Array.from({length:BEDS},(_,i)=>({x:-6+4*(i%4),z:i<4?-2.4:2.4}));
export const STATIONS=[{id:'tank',label:'Rain tank',x:-10,z:0},{id:'heap',label:'Compost heap',x:10,z:-3},{id:'bench',label:'Garden bench',x:0,z:8},{id:'table',label:'Shared table',x:10,z:4}] as const;
export type StationId=typeof STATIONS[number]['id'];
