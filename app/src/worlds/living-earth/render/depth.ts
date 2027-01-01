// Joints and hollows with real depth (parallax occlusion mapping: Tatarchuk 2006, "Dynamic Parallax Occlusion Mapping"). The material
// library already holds the height of every stone and board (alpha of its colour picture), so nothing more is loaded: close by, the line
// of sight is followed below the surface until it meets the stone, and once more toward the sun, so a joint lies in its own shade.
// It cannot change an outline: what stands out from a wall by more than a few centimetres has to be modelled.
import {off} from './parts';

/** Metres from the highest point of the picture to the lowest. A joint is about half of that; what is not listed stays flat.
 * Sawn blocks have joints of 8 to 14 mm, rubble 25 to 30, boards 6. Honed floors are left out: a 4 mm joint cannot be told from its
 * normal map at standing height, and a floor fills half the picture. */
export const DEEP:Record<string,number>={limestone:.026,fieldstone:.07,stone:.06,weathered_cedar:.014};
export const deepOf=(name:string)=>off('deep')?0:DEEP[name]??0;
/** Metres from the eye: all of it up to the first, none past the second. Past that a joint is narrower than a pixel or two. */
export const DEEP_REACH=[7,12] as const;
/** Steps along the line of sight, looking straight on and along the wall; then the closer look between the last two. */
const FEW=6,MANY=18;
/** After LIBRARY_GLSL. `q` is where on the picture, `v` the way to the eye and `s` to the sun, both along the picture's axes and out of
 * the wall; `deep` is the depth as a share of the tile. Gives where the eye really lands; `sunk` how much sun reaches it. */
export const DEPTH_GLSL=/* glsl */`uniform float uDeep;float sunk=1.;
// One plain mip level for the whole walk: the colour that is read afterwards keeps its full sharpness, the height does not need it.
float highAt(vec2 q,float layer,float lod){return textureLod(uColour,vec3(q,layer),lod).a;}
vec2 sink(vec2 q,float layer,vec2 dx,vec2 dy,vec3 v,vec3 s,float deep){
 vec2 px=vec2(textureSize(uColour,0).xy);float lod=max(0.,.5*log2(max(min(dot(dx*px,dx*px),dot(dy*px,dy*px)),1e-8))),n=floor(mix(${MANY}.,${FEW}.,clamp(v.z,0.,1.))),by=1./n,down=1.,was=1.;vec2 go=v.xy/max(v.z,.24)*deep*by,at=q;float h=highAt(at,layer,lod),last=h;
 for(int i=0;i<${MANY};i++){if(h>=down||float(i)>=n)break;was=down;last=h;down-=by;at-=go;h=highAt(at,layer,lod);}
 float a=h-down,b=was-last;at+=go*clamp(a/max(a+b,1e-4),0.,1.);
 sunk=1.;if(s.z>.05){float h0=highAt(at,layer,lod),over=0.;vec2 up=s.xy/max(s.z,.2)*deep;for(int i=1;i<5;i++){float t=float(i)*.12;over=max(over,(highAt(at+up*t,layer,lod)-h0-t)*(1.-t));}sunk=1.-clamp(over*5.,0.,.85);}
 return at;
}
`;
/** In a building's fragment text, before its material is read: moves \`q\`. The wall's own axes come from how it was laid flat. */
export const SINK_FLAT=/* glsl */`float off=length(vViewPosition);if(uDeep>0.&&off<${DEEP_REACH[1].toFixed(1)}){vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition),N=normalize(cross(p1,p2)),a=cross(p2,N),b=cross(N,p1);float det=dot(p1,a);if(abs(det)>1e-14){vec2 t1=dFdx(vFlat),t2=dFdy(vFlat);vec3 T=(a*t1.x+b*t2.x)/det,B=(a*t1.y+b*t2.y)/det,V=vViewPosition/off,L=vec3(0.);
#if NUM_DIR_LIGHTS > 0
  L=directionalLights[0].direction;
#endif
  q=sink(q,uMade.x,gx,gy,vec3(dot(V,T),dot(V,B),dot(V,N)),vec3(dot(L,T),dot(L,B),dot(L,N)),uDeep/uMade.y*(1.-smoothstep(${DEEP_REACH[0].toFixed(1)},${DEEP_REACH[1].toFixed(1)},off)));}}`;
