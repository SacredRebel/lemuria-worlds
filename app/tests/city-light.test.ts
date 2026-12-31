import {describe,expect,it} from 'vitest';
import {readFileSync,readdirSync} from 'node:fs';import {join} from 'node:path';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,ShaderLib,type WebGLProgramParametersWithUniforms} from 'three';
import {cloth,clothAll,FIBRE} from '../src/worlds/city/cloth';
import {HAZE,HAZE_GLSL,LIGHT,SUN} from '../src/worlds/city/light';
import {rim} from '../src/avatar-pack/rim';
const compile=(m:MeshStandardMaterial)=>{const s={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader} as unknown as WebGLProgramParametersWithUniforms;m.onBeforeCompile(s,null as never);return s},times=(t:string,p:string)=>t.split(p).length-1;

describe('the light of the city',()=>{
 it('has a warm sun behind the first view, a cool sky, and shade that is not black',()=>{
  expect(SUN.length()).toBeCloseTo(1);expect(SUN.z).toBeLessThan(0);expect(SUN.y).toBeGreaterThan(.4);
  expect(LIGHT.sun.r).toBeGreaterThan(LIGHT.sun.b);expect(LIGHT.sky.b).toBeGreaterThan(LIGHT.sky.r);
  const lit=(LIGHT.power*SUN.y+LIGHT.fill)/LIGHT.fill;expect(lit).toBeGreaterThan(2);expect(lit).toBeLessThan(5);
 });
 it('leaves what is near alone and writes every number as a number of the shader',()=>{
  expect(HAZE.clear).toBeGreaterThan(15);expect(HAZE_GLSL).not.toMatch(/undefined|NaN/);expect(HAZE_GLSL).toContain(HAZE.clear.toFixed(5));
  const o=(way:number)=>1-Math.exp(-Math.max(way-HAZE.clear,0)*HAZE.thick);expect(o(20)).toBe(0);expect(o(60)).toBeLessThan(.15);expect(o(600)).toBeGreaterThan(.7);
 });
 it('gives dark cloth its folds over any patch, once, and only while the city is there',()=>{
  const m=new MeshStandardMaterial();m.onBeforeCompile=s=>{s.uniforms.mine={value:1}};m.customProgramCacheKey=()=>'mine';rim(m);cloth(m);const first=m.onBeforeCompile;cloth(m);rim(m);
  for(const u of['uniform float cityFibre','uniform float rimSun'])expect(times(compile(m).fragmentShader,u)).toBe(1);expect(compile(m).uniforms).toMatchObject({mine:{value:1},cityFibre:FIBRE,rimMuch:{value:1}});expect(m.customProgramCacheKey()).toContain('|cloth');m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'dyed anew';cloth(m);expect(compile(m).uniforms).toHaveProperty('cityFibre');expect(first).toBeTypeOf('function');expect(FIBRE.value).toBe(0);
 });
 it('goes over what a person wears and not over glass, cut-out hair, metal or drawings',()=>{
  const wear=new MeshStandardMaterial(),hair=new MeshStandardMaterial({alphaTest:.4}),gold=new MeshStandardMaterial({metalness:.9}),flat=new MeshBasicMaterial();clothAll(new Group().add(new Mesh(new BoxGeometry(),[wear,hair,gold,flat])));
  expect(wear.customProgramCacheKey()).toMatch(/cloth/);for(const m of[hair,gold,flat])expect(m.customProgramCacheKey()).not.toMatch(/cloth/);
 });
 it('belongs to the city alone',()=>{
  for(const w of readdirSync('src/worlds').filter(w=>w!=='city'&&!w.includes('.')))for(const f of readdirSync(join('src/worlds',w)).filter(f=>/\.tsx?$/.test(f)))expect(readFileSync(join('src/worlds',w,f),'utf8')).not.toMatch(/city\/(light|cloth)'/);
 });
});
