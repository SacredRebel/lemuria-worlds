// How the crops of the regenerative plots look and where each stands in its patch. Data and pure placement; Farm.tsx draws it.
import {hash} from '../scatter';
import {crop,type Patch,type PlotId} from './plots';
import {SPECIES_OF,type Form} from './species';
/** `shape`: a tree on a trunk, or a form from species.ts. `n`: plants in a patch. `dots`: fruit or flowers. */
export type CropLook={shape:'tree'|Form;tall:number;wide:number;leaf:readonly[string,string];n:number;dots?:{colour:string;r:number;n:number}};
export const CROP_LOOK:Record<string,CropLook>={
 tangerine:{shape:'tree',tall:3.1,wide:.95,leaf:['#28481a','#6f9a38'],n:1,dots:{colour:'#f08a1f',r:.055,n:46}},
 olive:{shape:'tree',tall:3.6,wide:.85,leaf:['#4a5840','#a3af90'],n:1,dots:{colour:'#4b3c52',r:.026,n:40}},
 fig:{shape:'tree',tall:3.2,wide:1.05,leaf:['#36501f','#82a546'],n:1,dots:{colour:'#6b4a72',r:.045,n:24}},
 apricot:{shape:'tree',tall:3.4,wide:.95,leaf:['#3f5a22','#93b04e'],n:1,dots:{colour:'#f2a34c',r:.045,n:44}},
 avocado:{shape:'tree',tall:4.8,wide:.9,leaf:['#22391a','#62853a'],n:1,dots:{colour:'#33482a',r:.06,n:20}},
 elder:{shape:'tree',tall:3.4,wide:1,leaf:['#38511f','#8aa84c'],n:1,dots:{colour:'#4a3f73',r:.06,n:30}},
 guava:{shape:'tree',tall:2.3,wide:1.05,leaf:['#40573c','#98ab8a'],n:1,dots:{colour:'#8aa06a',r:.045,n:18}},
 barley:{shape:'tuft',tall:.85,wide:.8,leaf:['#6b7a34','#cdbb62'],n:84},
 fava:{shape:'mound',tall:.9,wide:.62,leaf:['#3a5a2c','#86a957'],n:36,dots:{colour:'#f1ecdf',r:.022,n:5}},
 kale:{shape:'mound',tall:.5,wide:1.15,leaf:['#2f5145','#7ba287'],n:32},
 'squash-row':{shape:'mound',tall:.45,wide:2.2,leaf:['#35561f','#85a544'],n:13,dots:{colour:'#e09a2a',r:.11,n:2}},
 corn:{shape:'tuft',tall:2.1,wide:.42,leaf:['#3e5f22','#96b04a'],n:34,dots:{colour:'#e6cf6a',r:.05,n:2}},
 comfrey:{shape:'mound',tall:.65,wide:1.5,leaf:['#335325','#7fa050'],n:4,dots:{colour:'#9a86cf',r:.025,n:12}},
 strawberry:{shape:'mound',tall:.22,wide:2,leaf:['#2f5420','#75a045'],n:9,dots:{colour:'#d43c34',r:.028,n:5}},
 rosemary:{shape:'airy',tall:.85,wide:1.1,leaf:['#3f5340','#8ba184'],n:4,dots:{colour:'#8b9ad8',r:.017,n:26}},
 lavender:{shape:'airy',tall:.65,wide:1.15,leaf:['#5b6b55','#a3b096'],n:6,dots:{colour:'#8d7cc9',r:.026,n:26}},
 chamomile:{shape:'airy',tall:.4,wide:1.2,leaf:['#4a6b2c','#93b257'],n:8,dots:{colour:'#f7f1da',r:.024,n:16}},
 calendula:{shape:'mound',tall:.42,wide:1.05,leaf:['#3f6426','#8bab4c'],n:8,dots:{colour:'#f0932b',r:.042,n:8}},
 'lemon-balm':{shape:'mound',tall:.5,wide:1.1,leaf:['#4a7028','#a5c45c'],n:7},
};
export const lookOf=(id:string):CropLook=>{const w=crop(id).wild;if(!w)return CROP_LOOK[id];const s=SPECIES_OF[w],[lo,hi]=s.tall;return{shape:w==='oak'?'tree':s.form,tall:w==='oak'?3.4:(lo+hi)/2,wide:w==='oak'?1.05:s.wide,leaf:s.leaf,n:w==='oak'?1:w==='needlegrass'?9:4,...(s.show&&w==='toyon'?{dots:{colour:'#c22a1c',r:.03,n:30}}:s.show&&w!=='needlegrass'?{dots:{colour:s.show.colour[0],r:.022,n:14}}:{})}};
export type Stand={x:number;z:number;yaw:number;size:number;tone:number};
/** Where the plants of patch `k` stand, from the middle of the patch. */
export function stands(plot:PlotId,k:number,n:number):Stand[]{
 return Array.from({length:n},(_,i)=>{const h=(s:number)=>hash(k*31+i,s,1200),at=plot==='field'?{x:-9+18*(Math.floor(i/2)+.5)/Math.ceil(n/2)+(h(1)-.5)*.3,z:(i%2?.32:-.32)+(h(2)-.5)*.12}:n===1?{x:0,z:0}:{x:Math.cos(i*2.4+k)*(plot==='restore'?2.1:1.35)*Math.sqrt((i+.35)/n),z:Math.sin(i*2.4+k)*(plot==='restore'?2.1:1.35)*Math.sqrt((i+.35)/n)};
  return{...at,yaw:h(3)*6.283,size:.86+.28*h(4),tone:h(5)}});
}
/** How large a crop stands at this growth. Seedlings can be seen, and full size comes with ripeness. */
export const sizeAt=(p:Pick<Patch,'growth'>)=>.16+.84*Math.pow(Math.max(0,Math.min(1,p.growth)),.8);
/** Weeds of a patch, up to eight, in an area as large as its bed. */
export const weedsOf=(plot:PlotId,k:number,weeds:number):Stand[]=>{const n=Math.round(weeds*(plot==='restore'?11:7));return Array.from({length:n},(_,i)=>{const h=(s:number)=>hash(k*17+i,s,1300),r=Math.sqrt(h(1))*(plot==='restore'?2.6:1.8),a=h(2)*6.283;return{x:plot==='field'?(h(1)-.5)*18:Math.cos(a)*r,z:plot==='field'?(h(2)-.5)*1.3:Math.sin(a)*r,yaw:h(3)*6.283,size:.55+.6*h(4),tone:h(5)}})};
