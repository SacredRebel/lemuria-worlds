// L81-01, derived from the L79-01 original cushion profile; local metres, Y up.
// All runtime anchors stay at the original 0.20 m top, 0.98 m maximum diameter.
export const PROFILE=Object.freeze([[0,-.1],[.32,-.1],[.43,-.1],[.47,-.085],[.49,-.052],[.482,-.014],[.478,-.004],[.486,.006],[.47,.044],[.43,.077],[.34,.094],[.2,.1],[0,.1]].map(Object.freeze));
export function isMeditationCushion(s){return s?.kind==='cyl'&&s.mat==='cloth'&&Array.isArray(s.size)&&s.size.length===4&&s.size.every((v,i)=>v===[.46,.49,.2,16][i]);}
export function cushionSurface(segments=32){
 if(![16,32,48,192].includes(segments))throw Error('unsupported cushion detail');
 const p=[],n=[],rings=PROFILE.length,pleat=segments===16?.003:.007;
 const V=(i,j)=>{const [r,y]=PROFILE[i],a=j*2*Math.PI/segments,weight=i>0&&i<rings-1?Math.sin(Math.PI*(i-1)/11)**2:0,rr=r-pleat*weight*(.5+.5*Math.cos(12*a));return [rr*Math.sin(a),y,rr*Math.cos(a)]};
 const N=(i,j)=>{if(PROFILE[i][0]===0)return [0,i===0?-1:1,0];const a=V(Math.max(0,i-1),j),b=V(Math.min(rings-1,i+1),j),c=V(i,j-1),d=V(i,j+1),u=b.map((v,k)=>v-a[k]),v=d.map((v,k)=>v-c[k]),q=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]],l=Math.hypot(...q);return q.map(x=>x/l)};
 const tri=(a,b,c)=>{for(const [i,j] of [a,b,c]){p.push(...V(i,j));n.push(...N(i,j));}};
 for(let i=0;i<rings-1;i++)for(let j=0;j<segments;j++){const k=(j+1)%segments;if(PROFILE[i][0]!==0)tri([i,j],[i,k],[i+1,k]);if(PROFILE[i+1][0]!==0)tri([i,j],[i+1,k],[i+1,j]);}
 return {position:new Float32Array(p),normal:new Float32Array(n)};
}
// Recessed mortar courses remain entirely within the original backing wall envelope.
export function stoneCourses(width,height,depth){
 if(![width,height,depth].every(Number.isFinite)||width<=.1||height<=.1||depth!==.12)return [];
 const rows=Math.max(1,Math.ceil(height/.85)),cols=Math.max(1,Math.ceil(width/1.15)),gap=.012,out=[];
 for(let i=0;i<rows;i++){
  const cuts=[0,...Array.from({length:cols-1},(_,j)=>(j+1+(i%2?.3:0))*width/cols),width].filter(x=>x>=0&&x<=width);
  for(let j=0;j<cuts.length-1;j++){const w=cuts[j+1]-cuts[j],h=height/rows;for(const side of [-1,1])out.push({p:[(cuts[j]+cuts[j+1])/2-width/2,(i+.5)*h-height/2,side*.05],size:[w-gap,h-gap,.02]});}
 }
 return out;
}
