// The model on the table: ground, drainage lines, water, buildings, district markers and the scale bar. Drawn in metres
// inside one scaled group, the same on a screen, on a real table in AR and in VR.
import {sizedPictures} from '../../game/pictures';
import {Component,Suspense,useEffect,useMemo,type ReactNode} from 'react';
import {useGLTF} from '@react-three/drei';
import {BufferAttribute,BufferGeometry,DoubleSide,Shape,ShapeGeometry,type Group} from 'three';
import {modelUrl,type Ground,type Placed} from '../living-earth/terrain';
import {barLength,relief,within,WHOLE,type Focus,type Item,type Relief} from './masterplan';

/** One building that fails to load stays a plain block. */
class Quiet extends Component<{fallback:ReactNode;children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?this.props.fallback:this.props.children}}
/** At most this many real building models at once; the rest are blocks. Each far model is one or two draws. */
const MODELS=26;

export function useRelief(ground:Ground,focus:Focus,ready:boolean):{relief:Relief;geometry:BufferGeometry}{
 const made=useMemo(()=>{const r=relief(ground,focus),g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(r.position,3));g.setAttribute('color',new BufferAttribute(r.colour,3));g.setAttribute('uv',new BufferAttribute(r.uv,2));g.setIndex(new BufferAttribute(r.index,1));g.computeVertexNormals();return{relief:r,geometry:g}},[ground,focus,ready]);// eslint-disable-line react-hooks/exhaustive-deps -- `ready` says the detailed land has arrived in `ground`
 useEffect(()=>()=>made.geometry.dispose(),[made]);return made;
}
function Block({i}:{i:Item}){return<mesh position={[0,i.h/2,0]}><boxGeometry args={[i.w,i.h,i.d]}/><meshLambertMaterial color="#e2d6bd"/></mesh>}
function Far({at}:{at:Placed}){const g=useGLTF(modelUrl(at,true),true,true,sizedPictures) as unknown as {scene:Group},o=useMemo(()=>g.scene.clone(true),[g]);return<primitive object={o} dispose={null}/>}

export function TableModel({ground,focus,made,list,selected,hover}:{ground:Ground;focus:Focus;made:{relief:Relief;geometry:BufferGeometry};list:readonly Item[];selected:string|null;hover:string|null}){
 const {floor}=made.relief,whole=focus.id===WHOLE,w=ground.world,size=Math.max(focus.w,focus.d),bar=barLength(focus),lift=size*.0012;
 const buildings=useMemo(()=>new Map(w.buildings.map(b=>[b.id,b])),[w]);
 const lines=useMemo(()=>{const p:number[]=[],y=(x:number,z:number)=>(whole?ground.far(x,z):ground.height(x,z))-floor+lift;
  for(const c of w.channels)for(let i=0;i+3<c.length;i+=2){const a={x:c[i],z:c[i+1]},b={x:c[i+2],z:c[i+3]};if(within(focus,a)&&within(focus,b))p.push(a.x-focus.x,y(a.x,a.z),a.z-focus.z,b.x-focus.x,y(b.x,b.z),b.z-focus.z)}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));return g},[ground,w,focus,floor,lift,whole,made]);// eslint-disable-line react-hooks/exhaustive-deps -- `made` changes when the detailed ground arrives
 useEffect(()=>()=>lines.dispose(),[lines]);
 const ponds=useMemo(()=>(w.waters??[]).flatMap(q=>{const s=new Shape();for(let i=0;i<q.ring.length;i+=2){if(!within(focus,{x:q.ring[i],z:q.ring[i+1]}))return[];const x=q.ring[i]-focus.x,z=-(q.ring[i+1]-focus.z);if(i)s.lineTo(x,z);else s.moveTo(x,z)}return[{level:q.level,g:new ShapeGeometry(s)}]}),[w,focus]);
 useEffect(()=>()=>ponds.forEach(p=>p.g.dispose()),[ponds]);
 return<>
  <mesh geometry={made.geometry} name="table-ground"><meshLambertMaterial vertexColors/></mesh>
  <lineSegments geometry={lines}><lineBasicMaterial color="#9fc6d3" transparent opacity={.75}/></lineSegments>
  {ponds.map((p,i)=><mesh key={i} geometry={p.g} position={[0,p.level-floor+lift,0]} rotation={[-Math.PI/2,0,0]}><meshLambertMaterial color="#5a9db0" side={DoubleSide}/></mesh>)}
  {list.map((i,n)=>{
   const on=i.id===selected||i.id===hover,at=buildings.get(i.id);
   return<group key={i.id} position={[i.x-focus.x,i.pad-floor,i.z-focus.z]} rotation={[0,i.yaw,0]}>
    {i.kind==='district'?<><mesh position={[0,i.h/2,0]}><cylinderGeometry args={[size*.0011,size*.0011,i.h,6]}/><meshBasicMaterial color="#f2dfae"/></mesh><mesh position={[0,i.h,0]}><sphereGeometry args={[size*(on?.0085:.006),16,12]}/><meshLambertMaterial color={on?'#7fe0cd':'#e3b85c'} emissive={on?'#2a6d60':'#5a3f0c'}/></mesh></>
     :at&&n<MODELS?<Quiet fallback={<Block i={i}/>}><Suspense fallback={<Block i={i}/>}><Far at={at}/></Suspense></Quiet>:<Block i={i}/>}
    {on&&i.kind==='building'&&<mesh position={[0,size*.003,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[Math.hypot(i.w,i.d)/2+size*.004,Math.hypot(i.w,i.d)/2+size*.009,48]}/><meshBasicMaterial color={i.id===selected?'#ffd873':'#7fe0cd'} side={DoubleSide} depthTest={false}/></mesh>}
   </group>})}
  {/* Scale bar along the front edge: gold and pale halves of a round length. */}
  {[0,1].map(k=><mesh key={k} position={[-focus.w/2+bar*(.25+k*.5),size*.004,focus.d/2+size*.02]}><boxGeometry args={[bar/2,size*.006,size*.006]}/><meshBasicMaterial color={k?'#f7f0df':'#d8b36a'}/></mesh>)}
 </>;
}
/** The chosen building held up over the table to be looked at from all sides, at a size a hand could hold. */
export function Raised({at,size}:{at:Placed;size:number}){
 return<Quiet key={at.id} fallback={null}><Suspense fallback={null}><Whole at={at} size={size}/></Suspense></Quiet>;
}
function Whole({at,size}:{at:Placed;size:number}){const g=useGLTF(modelUrl(at),true,true,sizedPictures) as unknown as {scene:Group},o=useMemo(()=>g.scene.clone(true),[g]),k=size/Math.max(at.w,at.d);return<group scale={k} name="table-raised"><primitive object={o} dispose={null}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.05/k*.2,0]}><circleGeometry args={[Math.hypot(at.w,at.d)/2*1.15,48]}/><meshLambertMaterial color="#1d3b34" side={DoubleSide}/></mesh></group>}
