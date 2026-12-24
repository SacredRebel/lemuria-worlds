// What the air is like right now, eased every frame and shared by the sky, the land, the animals and the rain as plain
// uniforms, so weather and seasons never rebuild a mesh and never re-render React.
import {useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,Vector3,type IUniform} from 'three';
import {newLooks,stepLooks,type Looks} from './nature/look';
import {BLOOM,GREEN,moonAt,sunAt,type Climate,type Season} from './climate';

type U<T>=IUniform<T>;
export type Air={
 /** Eased values, for code that is not a shader. */
 now:Climate;
 /** Moving time for wind and water. Stands still with reduced motion. */
 time:U<number>;wind:U<number>;rain:U<number>;/** Ground wetness: rises quickly, dries slowly. */wet:U<number>;cloud:U<number>;life:U<number>;
 green:U<number>;bloom:U<number>;/** Sycamore leaves, 0 bare to 1 full, and their colour. */leaf:U<number>;leafTint:U<Color>;
 /** Leaf colour, leaf fall, flowers and fruit of every kind of plant. */
 looks:Looks;
 /** The colours the sky has now, kept by Sky.tsx for whatever mirrors or is lit through. */
 sky:{top:Color;low:Color;glow:Color;lit:Color};
 sun:Vector3;moon:Vector3;/** 0 night to 1 full day. */day:U<number>;reduced:boolean;
};
const LEAF:Record<Season,number>={spring:.88,summer:1,autumn:.72,winter:.1},TINT:Record<Season,Color>={spring:new Color(1.02,1.12,.8),summer:new Color(.95,1,.85),autumn:new Color(1.75,1.12,.42),winter:new Color(1.5,.95,.5)};
const near=(rate:number,dt:number)=>1-Math.exp(-rate*dt);
export function newAir(c:Climate,reduced:boolean):Air{
 const s=sunAt(c.hour,c.season),m=moonAt(c.hour,c.season);
 return{now:{...c},time:{value:0},wind:{value:c.wind},rain:{value:c.rain},wet:{value:c.rain},cloud:{value:c.cloud},life:{value:c.life},green:{value:GREEN[c.season]},bloom:{value:BLOOM[c.season]*(.3+.7*c.life)},leaf:{value:LEAF[c.season]},leafTint:{value:TINT[c.season].clone()},looks:newLooks(c.season),sky:{top:new Color('#3d7dc2'),low:new Color('#c9dfe9'),glow:new Color('#fff6e0'),lit:new Color('#fff6e6')},sun:new Vector3(s.x,s.y,s.z),moon:new Vector3(m.x,m.y,m.z),day:{value:1},reduced};
}
/** Moves the air toward the climate. Small changes follow closely; a rest till morning or a new season glides over a second or two. */
export function stepAir(a:Air,c:Climate,raw:number){
 const dt=Math.min(Math.max(raw,0),.25),n=a.now,gap=((c.hour-n.hour+36)%24)-12;
 n.hour=((n.hour+(a.reduced||Math.abs(gap)<.02?gap:gap*near(2.2,dt)))%24+24)%24;n.season=c.season;
 const k=near(a.reduced?20:1.1,dt),to=(v:number,w:number)=>v+(w-v)*k;
 n.rain=to(n.rain,c.rain);n.wind=to(n.wind,c.wind);n.cloud=to(n.cloud,c.cloud);n.life=to(n.life,c.life);
 a.rain.value=n.rain;a.wind.value=a.reduced?0:n.wind;a.cloud.value=n.cloud;a.life.value=n.life;a.wet.value+=(Math.min(1,c.rain*1.6)-a.wet.value)*near(c.rain>a.wet.value?.5:.04,dt);
 a.green.value=to(a.green.value,Math.min(1,GREEN[c.season]+.12*(n.life-.5)));a.bloom.value=to(a.bloom.value,BLOOM[c.season]*(.3+.7*n.life));a.leaf.value=to(a.leaf.value,LEAF[c.season]);a.leafTint.value.lerp(TINT[c.season],k);stepLooks(a.looks,c.season,k);
 // A gust travels as time runs a little faster, never backwards.
 if(!a.reduced)a.time.value+=dt*(.6+n.wind*1.5);
 const s=sunAt(n.hour,c.season),m=moonAt(n.hour,c.season);a.sun.lerp(v.set(s.x,s.y,s.z),a.reduced?1:near(5,dt)).normalize();a.moon.lerp(v.set(m.x,m.y,m.z),a.reduced?1:near(5,dt)).normalize();
 a.day.value=Math.min(1,Math.max(0,(a.sun.y+.08)/.24));
}
const v=new Vector3();
/** Call once inside the canvas, before anything that reads it. `climate` is asked every frame, so pass a function that reads a ref. */
export function useAir(climate:()=>Climate,reduced:boolean):Air{
 const air=useMemo(()=>newAir(climate(),reduced),[]);// eslint-disable-line react-hooks/exhaustive-deps -- one air for the life of the scene
 air.reduced=reduced;useFrame((_,dt)=>stepAir(air,climate(),dt),-2);return air;
}
