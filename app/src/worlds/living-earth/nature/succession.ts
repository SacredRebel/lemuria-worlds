import {Spacing,habitats} from '../../spacing';
import {hash} from '../hash';
import type {Patch,PlotId} from './plots';

// A visual teaching model. No additional harvest, simulation ticks or persistence.
// Use the same quantisation as Farm's rebuild key so reconnect reproduces the stand.
export function understory(plot:PlotId,key:number,p:Patch,allowed:(x:number,z:number)=>boolean){
 const out:{id:string;x:number;z:number;size:number;yaw:number;tone:number}[]=[];
 if(!p.crop||(plot!=='forest'&&plot!=='restore'))return out;
 const growth=Math.round(p.growth*20)/20,life=Math.round(p.life*4)/4,weeds=Math.round(p.weeds*7)/7;
 const cover=Math.min(1,Math.max(0,(growth-.25)*1.4*life*(1-weeds)));
 if(!cover)return out;
 const {bedRadius,understorySpacing}=habitats.ojai,space=new Spacing(1);
 space.reserve(0,0,.42);
 for(let i=0;i<18;i++){
  const pick=(seed:number)=>hash(key,i,8500+seed);
  const a=pick(1)*2*Math.PI,d=Math.sqrt(1+pick(2)*(bedRadius**2-1));
  const x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(pick(3)>=cover||space.overlaps(x,z,understorySpacing)||!allowed(x,z))continue;
  space.reserve(x,z);
  out.push({id:pick(4)<.75?'n-needlegrass':'n-buckwheat',x,z,size:.14+.19*pick(5),yaw:pick(6)*Math.PI*2,tone:pick(7)});
 }
 return out;
}
