// No renderer, storage, wall clock or network. A revision belongs to a single thing.
export type Where = Readonly<{place:string; x:number; y:number; z:number}>;
export type Context = Readonly<{
  who:string; where:Where; time:number; chance:()=>number;
  nearby:(alias:string, metres:number)=>boolean;
}>;
export type Decision<S> = {ok:true; state:S} | {ok:false; reason:string};
export interface Thing<S,W> {
  kind:string;
  state:(value:unknown)=>value is S;
  wish:(value:unknown)=>value is W;
  rule:(state:Readonly<S>, wish:Readonly<W>, context:Context)=>Decision<S>;
  visible:(state:Readonly<S>, viewer:Context)=>boolean;
  keep:boolean;
}
export type Wish = {v:1; type:'wish'; id:string; thing:string; revision:number; wish:unknown};
