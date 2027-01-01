export type Ground = (x: number, z: number, fromY: number) => number;
export type Place = { ground: Ground; move?: (from: { x: number; y: number; z: number }, by: { x: number; z: number }) => { x: number; z: number }; water?: (x: number, z: number) => number; climb?: Climbable[]; glide?: boolean; step?: number; doubleJump?: boolean; dash?: boolean; edge?: boolean };
export type Push = { x: number; z: number; run?: boolean; sprint?: boolean; crouch?: boolean; jump?: boolean; dash?: boolean; face?: number; look?: number; pace?: number; action?: boolean; hold?: boolean; up?: number; away?: boolean };
export type Climbable = { kind: string; [k: string]: any };
export type Mover = { x: number; y: number; z: number; yaw: number; vx: number; vy: number; vz: number; speed: number; want: number; aim: number; mode: 'ground' | 'air' | 'swim' | 'held'; crouch: boolean; slope: number; events: string[]; scale?: number; /** This person's own speeds instead of TABLE. */ table?: any; /** The recorded moves this body has (real.mjs). */ real?: any; balance?: boolean; wing?: boolean; hit?: number; facing?: boolean; ropeEnd?: { x: number; y: number; z: number; thing: any }; tilt?: { x: number; z: number; high?: number } | null; pose?: any; turn?: any; [k: string]: any };
export type Offer = { act: string; word: string; thing?: any } | null;
export type Climber = { doing: any; offer: Offer; wait: number; cool: number };
export const TABLE: Record<string, any> & { walk: number; run: number; sprint: number; crouch: number; jump: number; gravity: number; step: number; radius: number; late: number; early: number };
export function wayToStop(v: number, t?: any): number;
export function createMover(x?: number, y?: number, z?: number, yaw?: number): Mover;
export function place(m: Mover, x: number, y: number, z: number, yaw?: number): Mover;
export function stepMover(m: Mover, push: Push, world: Place, dt: number, t?: any): Mover;
export function createClimber(): Climber;
export function stepPerson(c: Climber, m: Mover, push: Push, world: Place, dt: number, t?: any): Mover;
export function findClimb(m: Mover, push: Push, world: Place, list?: Climbable[]): Offer;
export function markClimb(list: any[]): Climbable[];
export const WORDS: Record<string, string>;
export type Point3 = { x: number; y: number; z: number };
export type Sense = { ground?: Ground | null; look?: Point3 | null; hand?: ((Point3 & { w?: number }) | null)[]; foot?: ((Point3 & { w?: number }) | null)[] };
export type How = { upper?: boolean; then?: string | null; half?: number; from?: number; speed?: number; mirror?: boolean; hold?: boolean };
export type Moves = { get(name: string): any; readonly real?: Record<string, any> | null; more?(): unknown; has(name: string): boolean; need(name: string): Promise<any>; core(): Promise<void>; ahead(...names: string[]): Promise<any> };
export type Person = { rig: any; moves: Moves; body: any; ready: Promise<void>; scale: number; update(m: Mover, dt: number, env?: Sense, detail?: number): void; play(name: string, how?: How): boolean; stop(): void };
export function createPerson(frame: any, o?: { sex?: string; rename?: (name: string) => string; base?: string; any?: boolean; classic?: boolean; get?: (url: string) => Promise<ArrayBuffer> }): Person | null;
export function ownMove(p: Person, name: string, o: { seconds: number; fps?: number; loop?: boolean; feet?: boolean; pose(t: number): void }): unknown;
export function stand(frame: any, m: Mover): void;
export function detailFor(metres: number, phone?: boolean): 0 | 1 | 2;
export function heard(body: any, m: Mover, to: (what: string, foot?: number) => void): void;
export function movesFor(sex: string, rig: any, o?: any): Moves;
export function movesFrom(url: string): void;
export function moveNames(all?: boolean): Record<string, string[]>;
export function moveFile(name: string, sex: string, base?: string): string;
export type Line = { from: 'R' | 'M' | 'Q'; group: string; loop?: number; kind?: string; src?: string; needs?: string; is: 'good' | 'fix' | 'off'; why?: string };
export const LIBRARY: Record<string, Line>;
export const ANIMALS: Record<string, Record<string, number>>;
export function animalFile(animal: string, move: string, base?: string): string;
export function carried(m: Mover, now: { x: number; y: number; z: number; yaw: number; air?: boolean; swim?: boolean; crouch?: boolean }, dt: number): Mover;
export function chase(m: Mover, to: { x: number; y?: number; z: number; yaw?: number; speed?: number; jump?: boolean }, world: Place, dt: number, step: typeof stepMover): Mover;
export function towards(m: Mover, to: { x: number; z: number }, o?: { near?: number; run?: number; sprint?: number; pace?: number }): Push;
export type Camera = { yaw: number; pitch: number; arm: number; y: number | null; eye: number[]; aim: number[]; fov: number; looked: number };
export function createCamera(yaw?: number, pitch?: number): Camera;
export function stepCamera(c: Camera, m: Mover, world: { ground?: Ground; clear?: (from: number[], to: number[]) => number }, dt: number, o?: { back?: number; side?: number; high?: number; first?: number; behind?: boolean }): Camera;
export function look(c: Camera, yaw: number, pitch: number): void;
export const VIEW: Record<string, number>;
export function strideAt(speed: number): number;
/** The cloth of a figure without a skeleton (figure.mjs). */
export class Robe { back: number; side: number; twist: number; wide: number; lean: number; roll: number; phase: number; stride: number; bob: number; speed: number; far: number; air: boolean; vx: number; vy: number; vz: number; readonly still: boolean; step(at: { x: number; y: number; z: number; ry: number; air?: boolean }, dt: number): Robe }
export function drape(r: Robe, out: Float32Array, rest: Float32Array, at: readonly number[], top?: number, high?: number, on?: boolean): void;
export type LegAngles = { thigh: number; shin: number; foot: number; side: number };
export class Legs { constructor(o: { hip: number; wide: number; thigh: number; shin: number }); drop: number; angles: LegAngles[]; foot: { x: number; y: number; z: number; t: number; swing?: boolean }[]; step(at: { x: number; y: number; z: number; ry: number }, r: Robe, dt: number, ground?: ((x: number, z: number) => number) | null): Legs }
export function bendLeg(a: LegAngles, thigh: number, shin: number, rest: Float32Array, normal: Float32Array, out: Float32Array, outN: Float32Array): void;
export const CHOSEN: Record<string, string>;
/** The two sets of recorded moves: which one is worn, and how often it changed. */
export const SET: { now: string; turn: number }; export const SETS: readonly string[]; export const STANDARD: string;
/** Everybody goes over to the other set while they walk; true once it is worn. */
export function useSet(set: string): Promise<boolean>;
export function fetchMove(path: string): Promise<unknown>;
export type Way = { id: string; name: string; line: string; group: string; walk: string | null; run: string | null; idle: string | null };
export const WAYS: readonly Way[];
export function wayOf(id: string): Way;
export function wearWay(p: Person, id: string): Promise<boolean>;
/** How the camera answers the body; still: nothing of it (less motion). */
export const FEEL: { on: boolean; still: boolean; [k: string]: unknown };
export type BreathPhase = { word: string; s: number; at: number; open?: 'left' | 'right' | 'none'; from: Record<string, number>; to: Record<string, number> };
export type Breath = { id: string; name: string; base: string; hands: 'belly' | 'chest' | 'both' | 'rest' | 'nose' | 'ears' | 'knees' | 'rise'; eyes?: boolean; /** Chin a little down (radians). */ tuck?: number; care?: string; seconds: number; phases: BreathPhase[] };
export type BreathNow = { word: string; open: 'left' | 'right' | 'none'; belly: number; chest: number; arms: number; lean: number; mouth: number };
export const BREATHS: readonly Breath[];
export const CARE: string;
export function breathAt(b: Breath, t: number): BreathNow;
