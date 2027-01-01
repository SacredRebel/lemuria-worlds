// How a new world looks and what it is called. Everything that moves comes by itself; see docs/NEW-WORLD.md.
import {BoxGeometry,CircleGeometry,Color,Float32BufferAttribute,Mesh,MeshLambertMaterial,PlaneGeometry} from 'three';
import {WorldView,type Build,type Look} from '../../world-kit/WorldView';
import {CRATE,EDGE,land,POND,STAIR,TERRACE,WALL,world} from './land';

const look:Look={sky:'#b9d4de',air:.008};
const build:Build=scene=>{
 const made:Mesh[]=[],add=(m:Mesh)=>{made.push(m);scene.add(m);return m},stone=new MeshLambertMaterial({color:'#cdbf9f'}),wood=new MeshLambertMaterial({color:'#9a7449'});
 const g=new PlaneGeometry(EDGE*2.4,EDGE*2.4,110,110).rotateX(-Math.PI/2),p=g.getAttribute('position'),c=new Float32Array(p.count*3),grass=new Color('#7f9a5b'),dry=new Color('#b3a56f'),sand=new Color('#c9b88c'),k=new Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=land(x,z);p.setY(i,y);k.copy(grass).lerp(dry,.5+.5*Math.sin(x*.31+Math.sin(z*.23)*2));if(y<.05&&Math.hypot(x-POND.x,z-POND.z)<POND.r*1.3)k.lerp(sand,.8);k.toArray(c,i*3)}
 g.setAttribute('color',new Float32BufferAttribute(c,3));g.computeVertexNormals();add(new Mesh(g,new MeshLambertMaterial({vertexColors:true})));
 const box=(x:number,z:number,w:number,d:number,top:number,low:number,m=stone)=>add(new Mesh(new BoxGeometry(w,top-low,d),m)).position.set(x,(top+low)/2,z);
 box(TERRACE.x,TERRACE.z,TERRACE.w,TERRACE.d,TERRACE.y,-.4);box(WALL.x,WALL.z,WALL.w,WALL.d,WALL.top,-.4);box(CRATE.x,CRATE.z,CRATE.w,CRATE.d,CRATE.top,-.2,wood);
 for(let i=0;i<STAIR.n-1;i++)box(STAIR.x,STAIR.z0+(i+.5)*STAIR.going,STAIR.w,STAIR.going,TERRACE.y*(1-(i+1)/STAIR.n),-.4);
 add(new Mesh(new CircleGeometry(POND.r*1.06,40).rotateX(-Math.PI/2),new MeshLambertMaterial({color:'#4f8f9c',transparent:true,opacity:.78}))).position.set(POND.x,POND.level,POND.z);
 return{free:()=>{for(const m of made){scene.remove(m);m.geometry.dispose()}stone.dispose();wood.dispose()}};
};
export default function World(){return <WorldView name="A new world" line="Everything here waits for an idea" land={world} build={build} look={look}/>}
