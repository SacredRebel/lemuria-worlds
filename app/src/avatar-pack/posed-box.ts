// The size of a body as it is drawn. A skinned mesh is sized from its bones, and a fresh copy's bones have not been
// placed yet (or carry a box copied from another pose): measured then, a person comes out tiny and is scaled up to a giant.
import {Box3,SkinnedMesh,type Object3D} from 'three';

export function posedBox(object:Object3D):Box3{
 object.updateMatrixWorld(true);
 object.traverse(o=>{if(o instanceof SkinnedMesh){o.skeleton.update();o.computeBoundingBox()}});
 return new Box3().setFromObject(object);
}
