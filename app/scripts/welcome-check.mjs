// A partner's sealed character in the real game, with an invented one: a violet figure made here from Lemuria's own body, sealed with a new key each run.
// It must be worn in every world, keep its key to itself, and change nothing for anybody without a link.
// Usage (after `npm run assets && npm run build`): node scripts/welcome-check.mjs [computer|phone] ; DIST=<folder> OUT=<folder>.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
import {seal} from './welcome-seal.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = normalize(process.env.DIST ?? join(app, 'dist')), out = process.env.OUT ?? join(app, 'test-results/welcome'); mkdirSync(out, {recursive: true});

/** The body with two poses of its own, named as on the map, and something in the hand that is only for one of the map's poses. */
function invented() {
  const b = readFileSync(join(dist, 'assets/avatars/lemurian-linen-masculine.glb')), n = b.readUInt32LE(12), d = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(20 + n);
  d.animations = [['Idle', 'idle'], ['Wave', 'bow']].map(([from, name]) => ({...d.animations.find((a) => a.name === from), name}));
  for (const m of d.materials) (m.pbrMetallicRoughness ??= {}).baseColorFactor = [.62, .4, 1, 1];
  const hand = d.nodes.find((x) => x.name === 'RightHand'); hand.children.push(d.nodes.length); d.nodes.push({name: 'Toy', mesh: d.meshes.length});
  const {POSITION, NORMAL, TEXCOORD_0} = d.meshes[0].primitives[0].attributes; d.meshes.push({name: 'Toy', primitives: [{...d.meshes[0].primitives[0], attributes: {POSITION, NORMAL, TEXCOORD_0}, targets: undefined}]});
  let j = Buffer.from(JSON.stringify(d)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + j.length + bin.length, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  return new Uint8Array(Buffer.concat([head, j, bin]));
}
const ID = 'inventedfigure00', BROKEN = 'inventedbroken00', meta = {v: 1, name: 'Nobody Atall', greeting: 'An invented greeting.'}, {file, key} = await seal(ID, meta, invented()), broken = await seal(BROKEN, meta, new Uint8Array(4000)), OWN = 'Your own.glb';
const sealed = {[`/welcome/${ID}.bin`]: file, [`/welcome/${BROKEN}.bin`]: broken.file};

const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'}, served = [];
const server = createServer((q, r) => {
  served.push(q.url + ' ' + JSON.stringify(q.headers)); const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (sealed[path]) { r.writeHead(200, {'content-type': 'application/octet-stream'}); r.end(sealed[path]); return; }
  let f = normalize(join(dist, path)); if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); }
  r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f));
});
await new Promise((k) => server.listen(0, k)); const base = 'http://localhost:' + server.address().port;
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {})});

