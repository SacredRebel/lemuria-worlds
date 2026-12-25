// Where a sign over a thing on the land stands on the screen: over its thing, but never up in the strip where the compass and what is said stand.
import {Vector3,type Camera,type Object3D} from 'three';
const v=new Vector3();
/** Middle of the highest sign, in pixels from the top: under a message, on a phone under the quest and a message of two lines. */
export const signTop=(width:number)=>width<=760?250:170;
export function signPlace(o:Object3D,camera:Camera,size:{width:number;height:number}):[number,number]{
 v.setFromMatrixPosition(o.matrixWorld).project(camera);
 return[(v.x+1)*size.width/2,Math.max(signTop(size.width),(1-v.y)*size.height/2)];
}
