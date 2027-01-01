import type {Camera, Climbable, Climber, Mover, Offer, Person, Place, Robe} from '../movement/index.mjs';
export type Hands = {x: number; z: number; full?: boolean; run?: boolean; sprint?: boolean; crouch?: boolean; jump?: boolean; action?: boolean; hold?: boolean; yaw?: number; pitch?: number; face?: number; look?: number; pace?: number};
export type Where = {x: number; y: number; z: number; yaw: number; air?: boolean; swim?: boolean; crouch?: boolean};
export type View = {back?: number; side?: number; high?: number; first?: number; behind?: boolean; detail?: number};
export type Walk = {
  readonly world: Place & {clear?: (from: number[], to: number[]) => number}; readonly mover: Mover; readonly camera: Camera & {roll?: number}; readonly climber: Climber; readonly offer: Offer;
  readonly person: Person | null; readonly robe: Robe | null; readonly missing: string[]; readonly tongue: string | null;
  go(x: number, z: number, yaw?: number, y?: number): Walk; carry(where: () => Where): Walk; release(): Walk;
  play(name: string, how?: object): boolean; step(hands?: Hands, dt?: number, view?: View): Walk;
};
export type World = {
  floor: (x: number, z: number, fromY: number) => number; world?: string; walls?: Place['move']; water?: Place['water']; climb?: (Climbable | object)[]; clear?: (from: number[], to: number[]) => number;
  figure?: unknown; sex?: string; names?: Record<string, string>; pose?: (walk: Walk, dt: number) => void; moves?: Record<string, {seconds: number; fps?: number; loop?: boolean; feet?: boolean; pose(t: number): void}>;
  hear?: (what: string, foot?: number) => void; at?: {x?: number; y?: number; z?: number; yaw?: number}; place?: Partial<Place> & {step?: number; edge?: boolean}; camera?: false; person?: {classic?: boolean; base?: string; get?: (url: string) => Promise<ArrayBuffer>};
};
export function joinWorld(o: World): Walk;
export function ownNameWrong(world: string | undefined, name: string): string | null;
export function namesOf(frame: unknown, own?: Record<string, string>): {rename: (name: string) => string; tongue: string; missing: string[]};
export function hasBones(frame: unknown): boolean;
export const NEEDED: string[];
export type Line = {id: string; moves_by?: string; figure?: string; steps?: string; why?: string; [k: string]: unknown};
export type WorldRecord = Readonly<Line & {figure: string; steps: string; moves: readonly string[]; quests: readonly unknown[]; people: readonly unknown[]; animals: readonly unknown[]; scenes: readonly unknown[]; markets: readonly unknown[]; dig: readonly unknown[]; powers: readonly unknown[]}>;
export function recordOf(line: Line): WorldRecord;
export function wrongWith(line: Line): string[];
export const PARTS: string[]; export const FIGURES: string[]; export const STEPS: string[];
