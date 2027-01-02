/** Low / High: High adds post-processing, soft shadows and the environment light; Low keeps the plain view. LivingEarth sets it from the Detail setting. */
export type Quality = 'low' | 'high';
let level: Quality = 'low';
export const quality = () => level;
export const setQuality = (q: Quality) => { level = q; };

/** Graphics that share the CPU's memory or run in software: integrated laptop chips, software renderers, phone GPUs. */
export const WEAK_GPU = /intel|uhd|iris|swiftshader|llvmpipe|softpipe|microsoft basic|mali|adreno|powervr/i;
/** No graphics chip at all: the processor draws every point of the picture (graphics acceleration switched off, a remote desktop, a test machine). */
export const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|microsoft basic/i;
let renderer: string | null = null;
/** The graphics chip's name, read once from a throwaway WebGL context ('' when the browser hides it). */
export function gpuName(): string {
  if (renderer !== null) return renderer;
  renderer = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* no WebGL: the Canvas will say so itself */ }
  return renderer;
}
const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
/** What 'auto' picks: Low on narrow screens, on four cores or fewer, on weak or software graphics, and on an iPhone or iPad (Apple GPU with touch). */
export function autoQuality(screen = { width: window.innerWidth, cores: navigator.hardwareConcurrency ?? 8, gpu: gpuName(), touch: coarse() }): Quality {
  return screen.width < 760 || screen.cores <= 4 || WEAK_GPU.test(screen.gpu) || (screen.touch && /apple gpu/i.test(screen.gpu)) ? 'low' : 'high';
}
