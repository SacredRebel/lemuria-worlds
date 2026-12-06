export interface QuantaLevel { T: Float32Array; W: number; H: number }
export interface QuantaGrad { sse: number; G: Float32Array; Err: Float32Array | null }
export interface QuantaExec { setLevel(level: QuantaLevel): Promise<void>; grad(P: Float32Array, n: number, wantErr: boolean): Promise<QuantaGrad> }
export interface QuantaTick { P: Float32Array; n: number; it: number; total: number; mse: number; level: number; levels: number; W: number; H: number }
export function makeBand(T: Float32Array, W: number, H: number, y0: number, y1: number, npxTot: number): (P: Float32Array, N: number, wantErr: boolean) => QuantaGrad;
export function fitQuanta(levels: QuantaLevel[], N: number, iters: number, exec: QuantaExec, onTick?: ((t: QuantaTick) => void) | null, ctl?: { paused?: boolean; stop?: boolean }): Promise<{ P: Float32Array; n: number; mse: number } | null>;
export function inlineExec(): QuantaExec;
