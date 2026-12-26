// Where a sign over a thing on the land stands on the screen: over its thing, but never up in the strip where the compass and what is said stand.
import {Vector3,type Camera,type Object3D} from 'three';
const v=new Vector3();
/** Middle of the highest sign, in pixels from the top: under a message, on a phone under the quest and a message of two lines. */
export const signTop=(width:number)=>width<=760?250:170;
/** Where people's own signs stand now: the name of a place makes room for them. */
const people=new Map<string,{x:number;y:number;t:number}>();
export function besidePeople(x:number,y:number,top:number,signs:Iterable<{x:number;y:number}>){for(const s of signs)if(Math.abs(s.x-x)<165&&Math.abs(s.y-y)<64)y=s.y-64<top?NaN:Math.min(y,s.y-64);return y}
export function personSign(o:Object3D,camera:Camera,size:{width:number;height:number}):[number,number]{const[x,y]=place(o,camera,size);people.set(o.uuid,{x,y,t:performance.now()});return[x,y]}
/** A place's sign goes over a person's; without room above it steps out of the picture. */
export function signPlace(o:Object3D,camera:Camera,size:{width:number;height:number}):[number,number]{
 const now=performance.now();for(const[k,s]of people)if(now-s.t>1500)people.delete(k);
 const[x,y]=place(o,camera,size),to=besidePeople(x,y,signTop(size.width),people.values());return Number.isNaN(to)?[-999,-999]:[x,to];
}
function place(o:Object3D,camera:Camera,size:{width:number;height:number}):[number,number]{
 v.setFromMatrixPosition(o.matrixWorld).project(camera);
 return[(v.x+1)*size.width/2,Math.max(signTop(size.width),(1-v.y)*size.height/2)];
}
