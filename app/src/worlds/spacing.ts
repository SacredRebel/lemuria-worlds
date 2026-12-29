// Local metre coordinates. Keep insertion order and random draws in each world's generator.
export class Spacing {
 private cells=new Map<string,{x:number;z:number;r:number}[]>();
 constructor(private width:number){
  if(!Number.isFinite(width)||width<=0)throw new RangeError('Invalid cell width');
 }
 private visit(x:number,z:number,r:number,at:(key:string)=>boolean){
  if(![x,z,r].every(Number.isFinite)||r<0)throw new RangeError('Invalid footprint');
  const lo=Math.floor((x-r)/this.width),hi=Math.floor((x+r)/this.width);
  for(let j=Math.floor((z-r)/this.width);j<=Math.floor((z+r)/this.width);j++)
   for(let i=lo;i<=hi;i++)if(at(i+','+j))return true;
  return false;
 }
 reserve(x:number,z:number,r=0){
  const point={x,z,r};
  this.visit(x,z,r,key=>{
   const list=this.cells.get(key);
   if(list)list.push(point);else this.cells.set(key,[point]);
   return false;
  });
 }
 overlaps(x:number,z:number,r:number){
  return this.visit(x,z,r,key=>this.cells.get(key)?.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+r)??false);
 }
}
export const habitats={
 skysea:{coralSpacing:3.6,padBuffer:5},
 lyra:{postBuffer:1.6},
 ojai:{understorySpacing:.55,bedRadius:1.72},
} as const;
