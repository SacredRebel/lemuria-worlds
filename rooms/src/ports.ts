// What the room needs from the outside. The heart of the room (room.ts) knows nothing of Cloudflare: worker.ts gives it these.
/** One player's line. */
export type Line={send:(data:string|Uint8Array)=>void;close:(code:number,why:string)=>void;/** Bytes still waiting to leave, where that is known. */waiting?:()=>number};
/** Playground, asked with the player's own token. Throws an error with Playground's words. */
export type Passport=(token:string,action:string,data:Record<string,unknown>)=>Promise<unknown>;
/** The room's own storage. One call is written entirely or not at all. */
export type Store={load:()=>Promise<Map<string,unknown>>;write:(put:Record<string,unknown>,drop:string[])=>void;wipe:()=>void};
