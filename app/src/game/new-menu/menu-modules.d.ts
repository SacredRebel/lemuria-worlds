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
  export const ic: (name: string) => string;
}
