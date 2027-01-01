// The animals of the land: bodies for app/src/animals/, finished and packed. Run by hand when a body changes:
//   node scripts/assets/animal-bodies.mjs <folder>        (the map keeps them in twin/assets/animals/)
// Sources, each pinned by commit and SHA-256 in animal-bodies.sha.json (--pin writes it):
// - Microsoft Rocketbox bodies (MIT), without movement: every move is made in rocketbox-animals.mjs, so that no hoof slides.
// - Mesh2Motion bodies and moves (CC0): the fox and the bear (their panda in another coat).
// The coats are toned here: a mule deer is greyer than a roe deer, a black bear has a brown muzzle.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {Logger, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup, meshopt, prune, resample} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import {download} from './download.mjs';
import {MCOMMIT} from '../movement/build-moves.mjs';
import {parse, pinned} from './rocketbox-clips.mjs';
import {TWO, rig, write} from './rocketbox-animals.mjs';

const ALL = ['Idle', 'Idle_2', 'Walk', 'Eating', 'Run', 'Lie', 'Sleep', 'Call'], BIRD = {two: true, kneel: [.3, 26], px: 512};
/** name -> folder, texture, gait (see rocketbox-animals.mjs), `px` the coat's size, `coat` [gain r, g, b, gamma, saturation]. */
export const BODIES = {
  hen: {at: 'Bird_Chicken_Brown_01', skin: 'chicken_brown', beat: .55, reach: 1, ...BIRD, run: {beat: .3, reach: 1.5}},
  'hen-white': {at: 'Bird_Chicken_White_01', skin: 'chicken_white', beat: .55, reach: 1, ...BIRD, run: {beat: .3, reach: 1.5}},
  rooster: {at: 'Bird_Rooster_Brown_01', skin: 'rooster_brown', beat: .62, reach: 1, ...BIRD, run: {beat: .32, reach: 1.5}},
  drake: {at: 'Bird_Duck_Male_01', skin: 'duck_male', beat: .5, reach: .95, ...BIRD, run: {beat: .3, reach: 1.3}},
  duck: {at: 'Bird_Duck_Female_01', skin: 'duck_female', beat: .5, reach: .95, ...BIRD, run: {beat: .3, reach: 1.3}},
  goose: {at: 'Bird_Goose_White_01', skin: 'goose_white', beat: .75, reach: .95, ...BIRD, run: {beat: .4, reach: 1.3}},
  pig: {at: 'Pig_Pink_01', skin: 'Pig_pink', beat: .8, reach: .9, px: 512, run: {beat: .42, reach: 1.5}},
  sheep: {at: 'Sheep_White_01', skin: 'sheep_white', beat: .95, reach: .95, px: 512, run: {beat: .46, reach: 1.7}},
  goat: {at: 'Goat_White_01', skin: 'goat_white', beat: .9, reach: 1.1, px: 512, run: {beat: .45, reach: 1.9}},
  cow: {at: 'Cow_Brown_01', skin: 'cow_brown', beat: 1.5, reach: .98, px: 1024, run: {beat: .7, reach: 1.5}},
  'cow-black': {at: 'Cow_Black_01', skin: 'cow_black', beat: 1.5, reach: .98, px: 1024, run: {beat: .7, reach: 1.5}},
  donkey: {at: 'Donkey_Grey_01', skin: 'donkey_gray', beat: 1.15, reach: .9, tail: 72, px: 1024, run: {beat: .5, reach: 1.7}},
  horse: {at: 'Horse_LightBrown_01', skin: 'horse_lightbrown', beat: 1.25, reach: 1.12, tail: 78, tuck: .5, px: 1024, run: {beat: .5, reach: 2.1}},
  dog: {at: 'Dog_GermanShepard_01', skin: 'shepherd_dog', beat: .62, reach: .85, px: 1024, run: {beat: .4, reach: 2}, clips: [...ALL, 'Sit']},
  deer: {at: 'Deer_Roe_Tabby_01', skin: 'roe_deer_tabby', beat: 1.05, reach: .95, px: 1024, coat: [1.16, 1.1, 1.08, .74, .72], carry: 42, run: {beat: .5, reach: 2.3, pitch: 8, bob: .12}, clips: ALL.filter((n) => n !== 'Call')},
};
const F = 'fox/animations/';
/** Bodies that come with their moves. moves: our name -> their file. */
export const MOVING = {
  fox: {body: 'fox/model.glb', paint: 'fox', moves: {Idle: F + 'idle.glb', Idle_2: F + 'idle-alert.glb', Walk: F + 'walk.glb', Trot: F + 'trot.glb', Run: F + 'run.glb', Sit: F + 'sit.glb', Sleep: F + 'sleep.glb', Bow: F + 'play-bow.glb'}},
  bear: {body: 'fox/variations/panda.glb', paint: 'bear', moves: {Idle: F + 'idle-alert.glb', Idle_2: F + 'idle.glb', Walk: F + 'walk.glb', Run: F + 'run.glb', Sit: F + 'sit.glb', Sleep: F + 'sleep.glb', Scratch: F + 'scratch-ear.glb'}},
};
const LOCK = new URL('./animal-bodies.sha.json', import.meta.url), sha = (b) => createHash('sha256').update(b).digest('hex');
const COAT = `import sys
from PIL import Image
import numpy as np
src,dst,px,r,g,b,gam,sat=sys.argv[1:9]
im=Image.open(src).convert("RGB").resize((int(px),int(px)),Image.LANCZOS); a=np.asarray(im).astype(float)/255
a=a**float(gam); l=a@[.3,.59,.11]; a=l[...,None]+(a-l[...,None])*float(sat); a=a*[float(r),float(g),float(b)]
Image.fromarray((a.clip(0,1)*255).astype("uint8")).save(dst,quality=84,subsampling=0)`;

