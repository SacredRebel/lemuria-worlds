// The worlds the game screen draws itself: they stay in place under the menu. Each loads the first time it is entered.
import {lazy,type ComponentType} from 'react';
import type {HeldWorld} from './world-rest';
import {isBuilt} from './multiverse/worlds';
export const GlobalWorldWalk=lazy(()=>import('../worlds/future-earth/GlobalWorldWalk').then(m=>({default:m.GlobalWorldWalk})));
/** A world whose models are not in this build says so, instead of loading nothing. */
const built=(id:string,get:()=>Promise<{default:ComponentType}>)=>lazy(()=>isBuilt(id)?get():import('./multiverse/NotHere'));
export const SCENES:Record<HeldWorld,ComponentType>={sanctuary:lazy(()=>import('../worlds/city/City')),'living-earth':lazy(()=>import('../worlds/living-earth/LivingEarth')),skysea:lazy(()=>import('../worlds/skysea/Skysea')),lyra:lazy(()=>import('../worlds/lyra/Lyra')),celestial:built('celestial',()=>import('../worlds/celestial/Celestial')),'star-calendar':built('star-calendar',()=>import('../worlds/star-calendar/StarCalendar'))};
/** The code of a world before anyone goes there; the same files the way in asks for. A failed fetch is asked again on the way in. */
export const fetchAhead=(id:string)=>{if(id==='sanctuary')void import('../worlds/city/City').catch(()=>{});else if(id==='living-earth')void Promise.all([import('../worlds/living-earth/LivingEarth'),import('../worlds/living-earth/KitPlay')]).catch(()=>{})};
