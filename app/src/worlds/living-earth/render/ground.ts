// The land's surface on High and Ultra: grass, soil, rock and trodden gravel from the material library, joined by height so
// stones stand out of soil and grass thins between them. Far away only its average colour is left, so nothing shimmers.
import {MeshStandardMaterial} from 'three';
import type {Air} from '../air';
import {DEEP_REACH,DEPTH_GLSL,deepOf} from './depth';
import {LAYERS,LIBRARY_GLSL,METRES,matte,type Library} from './library';
import {LAMP_GLSL,WAYS_GLSL,type Paint} from './ways-paint';
export function groundSurface(air:Air,lib:Library,noise:string,grass:string,paint:Paint){
 const fine=lib.size>512,m=new MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0}),n=(k:typeof LAYERS[number])=>LAYERS.indexOf(k)+'.';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uGreen:air.green,uBloom:air.bloom,uWet:air.wet,uColour:{value:lib.colour},uRelief:{value:lib.relief},uDeep:{value:deepOf('limestone')}},paint.uniforms);
  s.vertexShader='attribute vec3 cover;attribute vec3 hard;varying vec3 vWorld,vCover,vUpN,vHard;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCover=cover;vHard=hard;vUpN=normal;vWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vWorld,vCover,vUpN,vHard;\n'+noise+grass+LIBRARY_GLSL+DEPTH_GLSL+WAYS_GLSL+LAMP_GLSL+`Surf gs;float wetHere,away;// Rain, and the bank that the pond keeps wet
// Two lays of one tile, turned and sized apart and joined by slow noise: the eye finds no grid.
// Where the noise is sure of one of them, only that one is read.
float relief;Surf twice(vec2 p,float metres,float layer,float k){vec2 a=p/metres,b=mat2(.809,.588,-.588,.809)*p/(metres*1.37)+.37,ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);if(k<.3||away>45.)return surf(a,layer,ax,ay,relief);Surf t=surf(b,layer,bx,by,relief);t.bend.xy=mat2(.809,-.588,.588,.809)*t.bend.xy;if(k>.7&&away<28.)return t;Surf s=surf(a,layer,ax,ay,relief);float w=smoothstep(.42,.58,k+(t.high-s.high)*.1)*(1.-smoothstep(28.,45.,away));return Surf(mix(s.tint,t.tint,w),mix(s.high,t.high,w),normalize(mix(s.bend,t.bend,w)),mix(s.rough,t.rough,w),mix(s.open,t.open,w));}
void lay(inout float best,inout vec4 w,int i,float share,float high){w[i]=share<=.02?0.:share+high*.55*min(1.,share*5.);best=max(best,w[i]);}
`+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
 {away=length(vWorld-cameraPosition);wetHere=max(uWet,smoothstep(1.3,1.6,vCover.y)*.85);vec2 p=mod(vWorld.xz,2048.);float broad=gn(p*.045),mid=gn(p*.35),join=gn(p*.21+3.),near=1.-smoothstep(45.,150.,away);
 vec3 grass=grassAt(vCover.y+(broad-.5)*.9);float f=abs(vCover.z)*uBloom;if(f>.004)f*=smoothstep(.35,.75,gn(p*.9)*.6+mid*.4+.1);grass=mix(grass,vCover.z>0.?vec3(.52,.2,.03):vec3(.15,.12,.3),clamp(f*.5,0.,.5));
 // Thin, dry and bare places, a few metres wide, that no elevation grid can hold.
 float bare=smoothstep(.62,.86,gn(p*.17+9.)*.65+gn(p*.8)*.35)*(1.-clamp(vCover.y,0.,1.)*.75),rock=clamp(vHard.x*1.25+smoothstep(.2,.42,1.-vUpN.y)*.7,0.,1.),grit=clamp(vHard.y*(1.25+.5*(mid-.5)),0.,1.);
 // Roads and paths: the edge frays by a hand's breadth, and the ground beside it is worn. Tracks are two wheel ruts with grass between.
 vec4 way=waysAt(vWorld.xz);float fray=(gn(p*1.3)-.5)*.42+(gn(p*5.1)-.5)*.2*near,walk=1.-smoothstep(-.22,.16,way.x+fray),road=1.-smoothstep(-.3,.25,way.y+fray*1.5),rut=(1.-smoothstep(.2,.52,abs(way.z+.72)+fray*.7))*step(way.z,1.),worn=max(max(1.-smoothstep(0.,.9,way.x+fray),1.-smoothstep(0.,1.3,way.y+fray)),(1.-smoothstep(-.2,.5,way.z+fray))*.55);
 // Dry drainage lines: cobbles and gravel in the bed, bare silt on the banks.
 float creek=1.-smoothstep(-.5,.45,way.w+fray*2.),bank=1.-smoothstep(0.,1.7,way.w+fray*3.);
 float laid=max(walk,max(road,rut*.85));worn=max(worn,bank*.8);bare=max(bare,worn);rock=max(rock*(1.-laid),creek*(.35+.5*smoothstep(.4,.62,gn(p*.9+31.)))*(1.-laid));grit=max(max(grit,laid),creek*.75);
 // Only their colour is wanted, so only their colour is read.
 ${fine?`{Surf m=surf(p/23.,${n('grass')},dFdx(p/23.),dFdy(p/23.),0.),m2=surf(p.yx/97.,${n('grass')},dFdx(p.yx/97.),dFdy(p.yx/97.),0.);float v=dot(m.tint,vec3(.333))*dot(m2.tint,vec3(.333));grass=mix(grass,vec3(.3,.235,.115),clamp((1.-v)*.9*(1.-uGreen*.45),0.,.5))*mix(1.,v,.65);}`:''}
 // Past the single blades, standing grass hides the soil: clumps with dark feet and dry tops, so nothing looks painted from above.
 float stand=smoothstep(6.,24.,away)*smoothstep(.35,.8,vCover.x);${fine?'':'if(false)'}if(stand>.001){float tuft=gn(p*2.1)*.55+gn(p*5.3)*.45,dryTop=smoothstep(.45,.75,gn(p*.55+17.)*.6+tuft*.4)*(1.-clamp(vCover.y,0.,1.)*.6);vec3 deep=grassAt(vCover.y+.25)*.62;grass=mix(grass,mix(deep,grassAt(vCover.y)*1.08,smoothstep(.3,.68,mix(.5,tuft,1.-smoothstep(60.,170.,away)))),stand*.72);grass=mix(grass,vec3(.36,.285,.14),dryTop*stand*.26);/* Blades stand in each other's shade; flat ground does not. */grass*=mix(1.,.44+.34*tuft,stand);bare*=1.-stand*.8;}grass*=vec3(.97,1.04,.86);
 float g=clamp(vCover.x*(1.-bare*.7),0.,1.)*(1.-rock*.85)*(1.-grit*.8)*(1.-laid)*(1.-creek*.8),bed=max(0.,1.-g-rock-grit),fall=${fine?'min(bed,clamp(vHard.z*(1.1+.7*(join-.5)),0.,1.))':'0.'},soil=bed-fall;
 vec3 fixedC=vCover.x<.995?diffuseColor.rgb/max(1.-vCover.x,.02):vec3(.35,.23,.11),earth=mix(vec3(.165,.13,.088),fixedC*.62,.62);
 vec3 gravel=mix(vec3(.235,.213,.172),vec3(.082,.08,.076)*(.9+.2*broad),road)*mix(vec3(1.),vec3(1.12,1.02,.86),walk);
 // Streets of the settlement: sawn limestone with sunk joints, warmer where feet and rain have worn it.
 float paved=walk>.01?walk*pavedAt(vWorld.xz,gn(p*.9+41.)):0.;gravel=mix(gravel,vec3(.33,.285,.205)*(.86+.28*mid),paved);
 relief=1.-smoothstep(${fine?'110.,150.':'20.,42.'},away);if(away<150.){vec3 dead=vec3(.105,.066,.036);Surf none=Surf(vec3(1.),0.,vec3(0.,0.,1.),0.,.86),a=none;/* A layer that hardly shows is not read. */if(g>.02)a=twice(p,${METRES.grass.toFixed(2)},${n('grass')},join);Surf b=a,c=none,d=none,e=none;if(soil>${fine?'.02':'.1'})b=twice(p,${METRES.soil.toFixed(2)},${n('soil')},join);if(rock>.02)c=twice(p,${METRES.rock.toFixed(2)},${n('rock')},join);if(grit>.02)d=twice(p,${METRES.gravel.toFixed(2)},${n('gravel')},join);
  if(paved>.02){vec2 q=p/${(METRES.ashlar*.8).toFixed(2)},qx=dFdx(q),qy=dFdy(q);/* p.x and p.y run along the ground's x and z. */if(uDeep>0.&&away<${DEEP_REACH[1].toFixed(1)}){vec3 V=(cameraPosition-vWorld)/away,L=vec3(0.);
#if NUM_DIR_LIGHTS > 0
L=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
#endif
q=sink(q,${n('ashlar')},qx,qy,V.xzy,L.xzy,uDeep/${(METRES.ashlar*.8).toFixed(2)}*paved*(1.-smoothstep(${DEEP_REACH[0].toFixed(1)},${DEEP_REACH[1].toFixed(1)},away)));}Surf s=surf(q,${n('ashlar')},qx,qy,relief);s.bend.xy*=1.9;s.tint=mix(vec3(1.),s.tint,1.35);d=Surf(mix(d.tint,s.tint,paved),mix(d.high,s.high,paved),normalize(mix(d.bend,s.bend,paved)),mix(d.rough,s.rough-.12,paved),mix(d.open,s.open,paved));}
  if(fall>.02)e=twice(p,${METRES.litter.toFixed(2)},${n('litter')},join);
  vec4 w=vec4(0.);float we=0.;float best=0.;lay(best,w,0,g,a.high);lay(best,w,1,soil,b.high);lay(best,w,2,rock,c.high);lay(best,w,3,grit,d.high);if(fall>.02)we=fall+e.high*.55*min(1.,fall*5.);best=max(best,we);w=max(w-best+.16,0.);we=max(we-best+.16,0.)*step(.02,fall);{float all=dot(w,vec4(1.))+we;w/=all;we/=all;}
  vec3 near3=grass*a.tint*w.x+earth*b.tint*w.y+vec3(.17,.155,.115)*c.tint*w.z+gravel*d.tint*w.w+dead*e.tint*we,far3=grass*g+earth*soil+vec3(.17,.155,.115)*rock+gravel*grit+dead*fall;far3/=max(g+bed+rock+grit,.01);
  diffuseColor.rgb=mix(far3,near3,near);gs.rough=mix(0.,dot(w,vec4(a.rough,b.rough,c.rough,d.rough))+we*e.rough,near);gs.open=mix(.86,dot(w,vec4(a.open,b.open,c.open,d.open))+we*e.open,near);gs.bend=normalize(mix(vec3(0.,0.,1.),a.bend*w.x+b.bend*w.y+c.bend*w.z+d.bend*w.w+e.bend*we,near));
 }else{diffuseColor.rgb=(grass*g+earth*soil+vec3(.17,.155,.115)*rock+gravel*grit+vec3(.105,.066,.036)*fall)/max(g+bed+rock+grit,.01);gs.rough=0.;gs.open=.86;gs.bend=vec3(0.,0.,1.);}
 diffuseColor.rgb*=(.78+.26*mid+.2*broad)*(1.-.38*wetHere);}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gs.rough*.5-wetHere*(.35+.3*vHard.y),.18,1.);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 wn=normalize(vUpN);normal=normalize((viewMatrix*vec4(normalize(wn*gs.bend.z+vec3(1.,0.,0.)*gs.bend.x+vec3(0.,0.,1.)*gs.bend.y),0.)).xyz);}')
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=gs.open;reflectedLight.indirectSpecular*=gs.open*.6;reflectedLight.directDiffuse*=mix(1.,gs.open,.5)*sunk;reflectedLight.directDiffuse+=diffuseColor.rgb*lampsAt(vWorld,normalize(vUpN))*1.1;');
  if(!fine)s.fragmentShader=matte(s.fragmentShader)};
 m.customProgramCacheKey=()=>'earth-ground-real'+(fine?'-fine':'');return m;
}
