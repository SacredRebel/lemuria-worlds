/** A decoded Quanta image: N quanta of 9 floats each (x, y, log sx, log sy, angle, r, g, b, log weight) in fit pixels. */
export interface QuantaImageData { P: Float32Array; N: number; W: number; H: number }
/** Screen pixel (sx, sy) maps to fit coordinates (ox + (sx + 0.5) / k, oy + (sy + 0.5) / k). */
export interface QuantaView { ox: number; oy: number; k: number }
export const NP: number, QB: number, HB: number, LS_LO: number, LS_HI: number, LA_LO: number, LA_HI: number, EPS: number, QMAX: number;
export const LUT: Float32Array;
export function encode(P: Float32Array, N: number, W: number, H: number): Uint8Array;
/** Accepts a partial file: only the complete quanta received so far are decoded. */
export function decode(bytes: Uint8Array): QuantaImageData;
export function aaVar(k: number): number;
export function render(P: Float32Array, N: number, OW: number, OH: number, view: QuantaView, out: Uint8ClampedArray | null, stripH?: number, plain?: boolean): { evals: number; stripBytes: number };
