// What a page of the menu asks of the Sanctuary: "walk me to the keeper of this door". Kept until the city is awake and takes it.
let wish:string|null=null;const listeners=new Set<()=>void>();
export const wishKeeper=(id:string)=>{wish=id;listeners.forEach(f=>f())};
export const takeWish=()=>{const w=wish;wish=null;return w};
export const watchWish=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
