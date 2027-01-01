// Living Earth path-network population. Fictional inhabitants; no real-world occupancy or impact.
// Coordinates are taken exclusively from the generated game footpaths, not new siting.
const finite=(...v)=>v.every(Number.isFinite);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const WALK_SPEED=1.15, HOURS_TO_SECONDS=40; // existing 960-second solar day
export const LIMITS={low:3,high:6};
const EXCLUDED=new Set(['village','hidden','conservation']);
const roleOf={arrival:'welcomer',plaza:'host',artisans:'maker',homes:'resident',estates:'resident',lake:'water learner',botanical:'gardener',wellness:'host',healing:'teacher',studios:'musician',farms:'grower',orchards:'orchard keeper',ranch:'caretaker',temples:'visitor',meditation:'visitor',ecology:'steward',portal:'visitor'};
const identities={arrival:['Eli','I greet new travelers at the arrival paths.'],plaza:['Nia','I help organize community gatherings.'],artisans:['Taro','I care for the shared craft spaces.'],homes:['Liora','I help maintain our neighborhood paths.'],estates:['Soren','I welcome visitors to the concept residences.'],lake:['Ayla','I observe the modeled shoreline and wildlife.'],botanical:['Iris','I help visitors learn about the garden plants.'],wellness:['Milo','I help keep the quiet outdoor spaces welcoming.'],healing:['Rhea','I share learning activities, not medical advice.'],studios:['Koa','I help organize creative practice.'],farms:['Amara','I look after the modeled farm community.'],orchards:['Noa','I help visitors understand orchard care and harvest.'],ranch:['Leif','I observe the game animals and their habitat.'],temples:['Aven','I welcome visitors to the fictional sacred architecture.'],meditation:['Uma','I keep the garden paths quiet and welcoming.'],ecology:['Sage','I share lessons about modeled water and soil systems.'],portal:['Zia','I help travelers find their way to the portal grounds.']};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export function pathNetwork(ways){
 const nodes=[], links=[], columns=new Map(), byPath=new Map();
 const link=(a,b,d)=>{if(a===b||d<=0)return;links[a].push({to:b,d});links[b].push({to:a,d})};
 for(const p of ways?.paths??[]){
  if(!Number.isFinite(p.half)||p.half<1.05||p.points.length%4!==0)continue;
  let prev=null;const ids=[];
  for(let i=0;i<p.points.length;i+=4){
   const [x,z,y,flags]=p.points.slice(i,i+4);
   if(!finite(x,z,y,flags)){prev=null;continue}
   const deck=Boolean(flags&4),id=nodes.length,n={x,z,y,deck,path:p.id};nodes.push(n);links.push([]);ids.push(id);
   // Shared, exactly matching rounded generator vertices only; never shortcut between parallel paths or across a bridge.
   if(!deck){const key=x+','+z,old=columns.get(key)??[];for(const q of old)if(Math.abs(nodes[q].y-y)<=.15){links[id].push({to:q,d:0});links[q].push({to:id,d:0})}old.push(id);columns.set(key,old)}
   if(prev!==null){const a=nodes[prev],d=gap(a,n);if(d>.001&&d<=30&&Math.abs(a.y-y)/d<=.25)link(prev,id,d)}
   prev=id;
  }
  byPath.set(p.id,ids);
 }
 return {nodes,links,byPath};
}
export function nearestNode(g,p,max=55,ids=null){
 if(!p||!finite(p.x,p.z))return -1;let best=-1,d=max;
 for(const i of ids??g.nodes.keys()){const n=g.nodes[i];if(!n||n.deck||!g.links[i].length)continue;const q=gap(n,p);if(q<=d){d=q;best=i}}
 return best;
}
// Bounded Dijkstra; heap entries can be stale, with no arbitrary jump or disconnected fallback.
function search(g,start,limit=Infinity,end=-1){
 const dist=new Map(),prev=new Map(),heap=[];
 if(!g.nodes[start])return {dist,prev};
 const push=e=>{let i=heap.length;heap.push(e);while(i){const p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}heap[i]=e};
 const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return first};
 dist.set(start,0);push([0,start]);
 while(heap.length){const [d,i]=pop();if(d!==dist.get(i))continue;if(i===end)break;for(const e of g.links[i]){const v=d+e.d;if(v>limit||v>=(dist.get(e.to)??Infinity))continue;dist.set(e.to,v);prev.set(e.to,i);push([v,e.to])}}
 return {dist,prev};
}
function trace(g,start,end,found){
 if(!found.dist.has(end))return null;const ids=[end];while(ids[0]!==start){const i=found.prev.get(ids[0]);if(i===undefined)return null;ids.unshift(i)}
 const points=[],metres=[];let d=0;
 for(const i of ids){const p=g.nodes[i],last=points.at(-1);if(last&&gap(last,p)<.001)continue;if(last)d+=gap(last,p);points.push(p);metres.push(d)}
 return {points,metres,length:d};
}
export function routeBetween(g,a,b){if(a<0||b<0)return null;return trace(g,a,b,search(g,a,Infinity,b))}
export function createPopulation(world){
 const g=pathNetwork(world.ways),residents=[],skipped=[];
 const districts=world.masterplan?.districts??[];
 for(const d of districts){
  if(EXCLUDED.has(d.id)){skipped.push({id:d.id,reason:'existing village or protected/virtual district'});continue}
  const centre=d.at?.to??d.at,radius=Math.min(85,Math.max(15,d.r??55));
  if(!centre||!finite(centre.x,centre.z)){skipped.push({id:d.id,reason:'district anchor absent'});continue}
  const choices=g.nodes.map((p,i)=>({p,i,d:gap(p,centre)})).filter(q=>q.d<=radius&&!q.p.deck&&g.links[q.i].length&&Math.hypot(q.p.x-10,q.p.z+15)>=125).sort((a,b)=>a.d-b.d||a.i-b.i);
  let route=null,attempted=0;
  for(const {p:a,i:anchor} of choices){if(residents.some(r=>gap(r.route.points[0],a)<18))continue;if(++attempted>16)break;
   const found=search(g,anchor,38);let end=-1,best=0;
   for(const [i,m] of found.dist){const p=g.nodes[i];if(!p.deck&&m>=12&&m>best&&Math.hypot(p.x-10,p.z+15)>=125&&gap(p,centre)<=radius+15){best=m;end=i}}
   const candidate=end>=0?trace(g,anchor,end,found):null;if(candidate&&candidate.length>=12){route=candidate;break}
  }
  if(!route){skipped.push({id:d.id,reason:choices.length?'no separated safe walking circuit':'no eligible footpath outside original village'});continue}
  const seed=hash(d.id),[name,responsibility]=identities[d.id]??['Neighbor','I help visitors learn about this proposed place.'];residents.push({id:'district-'+d.id,district:d.id,districtName:d.name,name,responsibility,activity:'at the district',role:roleOf[d.id]??'visitor',seed,route,offset:(seed%81-40)/100});
 }
 // Explicit educational supply route: only use the actual named orchard and actual Food Hall's path ID.
 const orchard=world.farm?.find(p=>p.id==='orchard'); // only the actual harvestable farm, never the scenic orchard
 const hall=world.buildings?.find(p=>/food hall/i.test(p.name));
 const orchardIds=g.byPath.get('orchard-supply');
 const a=nearestNode(g,orchard,Math.min(65,(orchard?.r??30)+12),orchardIds??null),ids=hall?g.byPath.get(hall.id):undefined,b=ids?nearestNode(g,hall,Math.max(hall.w??0,hall.d??0)/2+18,ids):-1;
 const foodRoute=routeBetween(g,a,b);return {residents,skipped,foodRoute:foodRoute&&foodRoute.length>=1?foodRoute:null,nodes:g.nodes.length};
}
export function onRoute(route,distance){
 const d=clamp(distance,0,route.length);if(route.points.length===1)return {...route.points[0],yaw:0};let lo=1,hi=route.metres.length-1;while(lo<hi){const m=(lo+hi)>>1;if(route.metres[m]<d)lo=m+1;else hi=m}const i=lo;
 const a=route.points[i-1],b=route.points[i],t=clamp((d-route.metres[i-1])/(route.metres[i]-route.metres[i-1]||1),0,1);
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function intention(r,hour){
 const h=((hour-r.offset)%24+24)%24,t=r.route.length/(WALK_SPEED*HOURS_TO_SECONDS);
 let distance=0,activity='resting',moving=false;
 if(h>=6.5&&h<6.5+t){distance=(h-6.5)/t*r.route.length;activity='walking';moving=true}
 else if(h>=6.5+t&&h<16.5){distance=r.route.length;activity='at the district'}
 else if(h>=16.5&&h<16.5+t){distance=(1-(h-16.5)/t)*r.route.length;activity='walking';moving=true}
 else if(h>=16.5+t&&h<20)activity='evening walk stop';
 return {...onRoute(r.route,distance),distance,activity,moving,awake:h>=6&&h<20.5};
}
export function nearbyResidents(residents,hour,p,high,held=[]){
 const keep=new Set(held);
 return residents.map(r=>({r,s:intention(r,hour)})).filter(({r,s})=>s.awake&&gap(p,s)<(keep.has(r.id)?76:64))
  .sort((a,b)=>(gap(p,a.s)-(keep.has(a.r.id)?8:0))-(gap(p,b.s)-(keep.has(b.r.id)?8:0))||a.r.id.localeCompare(b.r.id)).slice(0,high?LIMITS.high:LIMITS.low).map(q=>q.r);
}
