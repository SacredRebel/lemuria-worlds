// The moves of the body from before the kit (HumanModel.tsx), for a player who chose "As this world was made". Nobody else loads them.
import type {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {personOf} from './people';
import {dressOwn} from './own-moves';
import {pilotClipsFor} from './person-clips';
type Worn={gltf:GLTF;stockId?:string;own?:string};
/** This body came without a walk of its own, because the kit moves it. */
export const isOnKit=(m:Worn)=>!!(m.own||personOf(m.stockId))&&!m.gltf.animations.some(c=>/walk/i.test(c.name));
const asked=new WeakMap<GLTF,Promise<void>>();
/** Gives this body the clips it walked with before. */
export function ownClips(m:Worn):Promise<void>{
 let p=asked.get(m.gltf);if(!p){p=(async()=>{const person=personOf(m.stockId);if(person)m.gltf.animations.push(...await pilotClipsFor(m.gltf.scene,person.sex));else await dressOwn(m.gltf,true)})();p.catch(()=>asked.delete(m.gltf));asked.set(m.gltf,p)}
 return p;
}
