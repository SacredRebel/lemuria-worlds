// Sun shadows in three pictures, near to far, for one sun. three.js would treat three shadow lights as three suns; here a
// scene with exactly three shadow lights is read as one sun whose shadow comes from the finest picture that holds the point.
// The change is to shared shader text and is inert everywhere else: no other page has three shadow lights.
// It also hands soft light to the light probe alone in such a scene, so the environment picture is used for reflections only.
import {ShaderChunk} from 'three';
const MARK='/* one sun, three shadows */';
const PARS=`
${MARK}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 // shadowRadius holds pictures per metre, shadowIntensity the depth of the picture in metres.
 float sunTap( sampler2D map, vec2 uv, float z ) { return step( z, unpackRGBAToDepth( texture2D( map, uv ) ) ); }
 // Four neighbours, weighted, so a texel's edge never shows.
 float sunSoft( sampler2D map, vec2 uv, vec2 size, float z ) { vec2 p = uv * size - .5, f = fract( p ), t = 1. / size, b = ( floor( p ) + .5 ) * t; return mix( mix( sunTap( map, b, z ), sunTap( map, b + vec2( t.x, 0. ), z ), f.x ), mix( sunTap( map, b + vec2( 0., t.y ), z ), sunTap( map, b + t, z ), f.x ), f.y ); }
 vec2 sunDisc( int i, float n, float turn ) { float r = sqrt( ( float( i ) + .5 ) / n ), a = float( i ) * 2.399963 + turn; return vec2( cos( a ), sin( a ) ) * r; }
 float sunShadow( sampler2D map, DirectionalLightShadow s, vec3 c, float turn, float soft ) {
  float z = c.z - s.shadowBias, texel = 1. / s.shadowMapSize.x, wide = texel * 1.4;
  #ifndef SUN_PLAIN
  if ( soft > 0. ) {
   // The sun is half a degree wide: the farther the thing that casts a shadow, the softer its edge.
   float sum = 0., n = 0.; for ( int i = 0; i < 6; i ++ ) { float d = unpackRGBAToDepth( texture2D( map, c.xy + sunDisc( i, 6., turn ) * .22 * s.shadowRadius ) ); if ( d < z ) { sum += d; n += 1.; } }
   if ( n < .5 ) return 1.; wide = clamp( ( z - sum / n ) * s.shadowIntensity * .0105 * s.shadowRadius, texel * 1.1, .24 * s.shadowRadius );
  }
  #endif
  float lit = 0.; for ( int i = 0; i < SUN_TAPS; i ++ ) lit += sunSoft( map, c.xy + sunDisc( i, float( SUN_TAPS ), turn ) * wide, s.shadowMapSize, z );
  return lit / float( SUN_TAPS );
 }
 float sunCascade() {
  vec3 a = vDirectionalShadowCoord[ 0 ].xyz, b = vDirectionalShadowCoord[ 1 ].xyz, c = vDirectionalShadowCoord[ 2 ].xyz;
  float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
  vec2 e = abs( a.xy - .5 ) * 2., f = abs( b.xy - .5 ) * 2., g = abs( c.xy - .5 ) * 2.;
  float ka = smoothstep( 1., .86, max( e.x, e.y ) ) * step( a.z, 1. ) * step( 0., a.z ), kb = smoothstep( 1., .9, max( f.x, f.y ) ) * step( b.z, 1. ) * step( 0., b.z ), kc = smoothstep( 1., .9, max( g.x, g.y ) ) * step( c.z, 1. );
  float lit = 1.; if ( kc > 0. && min( ka, kb ) < 1. ) lit = mix( 1., sunShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ], c, turn, 0. ), kc );
  if ( kb > 0. && ka < 1. ) lit = mix( lit, sunShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ], b, turn, 1. ), kb );
  if ( ka > 0. ) lit = mix( lit, sunShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ], a, turn, 1. ), ka );
  return lit;
 }
#endif
`;
const once=(text:string,from:string,to:string)=>{if(!text.includes(from))throw Error('three.js changed its light shader: '+from.slice(0,40));return text.replace(from,to)};
let done=false;
/** Call before the first material of the scene is drawn. Safe to call again. */
export function installCascades(taps:number){
 // Taps are fixed on the first call: three.js keeps compiled programs by material, not by this text.
 if(done)return;done=true;const S=ShaderChunk as Record<string,string>;
 S.shadowmap_pars_fragment+=PARS.split('SUN_TAPS').join(String(taps));
 const L=S.lights_fragment_begin,a=L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 if(a<0||b<a)throw Error('three.js changed its light shader');
 S.lights_fragment_begin=L.slice(0,a)+`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 && defined( RE_Direct )
	{ DirectionalLight sunLight = directionalLights[ 0 ];
	getDirectionalLightInfo( sunLight, directLight );
	if ( receiveShadow ) directLight.color *= sunCascade();
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#else
`+L.slice(a,b)+'\n#endif\n'+L.slice(b);
 S.lights_fragment_maps=once(S.lights_fragment_maps,'iblIrradiance += getIBLIrradiance( geometryNormal );','#if !( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 )\n		iblIrradiance += getIBLIrradiance( geometryNormal );\n		#endif');
}
