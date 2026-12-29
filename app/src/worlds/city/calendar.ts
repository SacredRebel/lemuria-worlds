// The real days of the fire circle: full moons, solstices, equinoxes and New Year, computed here, never typed in by hand.
// Moon and sun after Meeus, Astronomical Algorithms, chapters 49 and 27: right to within a few minutes in this century.
const RAD=Math.PI/180,sin=(d:number)=>Math.sin(d*RAD),cos=(d:number)=>Math.cos(d*RAD);
/** Dynamical time runs ahead of the clock by a little over a minute. */
const fromJD=(jde:number)=>new Date((jde-2440587.5)*864e5-69e3);
/** The full moon number k after that of January 2000. */
export function fullMoon(k:number):Date{const n=k+.5,T=n/1236.85,T2=T*T,T3=T2*T,E=1-.002516*T-.0000074*T2,M=2.5534+29.1053567*n-.0000014*T2,Q=201.5643+385.81693528*n+.0107582*T2+.00001238*T3,F=160.7108+390.67050284*n-.0016118*T2,O=124.7746-1.56375588*n+.0020672*T2;
 return fromJD(2451550.09766+29.530588861*n+.00015437*T2-.00000015*T3-.40614*sin(Q)+.17302*E*sin(M)+.01614*sin(2*Q)+.01043*sin(2*F)+.00734*E*sin(Q-M)-.00515*E*sin(Q+M)+.00209*E*E*sin(2*M)-.00111*sin(Q-2*F)-.00057*sin(Q+2*F)+.00056*E*sin(2*Q+M)-.00042*sin(3*Q)+.00042*E*sin(M+2*F)+.00038*E*sin(M-2*F)-.00024*E*sin(2*Q-M)-.00017*sin(O))}
const TURN:readonly (readonly [number,number,number,number,number])[]=[[2451623.80984,365242.37404,.05169,-.00411,-.00057],[2451716.56767,365241.62603,.00325,.00888,-.0003],[2451810.21715,365242.01767,-.11575,.00337,.00078],[2451900.05952,365242.74049,-.06223,-.00823,.00032]];
const WAVES=[[485,324.96,1934.136],[203,337.23,32964.467],[199,342.08,20.186],[182,27.85,445267.112],[156,73.14,45036.886],[136,171.52,22518.443],[77,222.54,65928.934],[74,296.72,3034.906],[70,243.58,9037.513],[58,119.81,33718.147],[52,297.17,150.678],[50,21.02,2281.226],[45,247.54,29929.562],[44,325.15,31555.956],[29,60.93,4443.417],[18,155.12,67555.328],[17,288.79,4562.452],[16,198.04,62894.029],[14,199.76,31436.921],[12,95.39,14577.848],[12,287.11,31931.756],[12,320.81,34777.259],[9,227.73,1222.114],[8,15.45,16859.074]] as const;
/** 0 March equinox, 1 June solstice, 2 September equinox, 3 December solstice. */
export function sunTurn(year:number,which:0|1|2|3):Date{const Y=(year-2000)/1000,[a,b,c,d,e]=TURN[which],J=a+b*Y+c*Y*Y+d*Y**3+e*Y**4,T=(J-2451545)/36525,W=35999.373*T-2.47,L=1+.0334*cos(W)+.0007*cos(2*W);return fromJD(J+.00001*WAVES.reduce((s,[A,B,C])=>s+A*cos(B+C*T),0)/L)}
export type Feast={id:'moon'|'sun'|'year';name:string;at:Date};
const SUN_NAMES=['The spring equinox','The summer solstice','The autumn equinox','The winter solstice'];
const day=(d:Date)=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
/** What the circle keeps from this day on, the next first. Days are those of the clock on this device; the names of the seasons are the north's. */
export function feasts(from:Date,count=4):Feast[]{const start=day(from).getTime(),out:Feast[]=[],y=from.getFullYear(),k=Math.floor((start-Date.UTC(2000,0,6))/864e5/29.530588861)-1;
 for(let i=0;i<count+3;i++)out.push({id:'moon',name:'Full moon',at:fullMoon(k+i)});for(const Y of[y,y+1])for(const w of[0,1,2,3] as const)out.push({id:'sun',name:SUN_NAMES[w],at:sunTurn(Y,w)});for(const Y of[y,y+1])out.push({id:'year',name:'New Year',at:new Date(Y,0,1)});
 return out.filter(f=>f.at.getTime()>=start).sort((a,b)=>+a.at-+b.at).slice(0,count)}
/** Tonight's reason to gather, when today is such a day. New Year is kept on its eve too. */
export function feastOf(now:Date):Feast|null{const today=day(now).getTime(),same=(d:Date)=>day(d).getTime()===today,f=feasts(now,3);if(now.getMonth()===11&&now.getDate()===31)return{id:'year',name:'New Year\'s Eve',at:now};return f.find(x=>same(x.at))??null}
export const dayName=(d:Date)=>d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
