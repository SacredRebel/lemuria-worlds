// Original closed, outward-wound geometry. Metres, centered Y up. No dependencies.
export function detailedBox(w,h,d,r,soft=false){
 if(![w,h,d,r].every(Number.isFinite)||Math.min(w,h,d,r)<=0||r>=Math.min(w,h,d)/2)throw Error("invalid detail");
 const x=w/2,z=d/2,lo=-h/2,hi=h/2,ring=(sx,sz,y)=>[[-sx+r,y,-sz],[sx-r,y,-sz],[sx,y,-sz+r],[sx,y,sz-r],[sx-r,y,sz],[-sx+r,y,sz],[-sx,y,sz-r],[-sx,y,-sz+r]];
 const rings=soft?[ring(x-r*.5,z-r*.5,lo),ring(x,z,lo+r),ring(x,z,hi-r),ring(x-r*.5,z-r*.5,hi)]:[ring(x,z,lo),ring(x,z,hi)],tris=[];
 function face(a,b,c){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const mid=a.map((v,i)=>(v+b[i]+c[i])/3);tris.push(n.reduce((s,v,i)=>s+v*mid[i],0)>0?[a,b,c]:[a,c,b]);}
 for(let k=0;k<rings.length-1;k++){let a=rings[k],b=rings[k+1];for(let i=0;i<8;i++){let j=(i+1)%8;face(a[i],a[j],b[j]);face(a[i],b[j],b[i]);}}
 const a=rings[0],b=rings.at(-1);for(let i=1;i<7;i++){face(a[0],a[i],a[i+1]);face(b[0],b[i],b[i+1]);}return tris;
}
