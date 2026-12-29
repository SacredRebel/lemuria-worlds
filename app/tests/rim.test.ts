import {describe,expect,it,vi} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';import {join} from 'node:path';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,ShaderLib,type WebGLProgramParametersWithUniforms} from 'three';
import {dressPerson} from '../src/avatar-pack/human-materials';
import {rim,rimAll,withRim} from '../src/avatar-pack/rim';

const compile=(m:MeshStandardMaterial)=>{const s={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader} as unknown as WebGLProgramParametersWithUniforms;m.onBeforeCompile(s,null as never);return s};
const times=(text:string,part:string)=>text.split(part).length-1;

describe('rim light',()=>{
 it('finds its four places in the light model of this three.js',()=>{
  const warn=vi.spyOn(console,'warn').mockImplementation(()=>{}),f=withRim(ShaderLib.standard.fragmentShader);expect(warn).not.toHaveBeenCalled();
  for(const part of['uniform float rimSun','rimEdge = smoothstep','directLight.color * rimSun','irradiance * rimSky'])expect(times(f,part)).toBe(1);
  expect(withRim('void main(){}')).toBe('void main(){}');expect(warn).toHaveBeenCalledTimes(1);warn.mockRestore();
 });
 it('goes over a patch that is already there, once, and tells the two programs apart',()=>{
  const m=new MeshStandardMaterial(),plain=m.customProgramCacheKey();m.onBeforeCompile=s=>{s.uniforms.mine={value:1};s.fragmentShader='// mine\n'+s.fragmentShader};m.customProgramCacheKey=()=>'mine';
  rim(m);const first=m.onBeforeCompile;rim(m);expect(m.onBeforeCompile).toBe(first);expect(m.customProgramCacheKey()).toBe('mine|rim');expect(rim(new MeshStandardMaterial()).customProgramCacheKey()).not.toBe(plain);
  const s=compile(m);expect(s.uniforms).toMatchObject({mine:{value:1},rimMuch:{value:1}});expect(s.fragmentShader.startsWith('// mine')).toBe(true);expect(times(s.fragmentShader,'uniform float rimSun')).toBe(1);
 });
 it('comes back when somebody patches the material anew, as the dye does',()=>{
  const m=rim(new MeshStandardMaterial());m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'dye';rim(m);expect(m.customProgramCacheKey()).toBe('dye|rim');
 });
 it('leaves the eyes of people alone and holds back on cards of hair',()=>{
  const g=new Group();for(const part of['body','eyes','hair']){const m=new MeshStandardMaterial();m.name=part;m.userData={part,mean:{}};g.add(new Mesh(new BoxGeometry(),m))}
  const much=Object.fromEntries(dressPerson(g).materials.map(m=>[m.name,compile(m).uniforms.rimMuch?.value]));expect(much.body).toBe(1);expect(much.eyes).toBeUndefined();expect(much.hair).toBeLessThan(1);
 });
 it('takes any figure of standard materials and nothing else',()=>{
  const a=new MeshStandardMaterial(),b=new MeshBasicMaterial(),was=b.customProgramCacheKey(),g=new Group().add(new Mesh(new BoxGeometry(),[a,b]));rimAll(g);expect(a.customProgramCacheKey()).toMatch(/\|rim$/);expect(b.customProgramCacheKey()).toBe(was);
 });
 it('stays out of the worlds that Mark made',()=>{
  for(const w of['lyra','skysea','infinite-dream'])for(const f of readdirSync(join('src/worlds',w)).filter(f=>/\.tsx?$/.test(f)))expect(readFileSync(join('src/worlds',w,f),'utf8')).not.toMatch(/avatar-pack\/(rim|human-materials|person-body|KitHuman|Character)'/);
 });
});
