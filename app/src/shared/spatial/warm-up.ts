// The first time a thing is drawn, the graphics chip builds its material and takes its pictures in, and the whole picture stands
// still for it: turning round in a new world froze it again and again. So everything is drawn once behind the loading curtain.
import type {Light,Object3D} from 'three';
/** `draw` draws `scene` the way the world always does: the same lights, shadows and glow, or other materials would be built.
 * Not on phones: everything at once in their memory is a greater risk than a short stop. */
export function warmUp(scene:Object3D,draw:()=>void,phone=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches){
 if(phone)return;const culled:Object3D[]=[],hidden:Object3D[]=[];
 // What is hidden until somebody comes near belongs to it too; but no light that is out, for that changes every material.
 const all=(o:Object3D):boolean=>{let lit=Boolean((o as Light).isLight);for(const c of o.children)lit=all(c)||lit;if(!lit&&!o.visible){o.visible=true;hidden.push(o)}if(o.frustumCulled){o.frustumCulled=false;culled.push(o)}return lit};
 all(scene);try{draw()}finally{for(const o of culled)o.frustumCulled=true;for(const o of hidden)o.visible=false}
}
