// The plan of the city in the menu: drawn from the same numbers the city is built from, so it is never out of date. A tap on a place
// names it, a second button walks you there.
import {useMemo,useState} from 'react';
import {Button} from '../../shared/ui/button';
import {worldOf} from '../../menu/worlds.mjs';
import type {Life} from './life';
import {CREEK,creek,cypress,doors,FIRE,HOME,HOMES,LOOKOUT,MARKET,paths,PLAZA,POOL,spots,TEMPLE,WATER,WISDOM,WORK,beds,ORCHARD,type P2} from './plan';
const line=(l:readonly P2[])=>l.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join('');
type Mark={id:string;name:string;line:string;at:P2;to:P2};
export function CityMap({me,yaw,life,lead}:{me:P2;yaw:number;life:Life|null;lead:(to:P2,name:string)=>void}){
 const marks=useMemo<Mark[]>(()=>[...spots.map(s=>({id:s.id,name:s.name,line:s.line,at:{x:s.x,z:s.z},to:s.at})),...doors.map(d=>({id:'door-'+d.id,name:'Door to '+worldOf(d.id)!.name,line:worldOf(d.id)!.line,at:{x:d.x,z:d.z},to:{x:d.x+Math.sin(d.yaw)*3.9,z:d.z+Math.cos(d.yaw)*3.9}}))],[]),[now,setNow]=useState<string|null>(null),pick=marks.find(m=>m.id===now),open=new Set(life?.opened??[]),target=life?.target;
 return <div data-testid="city-map" className="grid gap-3">
  <div className="relative"><span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1 text-center text-sm" style={{color:'#ecd08f'}}>N</span><svg viewBox="-92 -92 184 184" role="group" aria-label="Plan of the city, north is up" className="block max-h-[62vh] w-full rounded-2xl lg:max-h-[42vh]" style={{background:'#1c3f33'}}>
   <circle r="90" fill="#2c5a43"/>{cypress.map((c,i)=><circle key={i} cx={c.x} cy={c.z} r="1.1" fill="#1f4634"/>)}
   <path d={line(creek)} fill="none" stroke="#5fb3cf" strokeWidth={CREEK.half*2.2} strokeLinecap="round"/><rect x={POOL.x0} y={POOL.z0} width={POOL.x1-POOL.x0} height={POOL.z1-POOL.z0} rx={POOL.round} fill="#5fb3cf"/>
   {paths.map(p=><path key={p.id} d={line(p.line)+(p.id==='ring'?'Z':'')} fill="none" stroke="#dcccA4" strokeOpacity=".9" strokeWidth={p.half*1.7} strokeLinecap="round" strokeLinejoin="round"/>)}
   <circle r={PLAZA.r} fill="#dcccA4"/><circle r={TEMPLE.r+1.6} fill="#f3ead2"/><circle r="3.1" fill="#7ac8ea" stroke="#ecd08f" strokeWidth=".9"/>
   <circle cx={MARKET.x} cy={MARKET.z} r={MARKET.r} fill="#f3ead2"/><circle cx={FIRE.x} cy={FIRE.z} r={FIRE.r} fill="#dcccA4"/><circle cx={FIRE.x} cy={FIRE.z} r="1.3" fill="#f08a3c"/>
   {[WISDOM,WATER,WORK].map((w,i)=><circle key={i} cx={w.x} cy={w.z} r={w.r} fill="#f3ead2"/>)}{HOMES.map((h,i)=><circle key={i} cx={h.x} cy={h.z} r={HOME.r} fill="#c86a48"/>)}<circle cx={LOOKOUT.x} cy={LOOKOUT.z} r={LOOKOUT.r} fill="#f3ead2"/>
   {beds.map((b,i)=><rect key={i} x={b.x-b.w/2} y={b.z-b.d/2} width={b.w} height={b.d} fill="#8ab05a"/>)}{[-6,0,6].flatMap(x=>[-6,0,6].map(z=><circle key={x+','+z} cx={ORCHARD.x+x} cy={ORCHARD.z+z} r="1.8" fill="#8ab05a"/>))}
   {marks.map(m=>{const door=m.id.startsWith('door-'),id=m.id.slice(5),w=door?worldOf(id)!:null,on=now===m.id;return<g key={m.id} role="button" tabIndex={0} aria-label={m.name} aria-pressed={on} style={{cursor:'pointer',outline:'none'}} onClick={()=>setNow(m.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();setNow(m.id)}}}>
    <circle cx={m.at.x} cy={m.at.z} r="7.5" fill="transparent"/>{door?<><circle cx={m.at.x} cy={m.at.z} r="4.4" fill={open.has(id)?w!.colour:'#24483b'} stroke={on?'#fff':'#ecd08f'} strokeWidth={on?1.4:.9}/>{!open.has(id)&&<path d={`M${m.at.x-1.4} ${m.at.z+1.6}v-2a1.4 1.4 0 0 1 2.8 0v2z`} fill="#ecd08f"/>}</>:<circle cx={m.at.x} cy={m.at.z} r={on?2.6:1.7} fill="#ecd08f" stroke={on?'#fff':'#1c3f33'} strokeWidth=".7"/>}</g>})}
   {life?.folk.all.map(o=><circle key={o.r.id} cx={o.s.at.x} cy={o.s.at.z} r="1" fill="#fff" opacity=".85"/>)}
   {target&&<circle cx={target.x} cy={target.z} r="3.4" fill="none" stroke="#fff" strokeWidth=".9" strokeDasharray="1.6 1.2"/>}
   <g transform={`translate(${me.x} ${me.z}) rotate(${180-yaw*180/Math.PI})`}><path d="M0-4.6 3 3.4 0 1.7-3 3.4Z" fill="#fff" stroke="#1c3f33" strokeWidth=".8"/></g>
  </svg></div>
  <div className="flex min-h-12 flex-wrap items-center justify-between gap-3" aria-live="polite">{pick?<><p><b>{pick.name}</b><br/><span className="text-sm">{pick.line}, {Math.round(Math.hypot(pick.at.x-me.x,pick.at.z-me.z))} m from you</span></p><Button onClick={()=>lead(pick.to,pick.name)}>Walk me there</Button></>:<p className="text-sm">Tap a place. The white arrow is you, the white dots are the people of the city.</p>}</div>
 </div>;
}
