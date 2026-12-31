// The light of the city and the air in it, in one place: where the sun stands, how warm it is against how cool the shade is, and what
// distance does to everything. One sun decides all of it: the shadows, the sky, the water, the edge round people and the haze.
//  The haze is air one looks through: it takes from what stands behind it and adds its own blue. It lies in the valley and thins with
//  height, so the foot of a mountain drowns first and the peak stays clear; it is warm towards the sun and pale at the horizon, where
//  it is the very colour of the sky. What stands within a few steps is not touched.
// `?air=off` in the address brings back the light as it was, to compare.
import {Color,Vector3} from 'three';
const asked=(k:string)=>typeof location!=='undefined'&&new URLSearchParams(location.search).get(k)==='off';
export const AIR=!asked('air');
export const SUN=(AIR?new Vector3(-.78,.53,-.33):new Vector3(-.80,.53,.24)).normalize();
export const LIGHT=AIR
 ?{sun:new Color('#ffd49a'),power:5.4,sky:new Color('#a9c9f4'),earth:new Color('#a68a5e'),fill:1.45,fog:new Color('#8fbdec'),glow:new Color('#ffe2b0'),thick:.0027}
 :{sun:new Color('#ffdba4'),power:4.7,sky:new Color('#c3d6ee'),earth:new Color('#c0a271'),fill:1.75,fog:new Color('#9cc2ea'),glow:new Color('#ffe2b0'),thick:.0027};
/** thick: how much of a thing a metre of air down in the valley hides. clear: the first metres hide nothing. high: at this height only a third of the air is left. */
export const HAZE={thick:.0031,clear:24,high:105};
const f=(n:number)=>n.toFixed(5);
/** hazeOf: how much of a thing at the end of the eye's ray the air hides, 0..1 (its way, how steeply it climbs, height of the eye).
 * hazeAt: the air's own colour, for that much of it, a direction in the world, the sun and the colour of the day. haze: both laid on a colour. */
export const HAZE_GLSL=/* glsl */`
float hazeOf( float way, float climb, float eye ) { float k = climb * way * ${f(1/HAZE.high)}; float o = max( way - ${f(HAZE.clear)}, 0.0 ) * ${f(HAZE.thick)} * exp( - max( eye, 0.0 ) * ${f(1/HAZE.high)} ) * ( abs( k ) > .002 ? ( 1.0 - exp( - k ) ) / k : 1.0 ); return 1.0 - exp( - o ); }
vec3 hazeAt( float much, vec3 dir, vec3 sun, vec3 air ) { float w = pow( max( dot( dir, sun ), 0.0 ), 4.0 ); vec3 c = mix( air * vec3( .52, .78, 1.02 ), air * vec3( 1.22, 1.12, 1.02 ), much ); return mix( c, dot( air, vec3( .30, .55, .20 ) ) * vec3( 2.10, 1.75, 1.25 ), w * .62 ); }
vec3 haze( vec3 c, float way, vec3 dir, vec3 sun, vec3 air, float eye ) { float t = hazeOf( way, dir.y, eye ); return mix( c, hazeAt( t, dir, sun, air ), t ); }
`;
