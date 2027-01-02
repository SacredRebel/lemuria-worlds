// Sun shadows in three pictures, near to far, for one sun. three.js would treat three shadow lights as three suns; here a
// scene with exactly three shadow lights is read as one sun whose shadow comes from the finest picture that holds the point.
// The change is to shared shader text and is inert everywhere else: no other page has three shadow lights.
// It also hands soft light to the light probe alone in such a scene, so the environment picture is used for reflections only.
import {ShaderChunk} from 'three';
import {off} from './parts';
const MARK='/* one sun, three shadows */';
const PARS=`
${MARK}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 // shadowRadius holds pictures per metre, shadowIntensity the depth of the picture in metres.
 float sunTap( sampler2D map, vec2 uv, float z ) { return step( z, unpackRGBAToDepth( texture2D( map, uv ) ) ); }
 // Four neighbours, weighted, so a texel's edge never shows.
 float sunSoft( sampler2D map, vec2 uv, vec2 size, float z ) { vec2 p = uv * size - .5, f = fract( p ), t = 1. / size, b = ( floor( p ) + .5 ) * t; return mix( mix( sunTap( map, b, z ), sunTap( map, b + vec2( t.x, 0. ), z ), f.x ), mix( sunTap( map, b + vec2( 0., t.y ), z ), sunTap( map, b + t, z ), f.x ), f.y ); }
 vec2 sunDisc( int i, float n, float turn ) { float r = sqrt( ( float( i ) + .5 ) / n ), a = float( i ) * 2.399963 + turn; return vec2( cos( a ), sin( a ) ) * r; }
 float sunShadow( sampler2D map, DirectionalLightShadow s, vec3 c, float turn, float soft, int taps ) {
  float z = c.z - s.shadowBias, texel = 1. / s.shadowMapSize.x, wide = texel * 1.4;
  #ifndef SUN_PLAIN
  if ( soft > 0. ) {
   // The sun is half a degree wide: the farther the thing that casts a shadow, the softer its edge.
   // The point straight above is asked as well: six scattered ones can all miss a thin thing, and the pixel would shine white in the shade.
   float sum = 0., n = 0., top = unpackRGBAToDepth( texture2D( map, c.xy ) ); bool under = top < z; if ( under ) { sum = top; n = 1.; } for ( int i = 0; i < 6; i ++ ) { float d = unpackRGBAToDepth( texture2D( map, c.xy + sunDisc( i, 6., turn ) * .22 * s.shadowRadius ) ); if ( d < z ) { sum += d; n += 1.; } }
   if ( n < .5 ) return 1.;
   // Deep inside a shadow every one of the six says so, and so does the one straight above: nothing left to soften.
   if ( n > 6.5 && under && ( z - sum / n ) * s.shadowIntensity < 6. ) return 0.;
   wide = clamp( ( z - sum / n ) * s.shadowIntensity * .0105 * s.shadowRadius, texel * 1.1, .24 * s.shadowRadius );
  }
  #endif
  // The wider pictures ask four neighbours first. Where all four agree there is no edge to smooth, and that is nearly everywhere.
  if ( soft <= 0. ) { float four = 0.; for ( int i = 0; i < 4; i ++ ) four += sunTap( map, c.xy + sunDisc( i, 4., turn ) * texel * 2.4, z ); if ( four < .5 || four > 3.5 ) return four * .25; }
  float lit = 0.; for ( int i = 0; i < taps; i ++ ) lit += sunSoft( map, c.xy + sunDisc( i, float( taps ), turn ) * wide, s.shadowMapSize, z );
  return lit / float( taps );
 }
 float sunCascade() {
  vec3 a = vDirectionalShadowCoord[ 0 ].xyz, b = vDirectionalShadowCoord[ 1 ].xyz, c = vDirectionalShadowCoord[ 2 ].xyz;
  float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
  vec2 e = abs( a.xy - .5 ) * 2., f = abs( b.xy - .5 ) * 2., g = abs( c.xy - .5 ) * 2.;
  float ka = smoothstep( 1., .86, max( e.x, e.y ) ) * step( a.z, 1. ) * step( 0., a.z ), kb = smoothstep( 1., .9, max( f.x, f.y ) ) * step( b.z, 1. ) * step( 0., b.z ), kc = smoothstep( 1., .9, max( g.x, g.y ) ) * step( c.z, 1. );
  float lit = 1.; if ( kc > 0. && min( ka, kb ) < 1. ) lit = mix( 1., sunShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ], c, turn, 0., SUN_FAR ), kc );
  if ( kb > 0. && ka < 1. ) lit = mix( lit, sunShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ], b, turn, SUN_MID_SOFT, SUN_MID ), kb );
  if ( ka > 0. ) lit = mix( lit, sunShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ], a, turn, 1., SUN_TAPS ), ka );
  return lit;
 }
#endif
`;
const once=(text:string,from:string,to:string)=>{if(!text.includes(from))throw Error('three.js changed its light shader: '+from.slice(0,40));return text.replace(from,to)};
let done=false,rich=false;
/** True once a scene draws with the taps of Ultra or Cinematic: machines that can also draw hair by hair. */
export const fine=()=>rich;
/** Call before the first material of the scene is drawn. Safe to call again. */
export function installCascades(taps:number){
 // Taps are fixed on the first call: three.js keeps compiled programs by material, not by this text.
 if(done)return;done=true;const S=ShaderChunk as Record<string,string>;
 // The nearest picture gets the full softness. Past two dozen metres a shadow's edge is narrower than a pixel or two, so with few
 // taps to spend the middle picture skips the search for its width, and the far one, a metre a texel, needs only a handful.
 rich=taps>10;const put:Record<string,string>={SUN_TAPS:String(taps),SUN_MID_SOFT:rich?'1.':'0.',SUN_MID:String(rich?taps:4),SUN_FAR:String(rich?Math.min(taps,14):3)};
 S.shadowmap_pars_fragment+=PARS.replace(/SUN_(TAPS|MID_SOFT|MID|FAR)\b/g,k=>put[k]);
 const L=S.lights_fragment_begin,a=L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 if(a<0||b<a)throw Error('three.js changed its light shader');
 S.lights_fragment_begin=L.slice(0,a)+`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 && defined( RE_Direct )
	{ DirectionalLight sunLight = directionalLights[ 0 ];
	getDirectionalLightInfo( sunLight, directLight );
	// What faces away from the sun gets nothing from it, so its shadow is not looked up: half of every room, and every north side.
	// Skin and hair (SUN_PAST) carry it a little way round.
	#ifndef SUN_PAST
	#define SUN_PAST 0.
	#endif
	if ( dot( geometryNormal, directLight.direction ) > SUN_PAST ) { if ( receiveShadow ) directLight.color *= sunCascade();
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
#else
`+L.slice(a,b)+'\n#endif\n'+L.slice(b);
 S.lights_fragment_maps=once(S.lights_fragment_maps,'iblIrradiance += getIBLIrradiance( geometryNormal );','#if !( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 )\n		iblIrradiance += getIBLIrradiance( geometryNormal );\n		#endif');
 // Gloss that does not flicker. Where the relief of a surface turns faster than the pixels can follow, a single pixel holds many
 // small mirrors that each face another way: together they shine wide and dull, not as one spark that comes and goes with every step.
 // The spread of the normal over the pixel is added to the width of the gloss (Tokuyoshi and Kaplanyan 2021), so it holds for
 // whatever size the picture is drawn at. three.js does this for the shape of a thing but not for its relief.
 if(!off('steady-shine'))S.lights_physical_fragment=once(S.lights_physical_fragment,'material.roughness = min( material.roughness, 1.0 );',`material.roughness = min( material.roughness, 1.0 );
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
	{ vec3 turnX = dFdx( normal ), turnY = dFdy( normal ); float spread = min( .25 * ( dot( turnX, turnX ) + dot( turnY, turnY ) ), .18 ), alpha = material.roughness * material.roughness;
	material.roughness = sqrt( sqrt( min( alpha * alpha + spread, 1. ) ) ); }
#endif`);
}
