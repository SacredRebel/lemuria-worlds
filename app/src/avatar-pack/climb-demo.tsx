// The climbing, swinging and diving entries of the activities page: a small place with one prop, played by the same climbing
// states a world uses (movement/climb.mjs), with the buttons pressed by a script.
import {markClimb,type Climbable,type Place,type Push} from '../movement/index.mjs';

type Demo={world:Place;/** x, y, z, yaw to begin at. */start:[number,number,number,number];long:number;push:(t:number)=>Partial<Push>&{up?:number};/** Where the camera looks from, when the usual one would hide the move. */eye?:[number,number,number];water?:boolean};
const flat=(marks:object[],more:Partial<Place>={}):Place=>({ground:()=>0,climb:markClimb(marks) as Climbable[],...more});
const press=(t:number,at=0)=>t>=at&&t<at+.1;
const TREE={x:0,z:0,r:.17,top:5},POLE={x:0,z:0,top:5},ROPE={x:0,z:0,top:5,bottom:1.15},WALL={z:1.2,x:1.8,top:3.8},RUN={z:1,x:5,top:3},BOARD={top:2.2};
export const HOLDS:readonly(readonly[number,number])[]=Array.from({length:12*9},(_,n)=>{const r=Math.floor(n/9),c=n%9;return[.2+c*.4+(r%2?.18:0)+((n*7)%5-2)*.022,.3+r*.335+((n*11)%7-3)*.018] as const}).filter(h=>h[0]<WALL.x*2-.1);
const pole=(e:{x:number;z:number;top:number;r?:number},long:number,push:Demo['push']):Demo=>({world:flat([{kind:'pole',bottom:0,...e}]),start:[0,0,-.6-(e.r??0),0],long,push});
const pool:Partial<Place>={ground:(_x,z)=>z<0?BOARD.top:-3,water:(_x,z)=>z<0?-Infinity:0};
export const DEMOS:Record<string,Demo>={
 'climb-tree':pole(TREE,12,t=>press(t)?{action:true}:{up:t<5?1:t<6.5?0:-1}),
 'climb-pole':pole(POLE,11,t=>press(t)?{action:true}:t<5?{up:1}:t<6.5?{}:{crouch:true}),
 'climb-rope':{world:flat([{kind:'rope',...ROPE}]),start:[0,0,-.6,0],long:13,push:t=>press(t)?{action:true}:{up:t<.8?0:t<6?1:t<8?0:-1}},
 'swing-rope':{world:flat([{kind:'rope',...ROPE}]),start:[0,0,-.6,0],long:12,push:t=>press(t)?{action:true}:t<.6?{}:t<9?{z:Math.sin((t-.6)*Math.PI*2/3.6)>0?1:-1}:{}},
 'climb-rock':{world:flat([{kind:'wall',a:[WALL.x,WALL.z],b:[-WALL.x,WALL.z],n:Math.PI,bottom:0,top:WALL.top,stand:false,holds:HOLDS}]),start:[0,0,.55,0],long:15,eye:[2.6,1.8,-1.8],push:t=>press(t)?{action:true}:t<4.5?{up:1}:t<6.5?{x:-1}:t<8.5?{}:t<10.5?{x:1}:t<15?{up:-1}:{}},
 'wall-run':{world:flat([{kind:'run',a:[RUN.x,RUN.z],b:[-RUN.x,RUN.z],n:Math.PI,bottom:0,top:RUN.top}]),start:[-4.6,0,.35,Math.PI/2],long:4,eye:[1,1.6,-4.2],push:t=>({x:t<2.6?1:0,z:t<2.6?.12:0,run:true,sprint:true,action:press(t,.8)})},
 'dive':{world:flat([],pool),start:[0,BOARD.top,-.35,0],long:6,eye:[4.6,2.4,1.4],water:true,push:t=>press(t,.6)?{action:true}:{z:t>3.6?1:0}},
 'dive-run':{world:flat([],pool),start:[0,BOARD.top,-3.2,0],long:6,eye:[5.2,2.4,1.4],water:true,push:t=>t<1.2?{z:1,run:true,sprint:true,action:press(t,.5)}:{z:t>3.6?1:0}},
};
const Bar=({at,r,long,color='#6d5034'}:{at:[number,number,number];r:number;long:number;color?:string})=><mesh castShadow receiveShadow position={at}><cylinderGeometry args={[r,r,long,16]}/><meshStandardMaterial color={color} roughness={.85}/></mesh>;
export function Prop({id}:{id:string}){switch(id){
 case'climb-tree':return<><Bar at={[0,TREE.top/2,0]} r={TREE.r} long={TREE.top} color="#5b4129"/>{[[0,TREE.top+.3,0,1],[.6,TREE.top,.2,.6],[-.55,TREE.top+.1,-.2,.65]].map(([x,y,z,s])=><mesh key={x} position={[x,y,z]} castShadow><icosahedronGeometry args={[s,1]}/><meshStandardMaterial color="#5c8a46" roughness={1} flatShading/></mesh>)}</>;
 case'climb-pole':return<><Bar at={[0,POLE.top/2,0]} r={.035} long={POLE.top}/><Bar at={[0,.03,0]} r={.18} long={.06}/></>;
 case'climb-rope':case'swing-rope':return<><mesh castShadow position={[0,ROPE.top+.07,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.07,.07,5.2,10]}/><meshStandardMaterial color="#7b5b3c" roughness={.9}/></mesh>{[-2.6,2.6].map(x=><Bar key={x} at={[x,ROPE.top/2,0]} r={.075} long={ROPE.top} color="#7b5b3c"/>)}</>;
 case'climb-rock':return<><mesh receiveShadow position={[0,WALL.top/2,WALL.z+.16]}><boxGeometry args={[WALL.x*2,WALL.top,.3]}/><meshStandardMaterial color="#c4b9a2" roughness={1}/></mesh>{HOLDS.map(([a,y],n)=><mesh key={n} position={[WALL.x-a,y,WALL.z]} scale={[1,.7,.6]} castShadow><sphereGeometry args={[.055+((n*7)%4)*.006,8,6]}/><meshStandardMaterial color={n%3?'#8f7f66':'#a2703f'} roughness={1}/></mesh>)}</>;
 case'wall-run':return<mesh receiveShadow position={[0,RUN.top/2,RUN.z+.2]}><boxGeometry args={[RUN.x*2,RUN.top,.4]}/><meshStandardMaterial color="#c4b9a2" roughness={1}/></mesh>;
 case'dive':case'dive-run':return<><mesh castShadow receiveShadow position={[0,BOARD.top-.06,-2]}><boxGeometry args={[1.4,.12,4]}/><meshStandardMaterial color="#a98558" roughness={.9}/></mesh>{[-3.8,-.4].map(z=><Bar key={z} at={[0,(BOARD.top-3)/2,z]} r={.09} long={BOARD.top+3} color="#7b5b3c"/>)}<mesh position={[0,0,3]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[7,6]}/><meshStandardMaterial color="#4f97a0" transparent opacity={.55} roughness={.15} depthWrite={false}/></mesh><mesh position={[0,-3,3]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[7,6]}/><meshStandardMaterial color="#c9b98f" roughness={1}/></mesh></>;
 }return null}
