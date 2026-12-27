import {off} from './parts';
// What each kind of machine draws. One table, so a cost is never hidden in a component. `mobile` is Low and `desktop` is High
// in Settings; `xr` is what a headset gets; `cinematic` is only used when a still or a film is written, never while playing.
export type ProfileId='mobile'|'desktop'|'ultra'|'xr'|'cinematic';
export type Profile={
 /** Screen pixels a CSS pixel may cost, at most, and the least that adaptive resolution may fall to. */dpr:number;floor:number;
 /** One sky model for sky, sun, shade and haze. Off: the painted sky. */physical:boolean;
 /** Material library, pixels a side; 0 leaves surfaces plain. */maps:0|512|1024|2048;
 /** Shadow pictures: [half width in metres, pixels a side, draw every n frames], near to far. */shadows:readonly(readonly[number,number,number])[];
 /** Shadow taps a pixel. */taps:number;
 ao:'off'|'half'|'full';/** Steps of the short screen shadow under grass and stones. */contact:number;
 /** Edge smoothing: samples a pixel while drawing, then SMAA. */samples:number;smaa:boolean;
 /** Water mirrors the real land, this share of the screen's size; 0 mirrors only the sky. */mirror:number;
 /** Cloud steps, and the size of the cloud picture. */clouds:number;cloudMap:number;
 /** Steps along the line of sight that look for sunbeams in a hall; 0 draws none. */shafts:number;/** Stored light inside buildings. */rooms:boolean;bloom:boolean;
};
export const PROFILES:Record<ProfileId,Profile>={
 mobile:{dpr:1,floor:.6,physical:false,maps:0,shadows:[],taps:0,ao:'off',contact:0,samples:0,smaa:false,mirror:0,clouds:0,cloudMap:0,shafts:0,rooms:false,bloom:false},
 xr:{dpr:1,floor:1,physical:false,maps:0,shadows:[],taps:0,ao:'off',contact:0,samples:4,smaa:false,mirror:0,clouds:0,cloudMap:0,shafts:0,rooms:false,bloom:false},
 desktop:{dpr:1.25,floor:.7,physical:true,maps:512,shadows:[[24,2048,1],[130,2048,3],[1000,1024,40]],taps:8,ao:'half',contact:6,samples:0,smaa:true,mirror:.3,clouds:20,cloudMap:768,shafts:20,rooms:true,bloom:true},
 ultra:{dpr:2,floor:.75,physical:true,maps:1024,shadows:[[20,4096,1],[120,4096,2],[1100,2048,20]],taps:14,ao:'full',contact:10,samples:0,smaa:true,mirror:.5,clouds:36,cloudMap:1536,shafts:20,rooms:true,bloom:true},
 cinematic:{dpr:4,floor:1,physical:true,maps:2048,shadows:[[18,8192,1],[110,8192,1],[1100,4096,1]],taps:32,ao:'full',contact:20,samples:4,smaa:true,mirror:1,clouds:64,cloudMap:3072,shafts:40,rooms:true,bloom:true},
};
/** The profile as it is drawn: the table above, less the parts a measuring script has switched off (parts.ts). */
const less=(p:Profile):Profile=>!p.physical?p:{...p,rooms:p.rooms&&!off('rooms'),shafts:off('shafts')?0:p.shafts,taps:off('soft')?1:p.taps,ao:off('ao')?'off':p.ao,bloom:p.bloom&&!off('bloom'),smaa:p.smaa&&!off('smaa'),mirror:off('mirror')?0:p.mirror};
const ready:Partial<Record<ProfileId,Profile>>={};
export const drawnProfile=(id:ProfileId)=>ready[id]??=less(PROFILES[id]);
