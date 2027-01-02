// The numbers and the shader text behind how building materials answer light (render/response.ts, library.ts, fur.ts).
import {describe,expect,it} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshStandardMaterial,ShaderLib,Texture} from 'three';
import {BRASS,BRONZE,COPPER,f0Of,GOLD,patchAt,RESPONSE,responseOf,responseUniforms} from '../src/worlds/living-earth/render/response';
import {finishBuilding,LAYERS,MADE,METRES,type Library} from '../src/worlds/living-earth/render/library';
import {shells,SHELLS} from '../src/worlds/living-earth/render/fur';
import {glassLook} from '../src/worlds/living-earth/render/wear';
import type {Sun} from '../src/worlds/living-earth/render/Daylight';

const lib=(size:number)=>({colour:new Texture(),relief:new Texture(),size}) as Library;
const finished=(name:string,size=512,more:Partial<MeshStandardMaterial>={})=>{const m=Object.assign(new MeshStandardMaterial({metalness:.6}),{name},more),mesh=new Mesh(new BoxGeometry(),m),g=new Group();g.add(mesh);const undo=finishBuilding(g,lib(size),null,{} as Sun);return{m,mesh,to:mesh.material as MeshStandardMaterial,undo}};
const text=(m:MeshStandardMaterial)=>{const s={uniforms:{} as Record<string,{value:unknown}>,vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};m.onBeforeCompile(s as never,null as never);return s};

describe('material response',()=>{
 it('mirrors as its index of refraction says',()=>{expect(f0Of(1.5)).toBeCloseTo(.04,6);expect(f0Of(1.52)).toBeCloseTo(.0426,4);for(const r of Object.values(RESPONSE)){expect(f0Of(r.ior)).toBeGreaterThan(.02);expect(f0Of(r.ior)).toBeLessThan(.08)}});
 it('knows metal from what is not: coated steel, glaze and clay are not',()=>{expect(Object.entries(RESPONSE).filter(([,r])=>r.metal).map(([k])=>k).sort()).toEqual(['brass','bronze','brushed_bronze','copper','gold']);expect(responseUniforms(responseOf('roof_metal')).uMetal.value.w).toBe(0);
  for(const c of[COPPER,BRASS,GOLD,BRONZE]){expect(Math.max(...c)).toBeLessThanOrEqual(1);expect(c[0]).toBeGreaterThan(c[1]);expect(c[1]).toBeGreaterThan(c[2])}BRONZE.forEach((v,i)=>expect(v).toBeCloseTo(COPPER[i]*.75+BRASS[i]*.25,3))});
 it('leaves no patch on metal that has none, and more the older it is',()=>{expect(patchAt(1)).toBeGreaterThan(1.5);expect(patchAt(.9)).toBeGreaterThan(patchAt(.6))});
 it('has an answer for every name it lists, and lays each one on',()=>{for(const k of Object.keys(RESPONSE))expect(Object.keys(MADE),k).toContain(k)});
 it('keeps walls, wood and roofs at like sharpness: 140 to 650 texels a metre at 512',()=>{for(const k of['plaster','limestone','fieldstone','travertine','timber','cedar','oak_floor','roof_metal','rammed_earth','bronze','lime_plaster','stone']){const[layer,scale]=MADE[k],d=512/(METRES[layer]*scale);expect(d,k).toBeGreaterThan(140);expect(d,k).toBeLessThan(650);expect(LAYERS).toContain(layer)}});
 it('patches the light of both sizes of library, and one shader serves every worn material',()=>{const a=finished('bronze'),b=finished('limestone'),c=finished('bronze',1024),t=text(a.to);
  expect(a.to.customProgramCacheKey()).toBe(b.to.customProgramCacheKey());expect(text(b.to).fragmentShader).toBe(t.fragmentShader);expect(t.uniforms.uMetal).toBeDefined();
  for(const f of[t.fragmentShader,text(c.to).fragmentShader]){expect(f).toContain('fuzzSun +=');expect(f).toContain('drawnGlint( directLight.direction');expect(f).toContain('float metalnessFactor=0.');expect(f).not.toContain('#include <lights_physical_pars_fragment>')}
  // Metal keeps its glint however rough it is.
  expect(t.fragmentShader).toContain('material.roughness < .62 || material.specularColor.g > .2');a.undo();expect(a.mesh.material).toBe(a.m)});
 it('makes metal with its own pictures whole, and coated steel none, and gives both back',()=>{const map=new Texture(),a=finished('brushed_bronze',512,{map}),b=finished('roof_metal',512,{map});expect(a.to.metalness).toBe(1);expect(b.to.metalness).toBe(0);expect(a.to.map).toBe(map);a.undo();expect(a.mesh.material).toBe(a.m);expect(a.m.metalness).toBe(.6)});
 it('never lets a pane send back more light than reaches it',()=>{const f=text(glassLook(new MeshStandardMaterial())).fragmentShader;expect(f).toContain('F=2.*one/(1.+one)');expect(f).not.toContain('*1.8');for(let R=.0426;R<=1;R+=.01)expect(2*R/(1+R)).toBeLessThanOrEqual(1+1e-9)});
 it('grows a coat skin by skin from one body',()=>{const g=new BoxGeometry(),s=shells(g);expect(s.getAttribute('position').count).toBe(24*SHELLS);expect(s.getIndex()!.count).toBe(36*SHELLS);const h=s.getAttribute('shell');expect(h.getX(0)).toBeCloseTo(1/SHELLS);expect(h.getX(h.count-1)).toBe(1);expect(s.getIndex()!.getX(36*SHELLS-1)).toBeLessThan(24*SHELLS)});
});
