export type StarterChoice='aarav'|'ananya'|'stylized';
export function validStarter(v:unknown):v is StarterChoice{return v==='stylized'||v==='aarav'||v==='ananya'}
export function starterKey(scope:string){return 'playground:starter:v1:'+scope}
export function readStarter(storage:Pick<Storage,'getItem'>,scope:string):StarterChoice|null{try{const v=storage.getItem(starterKey(scope));return validStarter(v)?v:null}catch{return null}}
export function writeStarter(storage:Pick<Storage,'setItem'>,scope:string,choice:StarterChoice){if(!validStarter(choice))return false;try{storage.setItem(starterKey(scope),choice);return true}catch{return false}}
export function canEnterStarter(choice:StarterChoice|null,loadedId:string|undefined,loading:boolean){return !loading&&choice!==null&&(choice==='stylized'||choice===loadedId)}
/**
 * The choice to show once a stock import has settled. A failed switch keeps the previously accepted body loaded,
 * so the choice falls back to that body instead of naming one that never loaded (which would block entry).
 * With no accepted stock body it returns null, so the person chooses again; a pending or successful load is left alone.
 */
export function settleStarter(choice:StarterChoice|null,loadedId:string|undefined,loading:boolean,failed:boolean):StarterChoice|null{
 if(loading||!failed||choice===null||choice==='stylized'||choice===loadedId)return choice;
 return loadedId==='aarav'||loadedId==='ananya'?loadedId:null;
}
