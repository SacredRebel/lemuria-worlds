// Footpaths, roads, tracks and dry drainage lines as the ground shader sees them: a picture of distances (ways.ts paintWays) that
// travels with the player, and a coarse one of the whole land for what lies beyond. Edges are worked out from distance and
// noise for every pixel, so a path is as crisp as the screen allows from one small texture.
// The same file lends light to the lanterns: the few nearest the eye, as numbers the land and the meadow read at night.
import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import {ClampToEdgeWrapping,DataTexture,LinearFilter,RGBAFormat,Vector3,Vector4,type IUniform} from 'three';
import type {Air} from '../air';
import type {Ground} from '../terrain';
import {lampsOn,paintWays} from '../ways';

/** Metres a dot, dots a side, and how far the player goes before it is drawn afresh. */
const DOT=1,SIDE=768,MOVE=96,FAR=4,LAMPS=10;
export type Paint={uniforms:Record<string,IUniform>;lamps:readonly(readonly[number,number,number])[]};
const picture=(data:Uint8Array<ArrayBuffer>,w:number,h:number)=>{const t=new DataTexture(data,w,h,RGBAFormat);t.minFilter=t.magFilter=LinearFilter;t.wrapS=t.wrapT=ClampToEdgeWrapping;t.needsUpdate=true;return t};
/** Where footpaths are laid in limestone: the village with its plaza, the estates' green, the temple's forecourt; x, z and how far. */
const pavedOf=(g:Ground)=>{const m=g.world.masterplan?.places,q=(id:string,r:number)=>{const p=m?.find(o=>o.id===id);return p?new Vector3(p.x,p.z,r):new Vector3(0,0,0)},t=g.world.temple;return[q('plaza',190),q('estate-green',150),t?new Vector3(t.x,t.z,75):new Vector3()]};
/** Height of the light above the ground. */
export const LANTERN=.82;
/** `far`: also paint the whole land, for screens that show it to the horizon. */
export function useWaysPaint(ground:Ground,channels:readonly(readonly number[])[],air:Air,where:()=>{x:number;z:number},far:boolean):Paint{
 const own=useMemo(()=>{
  const g=ground.world.grid,near=picture(new Uint8Array(SIDE*SIDE*4).fill(255),SIDE,SIDE),w=far?Math.ceil(g.cols*g.cell/FAR):1,h=far?Math.ceil(g.rows*g.cell/FAR):1,all=picture(far?paintWays(ground.ways,channels,g.x0,g.z0,w,h,FAR):new Uint8Array(4).fill(255),w,h);
  const lit:[number,number,number][]=lampsOn(ground).map(l=>[l.x,ground.far(l.x,l.z),l.z]);
  return{near,all,at:{x:1e9,z:1e9},clock:0,lamps:lit,uniforms:{uWays:{value:near},uWaysAll:{value:all},uWaysAt:{value:new Vector3(0,0,0)},uWaysBox:{value:new Vector4(g.x0,g.z0,far?1/(w*FAR):0,far?1/(h*FAR):0)},uLamps:{value:Array.from({length:LAMPS},()=>new Vector4())},uLampOn:{value:0},uPaved:{value:pavedOf(ground)}}};
 },[ground,channels,far]);
 useEffect(()=>()=>{own.near.dispose();own.all.dispose()},[own]);
 useFrame(({camera},dt)=>{
  const p=where();if(Math.hypot(p.x-own.at.x,p.z-own.at.z)>MOVE){own.at={x:p.x,z:p.z};const x=Math.round(p.x)-SIDE/2,z=Math.round(p.z)-SIDE/2;paintWays(ground.ways,channels,x,z,SIDE,SIDE,DOT,own.near.image.data as unknown as Uint8Array<ArrayBuffer>);own.near.needsUpdate=true;own.uniforms.uWaysAt.value.set(x,z,1/(SIDE*DOT))}
  own.uniforms.uLampOn.value=glow(air);own.clock-=dt;if(own.clock>0)return;own.clock=.25;
  // The nearest ones; each fades to nothing before the next can take its place, so none is seen to jump.
  const c=camera.position,l=own.lamps.map(q=>[Math.hypot(q[0]-c.x,q[2]-c.z),q] as const).filter(q=>q[0]<140).sort((a,b)=>a[0]-b[0]).slice(0,LAMPS+1),rim=l.length>LAMPS?l[LAMPS][0]:140;
  own.uniforms.uLamps.value.forEach((v,i)=>{const q=l[i];if(q&&i<LAMPS)v.set(q[1][0],ground.land(q[1][0],q[1][2])+LANTERN,q[1][2],Math.min(1,Math.max(0,(rim-q[0])/(rim*.25))));else v.set(0,0,0,0)});
 });
 return own;
}
/** Lanterns come on at dusk and go out after dawn. */
export const glow=(air:Pick<Air,'sun'>)=>{const t=Math.max(0,Math.min(1,(.07-air.sun.y)/.12));return t*t*(3-2*t)};

export const WAYS_GLSL=`uniform sampler2D uWays,uWaysAll;uniform vec3 uWaysAt;uniform vec4 uWaysBox;uniform vec3 uPaved[3];
// How far a footpath is laid in stone here: whole in the village, then stone by stone it gives way to gravel.
float pavedAt(vec2 p,float n){float k=0.;for(int i=0;i<3;i++)if(uPaved[i].z>0.)k=max(k,1.-smoothstep(uPaved[i].z*.72,uPaved[i].z,length(p-uPaved[i].xy)));return smoothstep(.42,.58,k+(n-.5)*.7*step(.001,k)*step(k,.999));}
// Metres to the edge of a footpath, a road, a track and a drainage line; below 0 on them.
vec4 waysAt(vec2 p){vec2 u=(p-uWaysAt.xy)*uWaysAt.z,e=min(u,1.-u);vec4 far=uWaysBox.z>0.?texture2D(uWaysAll,(p-uWaysBox.xy)*uWaysBox.zw):vec4(1.);float k=smoothstep(.0,.04,min(e.x,e.y));vec4 v=k<=0.?far:k>=1.?texture2D(uWays,u):mix(far,texture2D(uWays,u),k);return(v*255.-128.)/16.;}
`;
export const LAMP_GLSL=`uniform vec4 uLamps[${LAMPS}];uniform float uLampOn;
// Low shielded lanterns, warm as candlelight: a pool on the ground and nothing sent to the sky.
vec3 lampsAt(vec3 p,vec3 n){float s=0.;if(uLampOn>.002)for(int i=0;i<${LAMPS};i++){vec4 l=uLamps[i];if(l.w<=0.)continue;vec3 d=l.xyz-p;float q=dot(d,d);if(q>64.)continue;float w=1.-q/64.;s+=l.w*w*w*(.25+.75*max(dot(n,d)*inversesqrt(q+.01),0.))/(q+.35);}return vec3(1.,.56,.22)*(s*uLampOn);}
`;
