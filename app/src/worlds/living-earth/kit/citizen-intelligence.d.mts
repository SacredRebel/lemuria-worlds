export function topicsFor(role:string,kind:'district'|'trade'):readonly string[];
export function guideLine(role:string,kind:'district'|'trade',index:number):string;
export function districtPerformance(district:string,activity:string,speed:number,arrived:boolean,chat:boolean,rain?:number):{move:'talkWarm'|'work'|'think'|'lookAround'|null;prop:'basket'|'bowl'|null};

export function districtActivity(speed:number,chat:boolean,move:string|null,prop:string|null,rain?:number):string;
