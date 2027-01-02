// What a hand's breadth away shows and a tiling picture cannot hold: sand grains and pores in lime and stone, fibre and open
// pores in wood, fuzz on yarn, brush marks in metal. Also the layers rammed earth is built in, how much a surface mirrors
// when faced, and the pale rim of cloth seen at a slant. The reasons and sources of the numbers are in
// assets/physical-detail.v1.json; tests/physical-detail.test.ts holds the two together.
import {Vector4} from 'three';

const KIND={none:0,mineral:1,fibre:2,yarn:3,brushed:4} as const;
export type Micro={kind:keyof typeof KIND;/** Width of the smallest grain, fibre or mark, in metres. */size:number;/** Steepest slope of the relief. */slope:number;/** How far roughness moves, grain to pore. */rough:number;/** Height of one rammed layer in metres, 0 for none. */lift:number;/** Pale rim at a slant. */sheen:number;/** Share of light mirrored when faced, for what is not metal. */f0:number;/** How open it is: 0 no pores to see, 1 open-pored like oak or travertine. */pores:number};
const OPEN:Record<string,number>={travertine:1,oak_floor:1,weathered_cedar:.7,rammed_earth:.6,limestone:.45,compacted_limestone:.5,fieldstone:.6,stone:.5,timber:.4,timber_light:.4,wood:.4,charcoal:.5,plaster:.25,lime_plaster:.25,cedar:.12,oiled_cedar:.12,honed_sandstone:.15,slate:.1,tile_teal:0,ivory:0,bark:1};
const m=(kind:Micro['kind'],size:number,slope:number,rough:number,f0:number,sheen=0,lift=0)=>({kind,size,slope,rough,f0,sheen,lift});
const TABLE:Record<string,Omit<Micro,'pores'>>={
 plaster:m('mineral',.0012,.22,.06,.043),lime_plaster:m('mineral',.0012,.22,.06,.043),ivory:m('mineral',.0012,.18,.05,.043),rammed_earth:m('mineral',.0022,.42,.08,.04,0,.14),
 limestone:m('mineral',.0009,.2,.1,.049),compacted_limestone:m('mineral',.003,.4,.08,.049),stone:m('mineral',.0011,.24,.09,.047),fieldstone:m('mineral',.0014,.3,.1,.047),honed_sandstone:m('mineral',.0008,.12,.06,.045),travertine:m('mineral',.0016,.2,.14,.049),slate:m('mineral',.0009,.16,.1,.05),
 timber:m('fibre',.0007,.24,.1,.042),timber_light:m('fibre',.0007,.24,.1,.042),wood:m('fibre',.0007,.24,.1,.042),cedar:m('fibre',.0009,.28,.08,.042),oiled_cedar:m('fibre',.0009,.2,.12,.046),weathered_cedar:m('fibre',.0011,.45,.06,.038),oak_floor:m('fibre',.0006,.14,.14,.046),charcoal:m('fibre',.0008,.3,.08,.044),bark:m('fibre',.003,.5,.06,.036),
 linen:m('yarn',.0004,.3,.03,.036,.22),white_linen:m('yarn',.0004,.3,.03,.036,.22),clay_cloth:m('yarn',.0004,.3,.03,.036,.22),sage_cloth:m('yarn',.0004,.3,.03,.036,.22),sand_wool:m('yarn',.0006,.45,.03,.036,.34),wool:m('yarn',.0006,.45,.03,.036,.34),wool2:m('yarn',.0006,.45,.03,.036,.34),cord:m('yarn',.0006,.45,.03,.036,.2),paper:m('yarn',.0005,.1,.03,.04,.06),
 roof_metal:m('brushed',.0009,.05,.05,.04),bronze:m('brushed',.0004,.07,.1,.04),brushed_bronze:m('brushed',.0004,.1,.12,.04),bronze_dark:m('brushed',.0004,.07,.1,.04),copper:m('brushed',.0004,.07,.1,.04),
 tile_teal:m('mineral',.0025,.03,.05,.05),
};
/** Names used by single models for the same stuff. */
export const ALSO:Record<string,string>={render:'plaster',limewash_stone:'limestone',stacked_stone:'fieldstone',boulder:'fieldstone',weathered_boulder:'fieldstone',smoked_oak:'timber',temple_roof_cedar:'cedar',temple_ceiling_cedar:'cedar',undyed_linen:'linen',textile:'linen',terracotta:'plaster',ceramic:'tile_teal',
 metal_bronze:'bronze',paving:'limestone',tactile:'limestone',roofstone:'limestone',sandstone:'honed_sandstone',rammed:'rammed_earth',felt:'wool',timber2:'timber',flagstone:'limestone'};
export const MICRO:Record<string,Micro>=Object.fromEntries(Object.entries(TABLE).map(([k,v])=>[k,{...v,pores:OPEN[k]??0}]));
for(const[k,v]of Object.entries(ALSO))MICRO[k]=MICRO[v];
export const microOf=(name:string):[Vector4,Vector4]=>{const q=MICRO[name];return q?[new Vector4(KIND[q.kind],q.size,q.slope,q.rough),new Vector4(q.lift,q.sheen,q.f0,q.pores)]:[new Vector4(0,1,0,0),new Vector4(0,0,.04,0)]};

/** Reads vFlat (metres on the surface, v along the piece) and vSpot, vSpotN (metres in the building).
 * `micro` is not called where a grain is smaller than about a pixel, so a wall across the yard costs one comparison. */
