// Lemurian linen travelers: pinned Rocketbox body (MIT) + Lemuria linen texture pass + 13-clip motion.
// The pendant and cuff are left out until the project owner approves their public redistribution.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildHumanPilot, readPilotGlb, higherSelfClipNames} from '../../src/avatar-pack/avatar-pilot.mjs';
import {dressHigherSelf, higherSelfVariants} from './higher-self-dress.mjs';
import {embedCharacterRegions} from './character-regions.mjs';

function bodyTexture(glb, want) {
  const jl = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + jl)), bin = glb.subarray(28 + jl);
  const img = j.images.find((i) => (i.name || '').includes(want) || (i.uri || '').includes(want));
  if (!img) throw Error('Body texture ' + want + ' not found');
  const bv = j.bufferViews[img.bufferView], s = bv.byteOffset || 0;
  return bin.subarray(s, s + bv.byteLength);
}

export async function buildAvatars({cache, out, app, repo}) {
  const stock = JSON.parse(readFileSync(join(app, 'src/avatar-pack/data/stock-human-avatars.v1.json'), 'utf8'));
  const tex = join(cache, 'linen'); mkdirSync(tex, {recursive: true});
  const src = (id) => readFileSync(join(cache, stock.assets.find((a) => a.id === higherSelfVariants[id].stock).name));
  writeFileSync(join(tex, 'm006_body_color.png'), bodyTexture(src('masculine'), 'm006_body_color'));
  writeFileSync(join(tex, 'f007_body_color.png'), bodyTexture(src('feminine'), 'f007_body_color'));
  writeFileSync(join(tex, 'm006_head_color.png'), bodyTexture(src('masculine'), 'm006_head_color'));
  writeFileSync(join(tex, 'f007_head_color.png'), bodyTexture(src('feminine'), 'f007_head_color'));
  writeFileSync(join(tex, 'm006_opacity_color.png'), bodyTexture(src('masculine'), 'm006_opacity_color'));
  writeFileSync(join(tex, 'f007_opacity_color.png'), bodyTexture(src('feminine'), 'f007_opacity_color'));
  process.stdout.write('Linen textures and character regions … ');
  execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-I', join(repo, 'assets/source/higher-self/linen_wardrobe.py'), join(tex, 'm006_body_color.png'), join(tex, 'f007_body_color.png'), tex, '--regions', join(tex, 'm006_head_color.png'), join(tex, 'f007_head_color.png'), join(tex, 'm006_opacity_color.png'), join(tex, 'f007_opacity_color.png')], {stdio: ['ignore', 'ignore', 'inherit']});
  console.log('ok');
  const dir = join(out, 'assets/avatars'); mkdirSync(dir, {recursive: true});
  for (const id of Object.keys(higherSelfVariants)) {
    const png = readFileSync(join(tex, `higher-self-${id}-linen.png`));
    const regions = {bodyPng: readFileSync(join(tex, `higher-self-${id}-body-regions.png`)), headPng: readFileSync(join(tex, `higher-self-${id}-head-regions.png`)), stats: JSON.parse(readFileSync(join(tex, `higher-self-${id}-regions.json`), 'utf8'))};
    const build = () => embedCharacterRegions(dressHigherSelf(buildHumanPilot(new Uint8Array(src(id))), {bodyColorPng: png}), regions);
    const glb = build();
    assert.deepEqual(glb, build(), 'non-deterministic build');
    const {doc} = readPilotGlb(glb);
    assert.deepEqual(doc.animations.map((x) => x.name), higherSelfClipNames);
    assert.equal(doc.asset.extras.higherSelf.accessories.length, 0, 'jewellery must not be included');
    assert.equal(doc.asset.extras.lemuriaCharacter?.version, 1, 'character regions missing');
    writeFileSync(join(dir, `lemurian-linen-${id}.glb`), Buffer.from(glb));
    console.log(`Lemurian linen ${id}: ${glb.length} bytes, ${doc.animations.length} clips, ${doc.skins[0].joints.length} joints`);
  }
  copyFileSync(join(repo, 'assets/export/assets/rocketbox-license.txt'), join(dir, 'ROCKETBOX-LICENSE.txt'));
}
