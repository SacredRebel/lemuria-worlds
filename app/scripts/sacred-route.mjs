// Uses the native graph; only the existing collision-screened north lobby is traversed off the graph.
export function sacredRoute(world,net){
 const hall=world.resonance?.find(s=>s.id==='grand-temple');
 if(!hall||!world.masterplan)throw Error('Native sacred district missing');
 const startPath=world.ways?.paths.find(p=>p.id==='arrival-road');
 if(!startPath||startPath.points.length<8)throw Error('Arrival road missing');
 const start={x:startPath.points[0],z:startPath.points[1]},points=[start],marks=[];
 const door={x:hall.x,z:hall.z-25},inside={x:hall.x,z:hall.z};
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const push=p=>{if(!Number.isFinite(p.x)||!Number.isFinite(p.z))throw Error('Nonfinite route point');if(gap(points.at(-1),p)>.05)points.push({x:p.x,z:p.z})};
 const mark=(id,name)=>{if(points.length<2)throw Error('Empty route to '+id);marks.push({id,name,i:points.length-1})};
 const district=id=>{const d=world.masterplan.districts.find(s=>s.id===id);if(!d)throw Error('Missing district '+id);return d};
 const graph=(at,max=5)=>{const from=points.at(-1),leg=net.walk(from,at);if(!leg?.points?.length||gap(leg.points[0],from)>max||gap(leg.points.at(-1),at)>max)throw Error('Disconnected or excessive off-network connector to '+JSON.stringify(at));for(const p of leg.points)push(p);push(at)};
 const walkLine=at=>{const from=points.at(-1),n=Math.ceil(gap(from,at)/2);for(let i=1;i<=n;i++)push({x:from.x+(at.x-from.x)*i/n,z:from.z+(at.z-from.z)*i/n})};
 for(const id of ['arrival','village','botanical','temples']){const d=district(id);graph(d.at);mark(id,d.name)}
 graph(door,3);mark('temple-exterior','Temple of Resonance — north approach');
 walkLine(inside);mark('temple-interior','Temple of Resonance — native hall');
 walkLine(door);mark('temple-exit','Temple of Resonance — exit');
 const portal=district('portal');graph(portal.at);mark('portal',portal.name);
 return {start,points,marks,walk:marks.map(m=>m.id)};
}
