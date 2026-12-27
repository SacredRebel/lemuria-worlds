// Local fictional community practice: existing farm harvests are the only input.
// No XP, currency, physical contribution or cross-account data.
export const CAP=999, COURIER_SPEED=1.1;
const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
const integer=(v,max=CAP)=>finite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const safeId=s=>typeof s==='string'&&/^(district-[a-z-]{1,24}|village-[0-9]{1,2})$/.test(s);
export const freshCommunity=()=>({stock:0,shipment:null,pantry:0,prepared:0,cooked:0,served:0,compost:0,memories:{}});
export function readCommunity(value){
 const v=obj(value),s=obj(v.shipment),memories={};
 for(const [k,m] of Object.entries(obj(v.memories)).filter(([k])=>safeId(k)).slice(0,40)){
  const q=obj(m);memories[k]={visits:integer(q.visits,99),last:integer(q.last,1e9)};
 }
 const shipment=typeof s.route==='string'&&/^[a-f0-9]{8}$/.test(s.route)&&integer(s.amount,4)>0&&finite(s.distance)&&s.distance>=0&&s.distance<=20000?{route:s.route,amount:integer(s.amount,4),distance:s.distance}:null;
 return {stock:integer(v.stock),shipment,pantry:integer(v.pantry),prepared:integer(v.prepared),cooked:integer(v.cooked),served:integer(v.served),compost:integer(v.compost),memories};
}
const routeKeys=new WeakMap();
export function routeKey(route){
 if(!route||typeof route!=='object'||route.length<1||route.length>20000||!Array.isArray(route.points)||route.points.length<2||!finite(route.length))return null;
 if(routeKeys.has(route))return routeKeys.get(route);
 if(route.points.some(p=>!p||![p.x,p.z,p.y].every(finite)||typeof p.path!=='string'))return null;
 let h=2166136261;for(const p of route.points){for(const c of [p.x,p.z,p.y,p.path].join(',')+';')h=Math.imul(h^c.charCodeAt(0),16777619)}
 const key=(h>>>0).toString(16).padStart(8,'0');routeKeys.set(route,key);return key;
}
export const available=(c,baskets)=>Math.min(c.stock,integer(baskets));
export function recordHarvest(c,before,after,plot){
 const n=plot==='orchard'?Math.max(0,integer(after)-integer(before)):0;
 return n?{...c,stock:Math.min(CAP,c.stock+n)}:c;
}
const fail=(c,baskets,text)=>({ok:false,community:c,baskets,text});
const pass=(c,baskets,text)=>({ok:true,community:c,baskets,text});
export function communityAction(c,baskets,action,route){
 if(action==='dispatch'){
  const key=routeKey(route),amount=Math.min(4,available(c,baskets));
  if(!key)return fail(c,baskets,'The orchard route is not connected.');
  if(c.shipment)return fail(c,baskets,'A delivery is already in transit.');
  if(!amount||c.pantry+amount>CAP)return fail(c,baskets,'Harvest orchard produce first, or use pantry stock.');
  return pass({...c,stock:c.stock-amount,shipment:{route:key,amount,distance:0}},baskets-amount,amount+' orchard baskets loaded for the Food Hall.');
 }
 if(action==='recover'){
  if(!c.shipment||routeKey(route)===c.shipment.route||baskets+c.shipment.amount>CAP||c.stock+c.shipment.amount>CAP)return fail(c,baskets,'No changed-route delivery can be recovered here.');
  return pass({...c,stock:c.stock+c.shipment.amount,shipment:null},baskets+c.shipment.amount,'Route changed: baskets returned to orchard stock.');
 }
 const pair=Object.hasOwn({prepare:1,cook:1,serve:1},action)?{prepare:['pantry','prepared'],cook:['prepared','cooked'],serve:['cooked','served']}[action]:null;
 if(!pair||c[pair[0]]<=0||c[pair[1]]>=CAP||action==='serve'&&c.compost>=CAP)return fail(c,baskets,'The previous step is not ready.');
 return pass({...c,[pair[0]]:c[pair[0]]-1,[pair[1]]:c[pair[1]]+1,compost:c.compost+(action==='serve'?1:0)},baskets,{prepare:'One basket prepared at the kitchen.',cook:'One modeled meal cooked.',serve:'One modeled community serving shared.'}[action]);
}
export function advanceDelivery(c,route,dt,canMove=()=>true){
 const s=c.shipment,key=routeKey(route);if(!s||!key||key!==s.route||!finite(dt)||dt<=0||s.distance>route.length+.001)return c;
 const end=Math.min(route.length,s.distance+COURIER_SPEED*Math.min(dt,1));
 if(end<=s.distance&&s.distance<route.length)return c;
 if(!canMove(s.distance,end))return c;
 if(end>=route.length){if(c.pantry+s.amount>CAP)return c;return {...c,shipment:null,pantry:c.pantry+s.amount}}
 return {...c,shipment:{...s,distance:end}};
}
export function meet(c,id,seconds){
 if(!safeId(id))return c;const last=integer(seconds,1e9),old=c.memories[id];
 if(old&&last-old.last<20)return c;
 if(!old&&Object.keys(c.memories).length>=40)return c;
 return {...c,memories:{...c.memories,[id]:{visits:Math.min(99,(old?.visits??0)+1),last}}};
}
export const greeting=(c,id,name,role)=>c.memories[id]?.visits>1?'Welcome back. I remember our earlier conversation. I am '+name+', '+role+'.':'Hello, I am '+name+', '+role+'.';
export const unitTotal=c=>c.stock+(c.shipment?.amount??0)+c.pantry+c.prepared+c.cooked+c.served;
