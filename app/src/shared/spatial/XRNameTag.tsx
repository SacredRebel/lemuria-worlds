// A traveller's name over their head, inside a headset. On a screen the page draws names itself; a page's text is not
// shown in an immersive session, so there this takes its place. It draws nothing outside one.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {CanvasTexture,SRGBColorSpace,type Sprite} from 'three';

export function XRNameTag({name}:{name:string}){
 const {gl}=useThree(),sprite=useRef<Sprite>(null);
 const map=useMemo(()=>{const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');
  if(g){g.font='600 46px system-ui, sans-serif';let t=name;while(t.length>2&&g.measureText(t).width>440)t=t.slice(0,-2)+'…';const w=Math.min(500,g.measureText(t).width+56);g.fillStyle='rgba(10,34,30,.84)';g.beginPath();g.roundRect(256-w/2,8,w,80,40);g.fill();g.fillStyle='#f7f0df';g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,50)}
  const m=new CanvasTexture(c);m.colorSpace=SRGBColorSpace;return m},[name]);
 useEffect(()=>()=>map.dispose(),[map]);
 useFrame(()=>{if(sprite.current)sprite.current.visible=gl.xr.isPresenting});
 return<sprite ref={sprite} name="xr-name" visible={false} scale={[1.1,.206,1]}><spriteMaterial map={map} transparent depthWrite={false} fog={false} toneMapped={false}/></sprite>;
}
