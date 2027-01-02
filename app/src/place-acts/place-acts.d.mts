export type PlaceAct={id:string;/** A name of the menu's icons, or of the few added in place-acts.mjs. */icon:string;/** One word, two at most: it stands on a small button. */word:string;/** The same in full, for whoever listens to the page. */says?:string;/** How well it fits at this very step; 0: not now, it waits behind "More". */fits?:number;/** Always behind "More". */more?:boolean;/** Lit. */on?:boolean;/** Asks once more before it is done. */sure?:boolean;run:()=>void};
export type Place={id:string;name:string;/** Said once, the first time one comes here. */line?:string;acts:PlaceAct[];/** 0 to 100: the strength that is left. */glow?:number};
export const MOST:{touch:number;keys:number},LINGER:number,SETTLE:number,ICONS:Record<string,string>;
export function arrange(acts:readonly PlaceAct[],most:number,before?:readonly string[]):{front:PlaceAct[];rest:PlaceAct[]};
type Store=Pick<Storage,'getItem'|'setItem'>|null;
export type Spot={readonly place:Place|null;readonly leaving:boolean;readonly open:boolean;readonly armed:string;readonly line:string;list:()=>{front:PlaceAct[];rest:PlaceAct[];more:boolean};away:()=>void;step:(place:Place|null,at:number,atOnce?:boolean)=>void;press:(id:string,at:number,place:Place|null)=>PlaceAct|null;key:(n:number)=>string|null};
export function createSpot(o?:{most?:()=>number;store?:Store}):Spot;
export function createPlaceBar(o:{host:HTMLElement;place:()=>Place|null|undefined;hush?:()=>boolean;touch?:()=>boolean;store?:Store}):{root:HTMLElement;tick:(atOnce?:boolean)=>void;stop:()=>void};
