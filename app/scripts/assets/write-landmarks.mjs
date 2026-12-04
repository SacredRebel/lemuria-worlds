// Writes the seven scenic landmarks from the project's deterministic landmark generator.
import {mkdirSync, writeFileSync} from 'node:fs';
import {worldIds, landmarkGlb} from './world-landmark-generator.mjs';
const dir = new URL('../../../assets/export/worlds/landmarks/', import.meta.url);
mkdirSync(dir, {recursive: true});
for (const id of worldIds) {
  const g = landmarkGlb(id);
  writeFileSync(new URL(id + '.glb', dir), g instanceof Uint8Array ? g : (g.glb ?? g.bytes));
}
