import type {Pose,Peer} from '../../multiplayer/live/protocol';
export type Frame={room:string;roomId:string|null;pose:Pose;seated:boolean;mode:string;drawCalls:number;triangles:number};
export type Stage={pose():Pose;pull(a:{x:number;z:number}):void;room():{id:string;name:string}|null;roomAt(a:{x:number;y:number;z:number}):{id:string;name:string}|null;controls:{forward:number;side:number;turn:number};setPeers(peers:Peer[]):void;toggleSit():boolean;dayNight(n:boolean):void;strike():Promise<boolean>;quiet():void;setVolume(n:number):void;clear():void;dispose():void};
export function mountCampus(canvas:HTMLCanvasElement,options?:{onFrame?:(frame:Frame)=>void}):Stage;
