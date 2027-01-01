// What stands behind the city: the falls in the north with their cliffs, green mountains, and snow above them. Nobody gets there;
// all of it is one or two pieces to draw, coloured point by point.
import {BufferAttribute,BufferGeometry} from 'three';
import {tone} from './clay';
import {dice,mix,noise,smooth} from './plan';
const {sin,cos,PI,hypot,max,min,abs}=Math;
const ridge=(x:number,z:number,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*(1-abs(2*noise(x*f+i*7.3,z*f-i*3.1)-1))**1.6;a*=.5;f*=2.07}return s};
const GRASS=tone('#587a3c'),WOODS=tone('#2c4a30'),ROCK=tone('#6a717b'),DARK=tone('#28323f'),SNOW=tone('#f4f6f8'),PALEROCK=tone('#b8ab92');
type C=readonly[number,number,number];const mixc=(a:C,b:C,t:number):C=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function sheet(nx:number,ny:number,at:(u:number,v:number)=>[number,number,number],paint:(x:number,y:number,z:number,slope:number)=>C){
 const p:number[]=[],c:number[]=[],ix:number[]=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push(...at(i/nx,j/ny));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;ix.push(k,k+1,k+nx+2,k,k+nx+2,k+nx+1)}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal,w=new Float32Array(n.count*2);for(let i=0;i<n.count;i++){w[i*2]=(p[i*3]+p[i*3+2]*.6)/46;w[i*2+1]=(p[i*3+1]*1.5+p[i*3+2]*.35)/46}g.setAttribute('uv',new BufferAttribute(w,2));for(let i=0;i<n.count;i++)c.push(...paint(p[i*3],p[i*3+1],p[i*3+2],n.getY(i)));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));g.computeBoundingSphere();return g}
/** Three rows of mountains round the valley; the northern ones are the highest and wear snow. */
export function mountains(){
 const row=(R:number,wide:number,high:(a:number)=>number,seg:number,snow:number,woods:number,seed:number)=>sheet(seg,26,(u,v)=>{const a=(u-.5)*2*PI,r=R+wide*v,x=r*sin(a),z=-r*cos(a),k=sin(min(1,v*1.25)*PI/2)**.85*(1-.35*smooth(.8,1,v));const h=high(a)*k*(.40+1.05*ridge(x*.0062+seed,z*.0062,6))+k*(ridge(x*.045,z*.045+seed,3)-.4)*high(a)*.07;return[x,h-12,z]},(x,y,z,s)=>{const q=noise(x*.03,z*.03),t=y/ (snow||1);let c=mixc(WOODS,GRASS,smooth(.35,.8,q));c=mixc(c,ROCK,smooth(.66,.46,s)*.8);c=mixc(c,mixc(DARK,ROCK,q),smooth(woods-15,woods+40,y+(q-.5)*40));if(snow)c=mixc(c,SNOW,smooth(.60,.68,t+(q-.5)*.22)*smooth(.36,.50,s+(noise(x*.09,z*.09)-.5)*.16));return c});
 // the highest stand to the right of the crystal, as one sees it from the arrival; over the crystal itself the sky stays open
 const peak=(a:number,at:number,wide:number)=>Math.exp(-(((a-at)/wide)**2));
 return[row(150,110,a=>17+14*noise(a*3+9,2)+16*peak(a,.75,.35)+15*peak(a,-.62,.34),150,0,70,1),row(290,170,a=>34+26*noise(a*4+2,5)+56*peak(a,.52,.24)+40*peak(a,-.50,.26)+24*peak(a,1.4,.7)+22*peak(a,-1.5,.7),150,150,70,4.2),row(520,260,a=>66+46*noise(a*5+1,8)+210*peak(a,.40,.17)+130*peak(a,.72,.22)+120*peak(a,-.36,.17)+70*peak(a,-.95,.4),190,262,118,9.7)];
}
/** The cliffs of the falls, with green on every step. `falls` says where the water comes down. */
export const falls=[{x:-9.5,z:-84.6,top:24,wide:5.2,foot:.5},{x:8.5,z:-86,top:30,wide:6.4,foot:.5},{x:-.8,z:-90,top:36,wide:3.2,foot:10},{x:24,z:-88,top:22,wide:3.4,foot:.8},{x:-27,z:-89,top:27,wide:3.6,foot:1.2}];
export function cliffs(){
 const face=(x:number)=>-86.5-5*(.5-.5*cos(x*.09))-.018*x*x*.55;const nx=190,ny=56,g=sheet(nx,ny,(u,v)=>{const x=(u-.5)*150,side=smooth(36,75,abs(x));let y=-3+v*46*(1-.35*side)*(.72+.42*noise(x*.05+3,1));const step=y*.17+noise(x*.08,3)*1.3,ledge=(step-Math.floor(step))**3;let z=face(x)-(Math.floor(step)+ledge)*2.3-3.6*ridge(x*.055+2,y*.05)-1.5*ridge(x*.21,y*.16+4,3)-side*4;for(const f of falls){const d=smooth(f.wide*.9,f.wide*.3,abs(x-f.x));z-=d*1.6;y=mix(y,min(y,f.top),d*.9)}if(v>.95)z-=(v-.95)*420;return[x,y,z]},(x,y,z,s)=>{const q=noise(x*.22,y*.22+z*.1);let c:C=mixc([1.0,.94,.82],[.66,.62,.56],q);c=mixc(c,mixc([.42,.55,.26],[.24,.36,.15],q),smooth(.20,.50,s+(q-.5)*.4));return c});
 const uv=new Float32Array((nx+1)*(ny+1)*2),p=g.attributes.position;for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/11;uv[i*2+1]=p.getY(i)/11}g.setAttribute('uv',new BufferAttribute(uv,2));return g}
