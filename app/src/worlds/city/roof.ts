// The quiet place on the roof of the round house, up the ramp over the market: a loose half circle of people who sit, breathe and
// balance, all day long, each at their own pace. Whoever comes up may sit down with them. The arch to the Celestial Kingdom stands
// opposite the head of the ramp (plan.ts, SKY), and the way from one to the other stays free.
import type {Doing,Resident,Spot} from './day';
import {MARKET} from './plan';
const head=MARKET.ramp.from+MARKET.ramp.sweep;
/** A seat: so far round from the head of the ramp, so far from the middle, looking to the middle. */
const seat=(round:number,r:number):Spot&{y:number}=>{const a=head+round;return{x:MARKET.x+r*Math.sin(a),z:MARKET.z+r*Math.cos(a),yaw:a+Math.PI,y:MARKET.floor}};
const sit=(from:number,breath?:string):Doing&{from:number}=>({act:'meditate',breath,from,join:'Sit down too',icon:'sit',together:true});
const TREE:Doing&{from:number}={act:'act-yoga-tree',form:[['act-yoga-tree',20.3],['act-yoga-mountain',16.4]],from:0,join:'Join the yoga',icon:'sit',together:true};
/** A tunic over wide trousers: somebody who sits with crossed legs in a robe to the ground looks like an open tube. */
const look=(id:string,height:number,cloth:string,trim:string,sash:string,hair:string,skin:string|null=null,bottom='#cdbd9a'):Resident['look']=>({id,height,build:0,skin,hair,top:cloth,bottom,way:'normal',cut:{cloth,trim,sash,hem:.43,wide:.03,sleeve:.8}});
export const sitters:Resident[]=[
 {id:'ines',who:'Ines',role:'Sits up here every day',trade:'elder',look:look('willow',1.66,'#e9ddc4','#8fb7a4','#8fb7a4','#dcd9d4'),hello:'Sit with us, if you like. There is no hurry.',day:[],stays:{at:seat(.72,3.35),do:sit(0,'ocean')}},
 {id:'bram',who:'Bram',role:'Learning to be still',trade:'wanderer',look:look('alder',1.8,'#6f8f9f','#efe2c4','#3f5f6f','#6b4226'),hello:'Four in, four hold, four out. It helps.',day:[],stays:{at:seat(1.16,3.0),do:sit(3.1,'box')}},
 {id:'sela',who:'Sela',role:'Teacher of the breath',trade:'greeter',look:look('coral',1.71,'#c78f6a','#fff1da','#7a3f3f','#17120f','#a86f4c'),hello:'Welcome up here. Breathe out first.',day:[],stays:{at:seat(1.6,3.4),do:sit(1.4,'belly')}},
 {id:'oren',who:'Oren',role:'Likes the view',trade:'wanderer',look:look('sol',1.78,'#7f7aa8','#e3bf69','#e3bf69','#17120f','#573222'),hello:'Some days I only sit. It is enough.',day:[],stays:{at:seat(2.03,3.05),do:sit(5.3)}},
 {id:'yuna',who:'Yuna',role:'Dancer, resting',trade:'musician',look:look('iris',1.68,'#8fb06a','#fff7dd','#d8a64a','#3a251a'),hello:'Find your balance. Mine comes and goes.',day:[],stays:{at:seat(2.5,3.3),do:TREE}},
];
