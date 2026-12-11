// Gentle wind in the Sanctuary's foliage, added to the generated GLB's own foliage materials at runtime
// (no asset is replaced or re-exported). A few centimetres of sway that grows with height above the
// ground, so trunks, beds and paths stay still and walking and collisions are unchanged. One uniform per
// material, advanced once per frame; held at zero when the visitor prefers reduced motion.
import type {Material} from 'three';

export const FOLIAGE = /foliage|petals/i;
/** Peak sway in metres at full height (5 m above the ground and up). */
export const SWAY = 0.07;

export type Wind = {value: number};
type Shader = {uniforms: Record<string, unknown>; vertexShader: string};
/** Adds the sway once per material (glTF materials are cached across visits) and returns the material's wind
 * uniform, which the caller advances every frame. */
export function addFoliageWind(material: Material): Wind {
  const existing = material.userData.lemuriaWind as Wind | undefined;
  if (existing) return existing;
  const wind: Wind = {value: 0};
  material.userData.lemuriaWind = wind;
  material.onBeforeCompile = (shader: Shader) => {
    shader.uniforms.lemuriaWind = wind;
    shader.vertexShader = 'uniform float lemuriaWind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float lemuriaLift = clamp((position.y - 0.4) / 5.0, 0.0, 1.0);
      transformed.x += sin(lemuriaWind * 1.3 + position.x * 0.35 + position.z * 0.21) * ${SWAY.toFixed(3)} * lemuriaLift;
      transformed.z += cos(lemuriaWind * 1.1 + position.z * 0.31 - position.x * 0.17) * ${(SWAY * 0.7).toFixed(3)} * lemuriaLift;`);
  };
  material.customProgramCacheKey = () => 'lemuria-foliage-wind';
  material.needsUpdate = true;
  return wind;
}
