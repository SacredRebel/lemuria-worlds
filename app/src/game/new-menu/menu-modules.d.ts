// The shared menu is plain JavaScript (the map uses the same files); what this game needs of it, in types.
declare module '*/menu/menu.mjs' {
  export const PARTS: string[];
  export function createMenu(o: {host: HTMLElement; game: object; style?: string}): Promise<import('./side').Menu>;
}
declare module '*/menu/keys.mjs' {
  export const KEYS: [string, string, string, string][];
  export const PAD: Record<string, string>;
  export const standard: () => Record<string, string>;
  export const nameOf: (code: string) => string;
}
declare module '*/menu/icons.mjs' {
  export const I: Record<string, string>;
  export const ic: (name: string) => string;
}
declare module '*/menu/worlds.mjs' {
  export type World = {id: string; name: string; line: string; colour: string; path: string; inside: [string, string][]; seeds?: string[]};
  export const WORLDS: World[];
  export const DOORS: string[];
  export const HOME: string;
  export const worldOf: (id: string) => World | null;
}
declare module '*/menu/shared.mjs' {
  export type Shared = {text?: number; calm?: boolean; strong?: boolean; sound?: number; look?: number; invert?: boolean; quality?: 'auto' | 'light' | 'full'; way?: string; last?: string; keys?: Record<string, string>};
  type Store = Pick<Storage, 'getItem' | 'setItem'> | null;
  export const SHARED: string;
  export const clean: (v: unknown) => Shared;
  export const readShared: (store?: Store) => Shared;
  export const writeShared: (patch: {[K in keyof Shared]?: Shared[K] | null}, store?: Store) => Shared;
  export const adoptOld: (store?: Store) => Shared;
  export const carry: (href: string, store?: Store, here?: string) => string;
  export const arrive: (href: string, store?: Store) => string | null;
  export const lookFactor: (n: number) => number;
  export const lookPart: (f: number) => number;
}
declare module '*/menu/doors.mjs' {
  export type DoorsRecord = {v: 1; open: Record<string, string>; /** What of a keeper's small task is done, as bits. */ part: Record<string, number>};
  type DoorStore = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'key' | 'length'>> | null;
  export const DOORS_KEY: string;
  export const CAMPAIGN: string;
  export const KEEPERS: Record<string, string>;
  export const GOOD_NEXT: string[];
  export const LOCKS: string[];
  export const cleanDoors: (v: unknown) => DoorsRecord;
  export const readDoors: (store?: DoorStore) => DoorsRecord;
  export const joinDoors: (a: DoorsRecord, b: DoorsRecord) => DoorsRecord;
  export const addDoors: (more: DoorsRecord, store?: DoorStore) => DoorsRecord;
  export const beenIn: (id: string, store?: DoorStore, now?: Date) => void;
  export const visitedBefore: (scope?: string, store?: DoorStore) => string[];
  export const openDoors: (scope?: string, store?: DoorStore) => Set<string>;
  export const GATEKEEPERS: {on: boolean};
  export const isFreed: (id: string, open: ReadonlySet<string>) => boolean;
  export const isOpenDoor: (id: string, open: ReadonlySet<string>) => boolean;
  export const nextDoor: (open: ReadonlySet<string>) => string | null;
}
declare module '*/menu/credits.mjs' {
  export const CREDITS: readonly {what: string; who: string; terms: string}[];
}