/** Bushes that hold on to the ledges of the cliffs. */
export const onCliffs=(g:BufferGeometry)=>{const p=g.attributes.position,n=g.attributes.normal,r=dice(17),out:{x:number;y:number;z:number;s:number}[]=[];for(let i=0;i<p.count;i++)if(n.getY(i)>.42&&r()<.13&&!falls.some(f=>abs(p.getX(i)-f.x)<f.wide*.62))out.push({x:p.getX(i),y:p.getY(i)-.3,z:p.getZ(i),s:1.6+r()*2.6});return out};
export function fallShapes(){const p:number[]=[],u:number[]=[],ix:number[]=[];for(const f of falls){const n=12,m=6,s0=p.length/3,h=f.top-f.foot;for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){const v=j/n,t=i/m-.5,w=f.wide*(.62+.5*v);p.push(f.x+t*w,f.top-h*v+.25-1.4*t*t*(1-v),f.z+1.2+3.4*Math.sqrt(v)+.7*cos(t*2.6));u.push(i/m,1-v)}for(let j=0;j<n;j++)for(let i=0;i<m;i++){const k=s0+j*(m+1)+i;ix.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2)}}
 // the small falls over the terrace into the lily pool
 for(const[x,z,w,top,foot,out]of[[7.2,59.42,3.0,.60,.27,.42],[5.15,59.75,.7,1.02,.27,.3],[9.4,59.75,.8,1.2,.27,.3]]){const s0=p.length/3;for(let j=0;j<=4;j++)for(let i=0;i<=2;i++){const v=j/4;p.push(x+(i/2-.5)*w,mix(top,foot,v*v),z+out*v);u.push(i/2,1-v*.35)}for(let j=0;j<4;j++)for(let i=0;i<2;i++){const k=s0+j*3+i;ix.push(k,k+3,k+1,k+1,k+3,k+4)}}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(u),2));g.setIndex(ix);g.computeBoundingSphere();return g}
/** Where the woods on the hills round the city stand: place, size, and whether slim. */
export function woods(n:number,height:(x:number,z:number)=>number){const r=dice(91),out:{x:number;y:number;z:number;s:number;slim:boolean;k:number}[]=[];for(let i=0;i<n;i++){const a=r()*2*PI,R=97+r()*r()*110,x=R*sin(a),z=R*cos(a);if(-z/R>.80&&R<135)continue;if(noise(x*.03+8,z*.03)<.34)continue;out.push({x,y:height(x,z)-.4,z,s:4.4+r()*4.6,slim:r()<.22,k:.5+r()*.42})}return out}
void max;
