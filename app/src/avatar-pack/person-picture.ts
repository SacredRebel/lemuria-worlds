// The small face and the standing picture of one of Lemuria's people, drawn once a visit from the very body that walks in
// the world, so a list, a talk and the land always show the same person. Asked for only when somebody looks.
import {DirectionalLight,HemisphereLight,PerspectiveCamera,Scene,Vector3,WebGLRenderer} from 'three';
import type {PersonLook} from './people';
export type Pictures={face:string;figure:string};
const drawn=new Map<string,Pictures|null>(),asked=new Set<string>(),listeners=new Set<()=>void>();let line:Promise<void>=Promise.resolve();
const keyOf=(l:PersonLook)=>JSON.stringify(l);
/** undefined: not drawn yet. null: this body could not load here. */
export const picturesOf=(look:PersonLook)=>drawn.get(keyOf(look));
export const watchPictures=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
export function askPictures(looks:readonly PersonLook[]){for(const l of looks){const k=keyOf(l);if(asked.has(k))continue;asked.add(k);
 // one after another: drawing eight people at once would hold up the menu
 line=line.then(()=>draw(l)).then(p=>{drawn.set(k,p)},e=>{console.warn('A picture of a person could not be drawn.',e);drawn.set(k,null)}).then(()=>listeners.forEach(f=>f()))}}
async function draw(look:PersonLook):Promise<Pictures>{
 const {PersonBody}=await import('./person-body'),who=await PersonBody.make(look,false,['idle']);let gl:WebGLRenderer|null=null;
 try{
  gl=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});const scene=new Scene(),camera=new PerspectiveCamera(24,1,.1,20),sun=new DirectionalLight('#fff1d8',2.6);
  sun.position.set(-1.5,2.6,3);scene.add(sun,new HemisphereLight('#dcecf5','#6f6350',1.5),who.group);who.setDetail('mid');who.group.traverse(o=>{o.frustumCulled=false});who.update(.1,{speed:0,planted:false});who.group.updateMatrixWorld(true);
  const at=new Vector3();who.group.getObjectByName('Head')?.getWorldPosition(at);const head=at.y||look.height*.9,x=at.x,z=at.z,screen=gl;
  const shot=(w:number,h:number,y:number,tall:number)=>{screen.setSize(w,h,false);camera.aspect=w/h;const far=tall/2/Math.tan(camera.fov*Math.PI/360);camera.position.set(x+far*.16,y,z+far);camera.lookAt(x,y,z);camera.updateProjectionMatrix();screen.render(scene,camera);
   return new Promise<string>((ok,no)=>screen.domElement.toBlob(b=>b?ok(URL.createObjectURL(b)):no(Error('No picture')),'image/webp',.9))};
  return{face:await shot(192,192,head+.07,.42),figure:await shot(360,720,look.height/2,look.height*1.08)};
 }finally{who.dispose();gl?.dispose();gl?.forceContextLoss()}
}
