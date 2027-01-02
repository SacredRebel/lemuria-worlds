// Fetches the stored light of one building (scripts/assets/build-room-light.mjs) and hands it over as two small 3D textures.
import {useEffect,useState} from 'react';
import {Data3DTexture,LinearFilter,RGBAFormat,Vector3} from 'three';
import type {Rooms} from './library';

/** Reads a .light file. Returns null for anything that is not one, such as the page a server sends in place of a missing file. */
export function readRooms(b:ArrayBuffer):Rooms|null{
 if(b.byteLength<44)return null;const v=new DataView(b),mark=String.fromCharCode(...new Uint8Array(b,0,4));if(mark!=='LMR2'&&mark!=='LMR1')return null;
 const n=[4,6,8].map(o=>v.getUint16(o,true)),count=n[0]*n[1]*n[2],f=(o:number)=>v.getFloat32(o,true);if(!count||b.byteLength!==36+count*8)return null;
 const from=new Uint8Array(b,36),sky=new Uint8Array(count*4),bounce=new Uint8Array(count*4);for(let i=0;i<count;i++){sky.set(from.subarray(i*8,i*8+4),i*4);bounce.set(from.subarray(i*8+4,i*8+8),i*4);/* The first format had no lamps and wrote 255 there. */if(mark==='LMR1')bounce[i*4+3]=0}
 const picture=(d:Uint8Array)=>{const t=new Data3DTexture(d as BufferSource&Uint8Array,n[0],n[1],n[2]);t.format=RGBAFormat;t.minFilter=t.magFilter=LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t};
 return{sky:picture(sky),bounce:picture(bounce),min:new Vector3(f(12),f(16),f(20)),size:new Vector3(f(24),f(28),f(32))};
}
/** Null while it loads and when a building has none: its rooms are then lit like the open air. */
export function useRooms(model:string,on:boolean):Rooms|null{
 const[r,set]=useState<Rooms|null>(null);
 useEffect(()=>{if(!on)return;let live=true,own:Rooms|null=null;
  fetch(model.replace(/\.glb$/,'.light')).then(q=>q.ok?q.arrayBuffer():null).then(b=>{if(!b||!live)return;own=readRooms(b);set(own)}).catch(()=>undefined);
  return()=>{live=false;set(null);own?.sky.dispose();own?.bounce.dispose()}},[model,on]);
 return r;
}
