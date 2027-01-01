import {describe,expect,it} from 'vitest';
import {ShaderMaterial,Mesh} from 'three';
import {buildTideDoor} from '../src/worlds/skysea/door';

describe('L84 native tide-door visual response',()=>{
 it('keeps the two-mesh door and a stable proximity response at 30/60/120 Hz',()=>{
  const values=[30,60,120].map(rate=>{
   const d=buildTideDoor();
   try{
    expect(d.root.children).toHaveLength(2);
    const skin=d.root.children.find(c=>c instanceof Mesh&&c.material instanceof ShaderMaterial) as Mesh;
    const m=skin.material as ShaderMaterial;
    d.tick(0,1);
    for(let i=1;i<=rate;i++)d.tick(i/rate,1);
    const value=m.uniforms.uNear.value;
    d.tick(2,NaN);
    expect(m.uniforms.uNear.value).toBe(value);
    expect(m.fragmentShader).toContain('1.-smoothstep(.95,1.,r)');
    expect(m.fragmentShader).toContain('.0204+.9796');
    return value as number;
   }finally{d.dispose();}
  });
  expect(Math.max(...values)-Math.min(...values)).toBeLessThan(1e-12);
 });
});
