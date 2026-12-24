// The full look of one of Lemuria's people and the gesture they are making, sent straight between two browsers that are
// already connected by voice. The server's own list of bodies (Playground's lemuria_live_v1) does not know these people yet, so
// everyone not connected by voice sees the nearest approved body instead. Everything received is checked; the rest is dropped.
import {parseLook,personOf,type PersonLook} from '../../avatar-pack/people';
import type {Look} from './protocol';
export const GESTURES=['wave','nod','laugh','shrug','think','clap','cheer','talk','talkWarm','talkLively','listen','drink','lookAround','sit','dance1','dance2','dance3','dance4'] as const;export type Gesture=typeof GESTURES[number];
export const isGesture=(v:unknown):v is Gesture=>GESTURES.includes(v as Gesture);
/** `n` counts gestures, so the same one twice is seen twice. */
export type Body={person:PersonLook;move:Gesture|null;n:number};
export function readBody(v:unknown):Body|null{
 if(!v||typeof v!=='object'||Array.isArray(v))return null;const o=v as Record<string,unknown>,person=parseLook(o.person);
 return person&&(o.move===null||isGesture(o.move))&&Number.isSafeInteger(o.n)&&(o.n as number)>=0?{person,move:o.move as Gesture|null,n:o.n as number}:null;
}
/** The approved body the server accepts in place of a person. */
export const standIn=(id:unknown):Look|null=>personOf(id)?.sex??null;
