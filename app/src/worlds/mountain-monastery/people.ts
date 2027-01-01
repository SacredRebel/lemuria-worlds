// The seven of the mountain: the same bodies the city's people use, in plain robes of quiet colours, each at their own work. An invented
// people: no real order's dress and no real ceremony.
import type {Scene} from 'three';
import type {Cut} from '../../avatar-pack/robe';
import {armsOf,holdTool,makeTool,type Arms} from '../../avatar-pack/held-tool';
import {detailAt,PersonBody,type Detail} from '../../avatar-pack/person-body';
import {BREATH,FOLK,H,SUMMIT,THINGS} from './land';

type Soul={who:string;height:number;way?:string;x:number;y:number;z:number;yaw:number;cut:Cut;skin?:string;hair?:string;move:string;tool?:string};
const robe=(cloth:string,sash:string,more:Partial<Cut>={}):Cut=>({cloth,trim:'#efe6d2',sash,hem:.08,sleeve:1,...more});
const seat=BREATH.y+.14,face=(x:number,z:number,tx:number,tz:number)=>Math.atan2(tx-x,tz-z);
const inRing=(who:string,at:{x:number;z:number},more:Omit<Soul,'who'|'x'|'y'|'z'|'yaw'|'move'>):Soul=>({who,...at,y:seat,yaw:face(at.x,at.z,(BREATH.x0+BREATH.x1)/2,BREATH.at),move:'meditate',...more});
const SOULS:Soul[]=[
 {who:'alder',...FOLK.ume,y:seat,yaw:Math.PI/2,move:'meditate',height:1.62,way:'calm',hair:'#dcd9d4',cut:robe('#b0563f','#d9b26a',{drape:'#d9b26a'})},
 inRing('jasper',FOLK.pupilA,{height:1.74,cut:robe('#6f7f95','#e9dcc2'),skin:'#a86f4c'}),
 inRing('willow',FOLK.pupilB,{height:1.65,cut:robe('#7d8a6a','#e9dcc2')}),
 {who:'rowan',...FOLK.gardener,y:H(3),yaw:-Math.PI/2,move:'act-rake',tool:'rake',height:1.78,skin:'#7f4e34',cut:robe('#8a7650','#5f7a5a',{hem:.28,sleeve:.5})},
 {who:'coral',...FOLK.water,y:H(5),yaw:-2.2,move:'farm-watering',tool:'can',height:1.68,cut:robe('#5f7f8a','#e9dcc2',{hem:.2,sleeve:.5})},
 {who:'iris',...FOLK.bell,y:H(6),yaw:face(FOLK.bell.x,FOLK.bell.z,THINGS.belfry.x,THINGS.belfry.z),move:'idle',height:1.7,way:'graceful',cut:robe('#6a5b7d','#d9b26a'),hair:'#8c8a88'},
 {who:'sol',...FOLK.cook,y:SUMMIT,yaw:face(FOLK.cook.x,FOLK.cook.z,FOLK.cook.x+1,FOLK.cook.z+.4),move:'act-cook',tool:'knife',height:1.82,skin:'#573222',cut:robe('#a8794a','#e9dcc2',{hem:.24,sleeve:.5})},
];
type Here={s:Soul;body:PersonBody|null;asked:boolean;detail:Detail;arms:Arms|null;tool:ReturnType<typeof makeTool>|null};

/** People are made when one first comes near, and are not drawn from far off; a phone sees them nearer and plainer. */
export function people(scene:Scene,light:boolean){
 const all:Here[]=SOULS.map(s=>({s,body:null,asked:false,detail:'none',arms:null,tool:null}));let gone=false,line=Promise.resolve();
 const sight=light?24:60;
 return{
  update(dt:number,t:number,at:{x:number;y:number;z:number}){
   for(const p of all){const{s}=p,d=Math.hypot(at.x-s.x,at.y-s.y,at.z-s.z);
    if(!p.body){if(!p.asked&&d<sight){p.asked=true;line=line.then(async()=>{
      const b=await PersonBody.make({id:s.who,height:s.height,build:0,skin:s.skin??null,hair:s.hair??null,top:s.cut.cloth,bottom:'#c9b48a',way:s.way},false,['idle']);
      if(gone){b.dispose();return}b.robed(s.cut);b.group.position.set(s.x,s.y,s.z);b.group.rotation.y=s.yaw;b.setDetail('none');scene.add(b.group);p.arms=armsOf(b.group);
      await b.need(s.move as never);if(gone)return;b.kit?.play(s.move,{hold:true});p.body=b;if(s.tool){p.tool=makeTool(s.tool);p.tool.visible=false;scene.add(p.tool)}
     }).catch(()=>{p.asked=false})}continue}
    const want:Detail=d>sight*(p.detail==='none'?1:1.15)?'none':light?'far':detailAt(d,p.detail,1.2);if(want!==p.detail)p.body.setDetail(p.detail=want);
    if(p.tool)p.tool.visible=false;if(want==='none')continue;
    const y=s.who==='alder'?s.y+.3+Math.sin(t*.7)*.05:s.y;p.body.group.position.set(s.x,y,s.z);
    p.body.update(dt,{speed:0,planted:true});
    if(p.tool&&p.arms&&want!=='far'){p.tool.visible=true;holdTool(s.tool!,p.arms,p.tool)}
   }
  },
  free(){gone=true;for(const p of all){if(p.tool)scene.remove(p.tool);if(p.body){scene.remove(p.body.group);p.body.dispose()}}},
 };
}