export const MICRO_GLSL=`uniform vec4 uMicro,uBuild;struct Fine{vec3 bend;float rough;float shade;};Fine mf=Fine(vec3(0.,0.,1.),0.,1.);
float mh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
// A round hole in some of the cells, its size and place its own, its rim a little uneven.
float hole(vec2 p,float share){vec2 i=floor(p),f=p-i;float k=mh(i+31.7);if(k>share)return 0.;float q=mh(i+5.1),r=.05+.27*q*q;vec2 d=f-(.36+.28*vec2(mh(i+11.3),mh(i+17.9)));d+=(vec2(mn(p*4.),mn(p*4.+19.))-.5)*r*1.5;return (1.-smoothstep(r*.35,r,length(d)))*(.5+.5*mh(i+23.));}
// Height, and how deep in a pore: grains stand up, pores go in.
vec2 grain(vec2 p){
 if(uMicro.x<1.5){float pore=max(hole(p*.31,.22),hole(p*.11+9.,.12))*smoothstep(.25,.7,mn(p*.021+3.))*uBuild.w;/* Three sizes turned against each other, or the noise shows its own grid as a knit. */return vec2(mn(mat2(.8,.6,-.6,.8)*p*.83)*.34+mn(mat2(.47,.88,-.88,.47)*p*.47+7.)*.36+mn(mat2(.95,-.31,.31,.95)*p*.19+3.)*.4-pore*1.5,pore);}
 if(uMicro.x<2.5){float pore=smoothstep(.7,.92,mn(vec2(p.x*.7,p.y*.045)+11.))*uBuild.w;return vec2(mn(vec2(p.x,p.y*.022))*.7+mn(vec2(p.x*.31,p.y*.009))*.6-pore*1.2,pore);}
 // Yarn is spun unevenly: thicker, lighter lengths of a few centimetres run along both threads.
 if(uMicro.x<3.5)return vec2(mn(p)*.6+mn(vec2(p.x*.4+p.y*.4,p.y*.4-p.x*.4)*1.9)*.5,0.);
 return vec2(mn(vec2(p.x,p.y*.012))*.9,smoothstep(.93,.98,mn(p*.11+5.)));}
void micro(inout vec3 c){
 vec2 w=fwidth(vFlat);/* The mean of both ways: a slanted wall keeps its grain. */float px=max(sqrt(w.x*w.y),max(w.x,w.y)*.4),near=uMicro.x>.5?1.-smoothstep(.45,2.2,px/uMicro.y):0.,mid=uMicro.x>.5?1.-smoothstep(1.1,4.,px/uMicro.y):0.;
 if(uBuild.x>0.&&abs(vSpotN.y)<.5*length(vSpotN)){// Rammed layers: each its own tone, coarse and a little open at the foot where the loose earth fell first.
  float along=dot(vSpot.xz,vec2(.83,.57)),y=vSpot.y/uBuild.x+(mn(vec2(along*1.3,floor(vSpot.y/uBuild.x)*3.7))-.5)*.42+(mn(vec2(along*9.,vSpot.y*6.))-.5)*.12,id=floor(y),f=y-id,far=1.-smoothstep(.18,.6,px/uBuild.x);
  float tone=mh(vec2(id,4.)),foot=1.-smoothstep(.0,.3,f),line=smoothstep(-.02,.012,f)*(1.-smoothstep(.012,.1,f))*smoothstep(.15,.75,mn(vec2(along*4.,id*5.))*.7+mn(vec2(along*19.,id*3.))*.3),stones=smoothstep(.55,.72,mn(vFlat*95.))*foot;
  c*=mix(vec3(1.),mix(vec3(.86,.83,.78),vec3(1.1,1.07,1.04),tone)*(1.-foot*.1)*(1.-line*.34)*(1.+stones*.24),far);mf.rough+=(foot*.06-.03)*far;mf.bend.y+=line*.3*far;}
 if(mid>0.){/* Counted afresh every 4096 grains: far from a model's origin the count grows past what the noise can tell apart. */vec2 p=mod(vFlat,uMicro.y*4096.)/uMicro.y,g=grain(p);mf.shade=1.-(g.y*(uMicro.x>3.5?.12:uMicro.x>1.5?.28:.34)+(.5-g.x)*.1)*mid;c*=mf.shade;mf.rough+=(.5-g.x)*uMicro.w*mid+g.y*uMicro.w*mid;
  if(near>0.){const float e=.5;mf.bend.xy-=vec2(grain(p+vec2(e,0)).x-g.x,grain(p+vec2(0,e)).x-g.x)/e*uMicro.z*near;}}
 if(uMicro.x>2.5&&uMicro.x<3.5){float t=uMicro.y*3.,vis=1.-smoothstep(.6,2.2,px/t);vec2 q=vFlat/t;float slub=mn(vec2(q.x,q.y*.03))+mn(vec2(q.x*.03,q.y)+40.)-1.;c*=1.+slub*.16*vis;mf.bend.xy+=vec2(mn(vec2(q.x+.5,q.y*.03))-mn(vec2(q.x-.5,q.y*.03)),mn(vec2(q.x*.03,q.y+.5)+40.)-mn(vec2(q.x*.03,q.y-.5)+40.))*-.22*vis;}
 mf.bend=normalize(mf.bend);}
`;
/** After three has made its material: what is mirrored when faced. Metals keep their own colour. */
export const MIRROR_GLSL='#include <lights_physical_fragment>\nmaterial.specularColor=mix(vec3(uBuild.z),diffuseColor.rgb,metalnessFactor);';
/** Fibres standing off the cloth catch the light around it when seen along the surface. */
export const SHEEN_GLSL='if(uBuild.y>0.)reflectedLight.indirectDiffuse+=irradiance*.3183*mix(vec3(1.),diffuseColor.rgb,.6)*uBuild.y*pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.);\n';
