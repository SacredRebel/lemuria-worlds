// Leaf sprays and grass tufts put together from single scanned leaves (scans.mjs). A picture holds light, veins, wear and
// cut-out; the species' own colour multiplies it, as in the painted sprays it replaces. The scans are of related or
// look-alike plants, not of the Ojai species: size, outline and the way leaves sit on the twig follow the species.
import {pieces} from './scans.mjs';
const mix=(a,b,t)=>a+(b-a)*t,rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/** `leaf` is its length as a share of the card, `thin` its width against the scan's, `cover` how thickly the card is laid. */
export const CARDS={
 oak:{from:'leather',use:[2,3,4,5,6,7,8],leaf:.05,thin:1.15,cover:1.9,shoots:9},
 'valley-oak':{from:'broad',use:[1,2,3],cut:'lobed',leaf:.075,cover:1.8,shoots:9},
 sycamore:{from:'broad',use:[1,2,3],cut:'hand',leaf:.115,cover:1.6,shoots:8},
 cottonwood:{from:'broad',use:[1,2,3],leaf:.07,thin:1.05,cover:1.6,shoots:9},
 willow:{from:'long',use:[0,1,2,4,5,7],leaf:.1,thin:.55,cover:1.7,shoots:9},
 walnut:{from:'long',use:[0,1,2,4,5,7],leaf:.075,thin:.7,cover:1.7,shoots:9},
 leather:{from:'leather',use:[2,3,4,5,6,7,8],leaf:.085,thin:1,cover:1.8,shoots:9},
 fine:{from:'needle',use:[4,6,7,8],leaf:.115,thin:1,cover:3.4,shoots:18},
 grass:{from:'blade',use:[0,1,2,3,7,8,9],tuft:true},
};
const CUT={
 // Rounded lobes, five or so to a side.
 lobed:(u,v)=>{const a=Math.abs(v);return a<.34*Math.sqrt(Math.max(0,1-u*u))*(1.05+.3*u)*(.68+.32*Math.cos((u-a*.7)*13))},
 // Five pointed fingers from the stalk.
 hand:(u,v)=>{const x=u+.55,q=Math.hypot(x,v)/1.5,g=Math.atan2(v,x);let r=.3;for(const[a,l]of[[0,1],[.72,.9],[-.72,.9],[1.5,.62],[-1.5,.62]]){const d=Math.abs(g-a);r=Math.max(r,l*Math.max(0,1-d/.42*.62)*(d<.42?1:0))}return q<r},
};
/** One card at `n` pixels, RGBA; row 0 is the lower edge. */
export async function card(id,n){
 const o=CARDS[id],S=n*2,all=await pieces(o.from,300),set=o.use.map(i=>all[i]).filter(Boolean),R=rng(id.length*977+id.charCodeAt(0)*31+id.charCodeAt(1)),rgb=new Float32Array(S*S*3),al=new Float32Array(S*S);
 const m=[0,1,2].map(k=>set.reduce((s,p)=>s+p.mean[k],0)/set.length),ml=.2126*m[0]+.7152*m[1]+.0722*m[2];
 /** Lays one piece down: middle, turn, half length in pixels, tone; `cut` is an outline of our own over the scanned surface. */
 const lay=(p,x,y,a,half,thin,tone,flip)=>{const cut=o.cut&&CUT[o.cut],C=Math.cos(a),D=Math.sin(a),reach=Math.ceil(half*1.12),pc=Math.cos(p.t),ps=Math.sin(p.t),k=p.long/half,cast=Math.max(1,half*.16);
  const at=(i,j,dim)=>{const u=(i*C+j*D),v=(-i*D+j*C)*flip/thin;let X,Y;if(cut){if(!cut(u/half,v/half))return;X=p.mx+(u*.62*pc-v*.62*ps)*k;Y=p.my+(u*.62*ps+v*.62*pc)*k}else{X=p.mx+(u*pc-v*ps)*k;Y=p.my+(u*ps+v*pc)*k}
   const xi=Math.round(X),yi=Math.round(Y),inside=xi>=0&&yi>=0&&xi<p.w&&yi<p.h&&p.mask[yi*p.w+xi];if(!inside&&!cut)return;
   const px=Math.round(x+i+(dim?cast*.5:0)),py=Math.round(y+j-(dim?cast:0));if(px<0||py<0||px>=S||py>=S)return;const q=py*S+px;
   if(dim){if(al[q]){for(let e=0;e<3;e++)rgb[q*3+e]*=.5}return}
   const s=(yi*p.w+xi)*3,l=inside?(.2126*p.rgb[s]+.7152*p.rgb[s+1]+.0722*p.rgb[s+2])/ml:1;for(let e=0;e<3;e++){const c=inside?p.rgb[s+e]/m[e]:1;rgb[q*3+e]=Math.max(0,l+(c-l)*.6)*tone}al[q]=1};
  // What lies below falls into the leaf's shadow first, once per pixel.
  if(!o.tuft)for(let j=-reach;j<=reach;j+=1)for(let i=-reach;i<=reach;i++)at(i,j,true);for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++)at(i,j,false)};
 const twig=(x0,y0,x1,y1,w0,w1)=>{const L=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let i=0;i<=L;i++){const t=i/L,w=mix(w0,w1,t),x=mix(x0,x1,t),y=mix(y0,y1,t);for(let b=-Math.ceil(w);b<=w;b++)for(let a=-Math.ceil(w);a<=w;a++){if(a*a+b*b>w*w)continue;const px=Math.round(x+a),py=Math.round(y+b);if(px<0||py<0||px>=S||py>=S)continue;const q=py*S+px,l=.16+.1*(1-Math.hypot(a+w*.4,b-w*.4)/(w*1.5+1));rgb[q*3]=l*1.25;rgb[q*3+1]=l;rgb[q*3+2]=l*1.15;al[q]=1}}};
 if(o.tuft){
  // Blades stand as they were scanned, base at the foot, leaning out; the ones behind are laid first and darker.
  for(let i=0;i<64;i++){const p=set[Math.floor(R()**1.3*set.length)],back=i/64,tall=(.42+.55*R())*(1-.25*back)*S,lean=(R()-.5)*1.25,thin=.42+.3*R(),k=p.h/tall,x0=S*(.5+(R()-.5)*.42),flip=R()<.5?-1:1,tone=(.36+.3*back)*(.8+.4*R());
   for(let y=0;y<tall;y++)for(let x=-Math.ceil(p.w/k*thin);x<=p.w/k*thin;x++){const X=Math.round(p.w/2+x*flip*k/thin),Y=Math.round(p.h-1-y*k);if(X<0||X>=p.w||Y<0||Y>=p.h||!p.mask[Y*p.w+X])continue;const bend=lean*y*(.35+.65*y/tall),px=Math.round(x0+x+bend),py=Math.round(y*(1-.22*lean*lean));if(px<0||px>=S||py>=S)continue;
    const q=py*S+px,s=(Y*p.w+X)*3,l=(.2126*p.rgb[s]+.7152*p.rgb[s+1]+.0722*p.rgb[s+2])/ml,foot=.45+.55*Math.min(1,y/(S*.3));for(let e=0;e<3;e++)rgb[q*3+e]=Math.max(0,l+(p.rgb[s+e]/m[e]-l)*.65)*tone*foot;al[q]=1}}
 }else{
  const M=S/2,ends=[];for(let i=0;i<o.shoots;i++){const a=i/o.shoots*6.283+R()*.55,r=M*(.62+.34*R());ends.push([M+Math.cos(a)*r,M+Math.sin(a)*r,a]);const e=ends[i],t=.35+.3*R(),b=a+(R()<.5?-1:1)*(.45+.4*R()),r2=r*(.35+.2*R());ends[i].side=[M+Math.cos(a)*r*t,M+Math.sin(a)*r*t,b,r2]}
  for(const e of ends){twig(M,M,e[0],e[1],S*.0045,S*.0016);const[x,y,b,r]=e.side;twig(x,y,x+Math.cos(b)*r,y+Math.sin(b)*r,S*.0026,S*.0012)}
  const ratio=o.cut?.62:set.reduce((s,p)=>s+p.wide/p.long,0)/set.length*(o.thin??1),each=(o.leaf*S)**2*ratio*.72,count=Math.round(o.cover*Math.PI*(M*.86)**2/each);
  for(let i=0;i<count;i++){const e=ends[i%ends.length],side=R()<.4,[bx,by,ba,br]=side?e.side:[M,M,e[2],Math.hypot(e[0]-M,e[1]-M)],t=R()**.62,x=bx+Math.cos(ba)*br*t,y=by+Math.sin(ba)*br*t,hand=R()<.5?-1:1,off=M*.15*(R()+R()-1)*(1.25-.7*t),half=o.leaf*S*.5*(.72+.5*R()),lim=M-half-2;
   let px=x-Math.sin(ba)*off,py=y+Math.cos(ba)*off;const q=Math.hypot(px-M,py-M),k=q>lim?lim/q:1;px=M+(px-M)*k;py=M+(py-M)*k;const front=i/count;
   lay(set[Math.floor(R()*set.length)],px,py,ba+hand*(.45+.75*R()),half,o.thin??1,(.17+.46*front**.8)*(.62+.76*R()),R()<.5?-1:1)}
 }
 // Down to size, colour weighed by cut-out; then colour is spread under the edge so no dark rim shows.
 const c=new Float32Array(n*n*3),a=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let w=0;const t=[0,0,0];for(let b=0;b<2;b++)for(let d=0;d<2;d++){const q=(y*2+b)*S+x*2+d;if(!al[q])continue;w++;for(let e=0;e<3;e++)t[e]+=rgb[q*3+e]}const i=y*n+x;a[i]=w/4;for(let e=0;e<3;e++)c[i*3+e]=w?t[e]/w:-1}
 let sum=[0,0,0],cnt=0;for(let i=0;i<n*n;i++)if(a[i]>0){cnt++;for(let e=0;e<3;e++)sum[e]+=c[i*3+e]}sum=sum.map(v=>v/cnt);
 for(let pass=0;pass<6;pass++){const was=c.slice();for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;if(was[i*3]>=0)continue;let w=0;const t=[0,0,0];for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+u,Y=y+v,q=(Y*n+X)*3;if(X<0||Y<0||X>=n||Y>=n||was[q]<0)continue;w++;for(let e=0;e<3;e++)t[e]+=was[q+e]}if(w)for(let e=0;e<3;e++)c[i*3+e]=t[e]/w}}
 // Every card has the same middle light, so species colours mean the same on all of them.
 const lum=.2126*sum[0]+.7152*sum[1]+.0722*sum[2],gain=.42/lum,out=new Uint8Array(n*n*4),byte=v=>Math.round((v<=0?0:v>=1?1:v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255);
 for(let i=0;i<n*n;i++){for(let e=0;e<3;e++)out[i*4+e]=byte((c[i*3]<0?sum[e]:c[i*3+e])*gain);out[i*4+3]=Math.round(a[i]*255)}return out;
}
