export const pilotClipNames: readonly ['Idle','Walk','Sit','Dance','Wave','Smile','Blink','Run','Meditation','Speak'];
export const conversationClipNames: readonly ['Gesture','Listen','HeartGreeting'];
export const higherSelfClipNames: readonly ['Idle','Walk','Sit','Dance','Wave','Smile','Blink','Run','Meditation','Speak','Gesture','Listen','HeartGreeting'];
export const loopingClipNames: readonly string[];
export const animatedBoneNames: readonly string[];
export type PilotClip = typeof higherSelfClipNames[number];
export function buildHumanPilot(bytes: Uint8Array | ArrayBuffer): Uint8Array;
export function readPilotGlb(bytes: Uint8Array | ArrayBuffer): {doc: unknown; bin: Uint8Array};
