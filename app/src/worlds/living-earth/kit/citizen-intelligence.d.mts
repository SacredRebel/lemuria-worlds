export function topicsFor(role:string,kind:'district'|'trade'):readonly string[];
export function guideLine(role:string,kind:'district'|'trade',index:number):string;
export function districtPerformance(district:string,activity:string,speed:number,arrived:boolean,chat:boolean):{move:'talkWarm'|'work'|'think'|null;prop:'basket'|'bowl'|null};
