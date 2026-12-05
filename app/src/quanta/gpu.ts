// Quanta GPU renderer (WebGL2), original to lemuria-worlds. Each quantum is one instanced quad covering its
// 3.5-sigma ellipse; pass 1 adds (w*c, w) into a float target, pass 2 divides and dithers. Same maths as the CPU path.
import { NP, aaVar, type QuantaView } from './codec.js';

export interface QuantaGPU {
  maxSize: number; precision: string; renderer: string;
  draw(P: Float32Array, N: number, view: QuantaView): void;
  bench(P: Float32Array, N: number, OW: number, OH: number, view: QuantaView): number;
  sync(): void; read(w: number, h: number): Uint8Array;
  /** True once the browser has taken the context away (memory pressure, driver reset): draw then produces nothing. */
  lost(): boolean;
}

export function makeGPU(canvas: HTMLCanvasElement): QuantaGPU | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const f32 = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('EXT_float_blend');
  if (!f32 && !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const sh = (t: number, src: string) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (vs: string, fs: string) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const splat = prog(`#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec2 m; layout(location=2) in vec4 ax; layout(location=3) in vec4 col;
uniform vec2 o; uniform float k; uniform vec2 sz; out vec2 uv; out vec4 c;
void main(){ vec2 p = m + corner.x * ax.xy + corner.y * ax.zw; vec2 s = (p - o) * k;
  gl_Position = vec4(s.x / sz.x * 2.0 - 1.0, 1.0 - s.y / sz.y * 2.0, 0.0, 1.0); uv = corner * 3.5; c = col; }`, `#version 300 es
precision highp float; in vec2 uv; in vec4 c; out vec4 o;
void main(){ float q = dot(uv, uv); if (q > 12.25) discard; float w = c.a * exp(-0.5 * q); o = vec4(c.rgb * w, w); }`);
  const resolve = prog(`#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float; uniform sampler2D t; out vec4 o;
void main(){ vec4 a = texelFetch(t, ivec2(gl_FragCoord.xy), 0); float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - 0.5; o = vec4(clamp(a.rgb / (a.a + 1e-6) + n / 255.0, 0.0, 1.0), 1.0); }`);
  const U = { o: gl.getUniformLocation(splat, 'o'), k: gl.getUniformLocation(splat, 'k'), sz: gl.getUniformLocation(splat, 'sz'), t: gl.getUniformLocation(resolve, 't') };
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
  ([[1, 2, 0], [2, 4, 8], [3, 4, 24]] as const).forEach(([l, n, off]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, off); gl.vertexAttribDivisor(l, 1); });
  gl.bindVertexArray(null);
  const maxT = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0], gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1], 4096);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(); let tw = 0, th = 0, inst = new Float32Array(0);
  function target(w: number, h: number) {
    if (w <= tw && h <= th) return;
    tw = Math.max(w, tw); th = Math.max(h, th);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, f32 ? gl.RGBA32F : gl.RGBA16F, tw, th, 0, gl.RGBA, f32 ? gl.FLOAT : gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('half-float target not supported');
  }
  target(16, 16);
  function upload(P: Float32Array, N: number, k: number) {
    if (inst.length < N * 10) inst = new Float32Array(N * 10);
    const av = aaVar(k);
    for (let i = 0; i < N; i++) {
      const o = i * NP, d = i * 10, c = Math.cos(P[o + 4]), s = Math.sin(P[o + 4]), v0x = Math.exp(2 * P[o + 2]), v0y = Math.exp(2 * P[o + 3]), sx = Math.sqrt(v0x + av), sy = Math.sqrt(v0y + av), ex = 3.5 * sx, ey = 3.5 * sy;
      inst[d] = P[o]; inst[d + 1] = P[o + 1]; inst[d + 2] = c * ex; inst[d + 3] = s * ex; inst[d + 4] = -s * ey; inst[d + 5] = c * ey;
      inst[d + 6] = P[o + 5]; inst[d + 7] = P[o + 6]; inst[d + 8] = P[o + 7]; inst[d + 9] = Math.exp(P[o + 8]) * Math.sqrt(v0x * v0y) / (sx * sy);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, N * 10), gl.DYNAMIC_DRAW);
  }
  function splatTile(N: number, ox: number, oy: number, k: number, w: number, h: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(splat);
    gl.uniform2f(U.o, ox, oy); gl.uniform1f(U.k, k); gl.uniform2f(U.sz, w, h);
    gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  function resolveTo(x: number, y: number, w: number, h: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(x, y, w, h); gl.useProgram(resolve);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.t, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    maxSize: maxT, precision: f32 ? 'float32' : 'float16',
    // draw onto the canvas (canvas.width x canvas.height must be <= maxSize)
    draw(P: Float32Array, N: number, view: QuantaView) {
      const w = canvas.width, h = canvas.height; target(w, h); upload(P, N, view.k);
      splatTile(N, view.ox, view.oy, view.k, w, h); resolveTo(0, 0, w, h);
    },
    // offscreen render of any size in tiles; returns ms after the GPU has finished
    bench(P: Float32Array, N: number, OW: number, OH: number, view: QuantaView) {
      const t0 = performance.now(), T = Math.min(maxT, 2048); target(Math.min(T, OW), Math.min(T, OH)); upload(P, N, view.k);
      for (let ty = 0; ty < OH; ty += T) for (let tx = 0; tx < OW; tx += T) splatTile(N, view.ox + tx / view.k, view.oy + ty / view.k, view.k, Math.min(T, OW - tx), Math.min(T, OH - ty));
      resolveTo(0, 0, 1, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t0;
    },
    lost: () => gl.isContextLost(),
    sync() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); },
    read(w: number, h: number) { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; },
    renderer: (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'WebGL2'; })()
  };
}
