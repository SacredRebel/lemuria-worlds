import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {PlaceDoors} from '../src/game/PlaceDoors';
import type {ResidenceInteraction} from '../src/worlds/residences/residence-walk';

let frame:(_:unknown,dt:number)=>void;
vi.mock('@react-three/fiber',()=>({useFrame:(fn:typeof frame)=>{frame=fn}}));

it('shows a remote door opening and shutting between sparse frames while the local player stands still',()=>{
 const remote={level:0,x:0,z:9};
 const ix={levels:[],doors:[{name:'hall',position:[0,0,0],normal:[0,1],width:1,height:2,level:0,interaction:'enter'}]} as unknown as ResidenceInteraction;
 vi.stubGlobal('window',{});
 try{
  renderToStaticMarkup(createElement(PlaceDoors,{ix,traveller:()=>({level:0,x:0,z:9}),others:()=>[remote]}));
  const sample=(z:number)=>{remote.z=z;frame(null,1);return window.__lemuriaDoors?.hall};
  expect([sample(5),sample(1),sample(-1),sample(-5)]).toEqual([0,1,1,0]);
 }finally{vi.unstubAllGlobals()}
});