// The fox of these hills is grey with rust on its legs; the bear is the panda in a black coat.
const PAINT = `import sys,io
from PIL import Image,ImageFilter
import numpy as np
kind,src,dst=sys.argv[1:4]; im=Image.open(src).convert("RGB"); im=im.resize((512,512),Image.LANCZOS) if kind=="fox" else im; a=np.asarray(im).astype(float)/255
R,G,B=a[...,0],a[...,1],a[...,2]; l=a@[.3,.59,.11]
if kind=="fox":
  g=np.random.default_rng(7); n=np.asarray(Image.fromarray((g.random((512,512))*255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.1))).astype(float)/255-.5
  fur=(R>G*1.25)&(l>.3); leg=(R>G*1.25)&(l<=.3); grey=np.stack([.43+n*.9,.405+n*.86,.375+n*.8],-1); rust=np.stack([.5+n*.4,.29+n*.25,.15+n*.15],-1); a=np.where(fur[...,None],grey,np.where(leg[...,None],rust,a*[.93,.9,.84]+n[...,None]*.12))
else: a=np.stack([.05+l*.055,.042+l*.046,.038+l*.04],-1)
Image.fromarray((a.clip(0,1)*255).astype("uint8")).save(dst,quality=86,subsampling=0)`;

export async function buildBodies({cache, out, pin = false, only, log = () => {}}) {
  mkdirSync(out, {recursive: true}); await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder}), want = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {}, got = {...want}, work = join(cache, 'animal-coats'); mkdirSync(work, {recursive: true});
  const check = (key, b) => { const h = sha(b); if (!pin && want[key] !== h) throw Error('Pinned source hash mismatch for ' + key); got[key] = h; return b; };
  const pack = async (name, doc, extras) => { doc.setLogger(new Logger(Logger.Verbosity.ERROR)).getRoot().getAsset().extras = extras; await doc.transform(resample(), dedup(), prune(), meshopt({encoder: MeshoptEncoder, level: 'medium'})); const b = Buffer.from(await io.writeBinary(doc)); writeFileSync(join(out, name + '.glb'), b); log(`${name.padEnd(10)} ${(b.length / 1024).toFixed(0)} KB`, JSON.stringify(extras)); return b.length; };
  let total = 0; const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  for (const [name, s] of Object.entries(BODIES)) { if (only && !only.includes(name)) continue;
    const base = `Animals/${s.at}/`, tga = `${base}Textures/${s.skin}_color.tga`, fbx = check(`${base}Export/${s.at}.fbx`, await pinned(cache, `${base}Export/${s.at}.fbx`, want[`${base}Export/${s.at}.fbx`])); check(tga, await pinned(cache, tga, want[tga]));
    const jpg = join(work, name + '.jpg'); execFileSync(python, ['-I', '-c', COAT, join(cache, 'rocketbox', tga.replaceAll('/', '__')), jpg, s.px, ...(s.coat ?? [1, 1, 1, 1, 1])].map(String));
    // a stride is as long as the legs can carry with every foot in its place
    let made, walk = s.reach, run = s.run.reach; for (let i = 0; i < 12; i++) { const body = rig(await parse(fbx), s.two ? TWO : undefined), spec = {...s, reach: walk, run: {...s.run, reach: run}}, of = (names) => write(body, spec, readFileSync(jpg), names).miss > .012; const long = of(['Walk']), far = of(['Run']); if (!long && !far) { made = write(body, spec, readFileSync(jpg), s.clips ?? ALL); break; } if (long) walk *= .94; if (far) run *= .92; }
    if (!made) throw Error(name + ': no stride fits these legs'); const {glb, miss, pace, height} = made;
    if (miss > .03) throw Error(`${name}: a foot misses its place by ${(miss * 100).toFixed(1)}% of the leg`);
    const doc = await io.readBinary(new Uint8Array(glb)), extras = doc.getRoot().getAsset().extras; total += await pack(name, doc, {pace: +pace.toFixed(3), run: +(extras.run ?? 0).toFixed(3), height: +height.toFixed(3), miss: +miss.toFixed(4)});
  }
  const mesh = async (path) => { const d = join(cache, 'mesh2motion'), f = join(d, path.replaceAll('/', '__')); mkdirSync(d, {recursive: true}); if (!existsSync(f)) { const r = await download(`https://raw.githubusercontent.com/Mesh2Motion/mesh2motion-app/${MCOMMIT}/static/assets/${path}`); if (!r.ok) throw Error('Download failed: ' + path); writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return check('mesh2motion/' + path, readFileSync(f)); };
  for (const [name, s] of Object.entries(MOVING)) { if (only && !only.includes(name)) continue;
    const doc = await io.readBinary(new Uint8Array(await mesh(s.body))), root = doc.getRoot(), buffer = root.listBuffers()[0], bone = new Map(root.listNodes().map((n) => [n.getName(), n])); root.listAnimations().forEach((a) => a.dispose());
    const coat = root.listTextures()[0], raw = join(work, name + '.raw'), jpg = join(work, name + '.jpg'); writeFileSync(raw, coat.getImage()); execFileSync(python, ['-I', '-c', PAINT, s.paint, raw, jpg]); coat.setImage(readFileSync(jpg)).setMimeType('image/jpeg'); for (const m of root.listMaterials()) m.setRoughnessFactor(.9).setMetallicFactor(0); for (const m of root.listMeshes()) for (const q of m.listPrimitives()) q.setAttribute('COLOR_0', null);
    for (const [clip, path] of Object.entries(s.moves)) { const from = (await io.readBinary(new Uint8Array(await mesh(path)))).getRoot().listAnimations()[0], a = doc.createAnimation(clip);
      for (const c of from.listChannels()) { const n = bone.get(c.getTargetNode()?.getName()); if (!n || c.getTargetPath() === 'scale') continue; const q = c.getSampler(), copy = (x) => doc.createAccessor().setType(x.getType()).setArray(x.getArray().slice()).setNormalized(x.getNormalized()).setBuffer(buffer); const p = doc.createAnimationSampler().setInput(copy(q.getInput())).setOutput(copy(q.getOutput())).setInterpolation(q.getInterpolation()); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(n).setTargetPath(c.getTargetPath()).setSampler(p)); } }
    total += await pack(name, doc, {});
  }
  if (pin) writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(got).sort()), null, 1) + '\n'); log(`together ${(total / 1e6).toFixed(2)} MB`); return total;
}
if (basename(process.argv[1] ?? '') === 'animal-bodies.mjs') { console.warn = () => {}; // the FBX loader names every texture it does not open
 
  await buildBodies({cache: join(import.meta.dirname, '../../.cache/asset-sources'), out: process.argv[2], pin: process.argv.includes('--pin'), only: process.env.ONLY?.split(','), log: (...a) => process.stdout.write(a.join(' ') + '\n')}); }