async function size(name, viewport, touch) {
  served.length = 0; const said = [], fresh = async () => {
    const c = await browser.newContext({viewport, hasTouch: touch, isMobile: touch, serviceWorkers: 'block'}), p = await c.newPage(); p.setDefaultTimeout(60000);
    await c.route((u) => u.hostname !== 'localhost', (r) => { said.push('OUT ' + r.request().url() + ' ' + (r.request().postData() ?? '')); return r.abort(); });
    p.on('console', (m) => said.push(m.text())); p.on('pageerror', (e) => said.push('ERROR ' + e.message)); p.on('request', (r) => said.push('ASK ' + r.url() + ' ' + JSON.stringify(r.headers()) + (r.postData() ?? ''))); return {c, p};
  };
  const step = async (words, f) => { const t = Date.now(); await f(); console.log(`ok ${name}: ${words} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };
  const worn = (p, who, ms = 90000) => p.waitForFunction((w) => [...document.querySelectorAll('canvas')].some((c) => c.dataset.renderedAvatar === w), who, {timeout: ms}).catch(async (e) => { throw Error(`not worn: ${who}, but ${await p.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => c.dataset.renderedAvatar).join())} at ${p.url()}: ${e.message.split('\n')[0]}`); });
  const looks = async (p) => { await ui.ready(p); await ui.show(p, 'character', 'look'); await p.waitForTimeout(400); const r = await ui.rows(p); return r; };
  const land = async (p) => { await ui.ready(p); await ui.walking(p); };

  let {c, p} = await fresh();
  await step('without a link nothing is asked for and nothing is offered', async () => {
    await p.goto(base + '/sanctuary'); await land(p); await worn(p, 'aarav-pilot.glb'); assert.ok(!(await looks(p)).some((r) => r.id === 'own')); assert.ok(!served.some((s) => s.startsWith('/welcome/')));
    assert.equal(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('welcome')).length), 0);
  });
  await step('a wrong key: the usual character, no trace of the link', async () => {
    await p.goto('about:blank'); await p.goto(`${base}/sanctuary#welcome=${ID}.${'A'.repeat(43)}`); await land(p); assert.equal(p.url(), base + '/sanctuary'); await worn(p, 'aarav-pilot.glb'); assert.ok(!(await looks(p)).some((r) => r.id === 'own'));
    assert.equal(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('welcome')).length), 0);
  });
  await step('a file that opens but holds no usable model: the usual character', async () => {
    await p.goto('about:blank'); await p.goto(`${base}/sanctuary#welcome=${BROKEN}.${broken.key}`); await land(p); await worn(p, 'aarav-pilot.glb');
  });
  await step('the link pasted into the open game opens the character', async () => {
    await p.goto(`${base}/sanctuary#welcome=${ID}.${key}`); await worn(p, OWN); assert.equal(p.url(), base + '/sanctuary'); await c.close();
  });
  ({c, p} = await fresh());
  await step('the link opens the character, and the key has left the address', async () => {
    await p.goto(`${base}/sanctuary#welcome=${ID}.${key}`, {waitUntil: 'commit'}); await ui.ready(p); assert.equal(p.url(), base + '/sanctuary'); await worn(p, OWN); await land(p); await p.waitForTimeout(1500); await p.screenshot({path: join(out, name + '-sanctuary.png')});
  });
  await step('it walks with a real step', async () => {
    const shown = () => p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find((c) => c.dataset.renderedAvatar); return {...c.dataset}; }), before = await shown();
    await p.keyboard.down('w'); await p.waitForFunction(() => [...document.querySelectorAll('canvas')].some((c) => c.dataset.renderedClip === 'Walk' && +c.dataset.renderedWalkFrames > 3 && c.dataset.renderedPoseChanged === 'true')); await p.screenshot({path: join(out, name + '-walk.png')}); await p.keyboard.up('w');
    assert.notEqual((await shown()).renderedZ, before.renderedZ);
  });
  await step('under Character it stands as "Your own", chosen', async () => {
    const own = (await looks(p)).find((r) => r.id === 'own'); assert.match(own.text, /Your own.*Only on this device/); assert.equal(await p.evaluate(() => window.__lemuriaMenu.chosen), 'own'); await p.waitForTimeout(1200); await p.screenshot({path: join(out, name + '-character.png')});
    assert.ok(!(await p.evaluate(() => document.documentElement.innerHTML + window.__lemuriaMenu.root.innerHTML)).includes('Nobody Atall'));
  });
  await step('it comes back without the link, in every world that shows a body', async () => {
    // Skysea and the Masterworks are seen through one's own eyes: no body is drawn there, whoever plays.
    for (const [id, path] of [['courtyard', '/portal?depth=world'], ['gallery', '/worlds'], ['future-earth', '/worlds/future-earth'], ['black-mountain', '/worlds/black-mountain'], ['residences', '/worlds/residences'], ['village', '/worlds/village'], ['resort', '/worlds/resort'], ['estates', '/worlds/estates'], ['living-earth', '/worlds/living-earth']]) {
      await p.goto(base + path); await ui.ready(p);
      if (/residences|village|resort|estates/.test(id)) await p.getByRole('button', {name: /^(Visit|Enter|Walk) /}).or(p.getByRole('link', {name: /^(Visit|Enter|Walk) /})).first().click();
      await worn(p, OWN, 60000); await p.waitForTimeout(1500); await p.screenshot({path: join(out, `${name}-${id}.png`)}); console.log('   ' + id);
    }
  });
  await step('another pick wins and stays, and the own character can be put on again', async () => {
    await p.goto(base + '/sanctuary'); await worn(p, OWN); await looks(p);
    await ui.pick(p, 'figure'); await p.waitForFunction(() => ![...document.querySelectorAll('canvas')].some((c) => c.dataset.renderedAvatar)); await p.waitForTimeout(1500); await p.screenshot({path: join(out, name + '-figure.png')});
    await ui.pick(p, 'aarav'); await worn(p, 'aarav-pilot.glb'); await p.reload(); await worn(p, 'aarav-pilot.glb'); await looks(p);
    await ui.pick(p, 'own'); await worn(p, OWN); assert.equal(await p.evaluate(() => window.__lemuriaMenu.chosen), 'own'); await p.reload(); await worn(p, OWN);
  });
  const all = said.join('\n') + served.join('\n'); assert.ok(!all.includes(key) && !all.includes(broken.key), 'the key was sent or logged'); assert.ok(!all.includes('Nobody'), 'the name was sent or logged'); assert.deepEqual(said.filter((s) => s.startsWith('ERROR')), []);
  console.log(`ok ${name}: the key and the name are in none of ${said.length + served.length} requests and messages`); await c.close();
}
const sizes = {computer: [{width: 1366, height: 768}, false], phone: [{width: 390, height: 844}, true]}; let failed = false;
for (const [k, v] of Object.entries(sizes)) if (!process.argv[2] || process.argv[2] === k) await size(k, ...v).catch((e) => { failed = true; console.log(`FAIL ${k}: ${e.message}`); });
await browser.close(); server.close(); if (failed) process.exitCode = 1; else console.log('Welcome passed.');
