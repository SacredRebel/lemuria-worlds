import {describe,it,expect} from 'vitest';
import {acousticZoneAt,effectiveLevel} from '../src/worlds/masterworks/spatial-audio';
import {nearestInstrument,nearestGong,nearestBowl,SEAL,nextSeal} from '../src/worlds/masterworks/resonance-practice';
import type {AcousticZone} from '../src/worlds/masterworks/spaces';
const zones:AcousticZone[]=[{name:'Grand',at:[0,0,0],radius:14,seconds:2.4,wet:.32},{name:'Below',at:[0,-6,0],radius:8,seconds:1.8,wet:.28}];
const gongs=[{kind:'gong',at:[0,1.75,-3.84] as const,name:'Grand gong'},{kind:'gong',at:[47,1.75,-40.4] as const,name:'Chamber gong'}];
describe('L80 native spatial resonance',()=>{
 it('keeps user volume across quiet transitions',()=>{expect(effectiveLevel(.27,true)).toBe(0);expect(effectiveLevel(.27,false)).toBe(.27);expect(effectiveLevel(0,false)).toBe(0);expect(effectiveLevel(NaN,false)).toBe(0);expect(effectiveLevel(3,false)).toBe(1)});
 it('selects chamber by actual radius and floor',()=>{expect(acousticZoneAt(zones,0,1.62,0)?.name).toBe('Grand');expect(acousticZoneAt(zones,0,-4.38,0)?.name).toBe('Below');expect(acousticZoneAt(zones,15,1.62,0)).toBeNull();expect(acousticZoneAt(zones,0,4,0)).toBeNull();expect(acousticZoneAt(zones,NaN,0,0)).toBeNull()});
 it('allows only nearby same-floor gong contact',()=>{expect(nearestGong(gongs,[0,0,-4.5])?.index).toBe(0);expect(nearestGong(gongs,[47,0,-41])?.index).toBe(1);expect(nearestGong(gongs,[0,-6,-4.5])).toBeNull();expect(nearestGong(gongs,[0,0,0])).toBeNull();expect(nearestGong(gongs,[NaN,0,0])).toBeNull()});
 it('preserves extra instrument index, proximity and floor',()=>{const all=[...gongs,{kind:'drum',at:[44.2,.7355,-37.75] as const,name:'Drum'},{kind:'instrument-chime',at:[49.8,1.35,-37.75] as const,name:'Chimes'},{kind:'flute',at:[47,.995,-35.2] as const,name:'Flute'}];expect(nearestInstrument(all,[43.5,0,-37.75])?.index).toBe(2);expect(nearestInstrument(all,[50.5,0,-37.75])?.index).toBe(3);expect(nearestInstrument(all,[47,0,-34.4])?.index).toBe(4);expect(nearestInstrument(all,[47,-6,-34.4])).toBeNull()});
 it('keeps gong outside original seal sequence',()=>{expect(nearestBowl(gongs,[0,0,-4.5])).toBeNull();expect(SEAL.reduce((s,n)=>nextSeal(s,n),0 as number)).toBe(4)});
});
