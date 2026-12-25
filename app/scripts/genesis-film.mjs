// The Genesis film, shot in the real game: the built app is served locally, a camera follows docs/film/genesis-shots.json,
// and each frame is one exact step of the game's own clock. Titles are drawn by the browser, the music is written by
// genesis-score.mjs, ffmpeg joins them. No picture, video or sound model and no outside service is used.
// A shot whose place is not in the built world is left out and named in the manifest; nothing stands in for it.
// Usage: npm run build, then: node scripts/genesis-film.mjs [--size 1280x720] [--fps 24] [--jobs 2] [--only 03-sunrise,04-gateway]
//   [--draft] (640x360, 6 fps)  [--stills] (3 frames a shot and a contact sheet, no film)  [--no-social]  [--fresh]  [--dist <folder>]  [--verify <shot>]
// Output, never committed: test-results/media/genesis/<size>-<fps>/genesis.mp4, genesis-social.mp4, contact.jpg, manifest.json
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {score} from './genesis-score.mjs';

const args = process.argv.slice(2), has = (n) => args.includes('--' + n), arg = (n, or) => { const i = args.indexOf('--' + n); return i < 0 ? or : args[i + 1]; };
const app = fileURLToPath(new URL('..', import.meta.url)), dist = resolve(arg('dist', join(app, 'dist'))), draft = has('draft'), stills = has('stills');
const [W, H] = arg('size', draft ? '640x360' : '1280x720').split('x').map(Number), FPS = Number(arg('fps', draft ? 6 : 24)), JOBS = Number(arg('jobs', 2)), only = arg('only', '')?.split(',').filter(Boolean);
if (!(W > 0 && H > 0 && FPS > 0 && JOBS > 0) || W % 2 || H % 2) throw Error('Size, fps and jobs must be positive, and the size even');
const film = JSON.parse(readFileSync(join(app, '../docs/film/genesis-shots.json'), 'utf8')), worldFile = join(dist, 'worlds/living-earth/world.json');
if (!existsSync(worldFile)) throw Error('Build the app first: npm run assets && npm run build');
const world = JSON.parse(readFileSync(worldFile, 'utf8')), out = join(app, 'test-results/media/genesis', (stills ? 'stills-' : '') + W + 'x' + H + '-' + FPS);
const sha = (v) => createHash('sha256').update(v).digest('hex'), build = sha(readFileSync(join(dist, 'index.html')) + sha(readFileSync(worldFile))).slice(0, 12);
if (has('fresh')) rmSync(out, {recursive: true, force: true}); mkdirSync(out, {recursive: true});
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], {stdio: ['ignore', 'inherit', 'inherit']});

// ---- The game and the Earth page, served on this machine only ----
const TYPES = {'.html': 'text/html', '.js': 'text/javascript','.wasm':'application/wasm', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png'};
const mods = join(app, 'node_modules'), EARTH = {'/film/three.module.js': 'three/build/three.module.js', '/film/three.core.js': 'three/build/three.core.js', '/film/earth.jpg': 'three-globe/example/img/earth-blue-marble.jpg', '/film/water.png': 'three-globe/example/img/earth-water.png'};
const server = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/film/blank') { r.writeHead(200, {'content-type': 'text/html'}); return r.end('<!doctype html><body style="margin:0;background:#000"><script type="importmap">{"imports":{"three":"/film/three.module.js"}}</script>'); }
  let f = EARTH[p] ? join(mods, EARTH[p]) : resolve(join(dist, p)); if (!EARTH[p] && f !== dist && !f.startsWith(dist + sep)) { r.writeHead(403); return r.end(); }
  if (!existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html'); r.writeHead(200, {'content-type': TYPES[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f));
});
await new Promise((k) => server.listen(0, '127.0.0.1', k)); const site = 'http://localhost:' + server.address().port;

// ---- Places ----
const place = (on) => {
  if (on === 'world') return {x: 0, z: 0, yaw: 0, ground: true};
  if (world.grounds[on]) return {...world.grounds[on], yaw: 0, y: world.grounds[on].pad};
  const b = world.buildings.find((q) => q.id === on); if (b) return {x: b.x, z: b.z, yaw: b.yaw, y: b.pad, name: b.name ?? b.model, model: b.model};
  const a = world.areas.find((q) => q.id === on); return a ? {...a, yaw: 0, ground: true} : null;
};
const missing = (s) => [...(s.on ? [s.on] : []), ...(s.needs ?? [])].filter((id) => !place(id));
const lens = (fov, w, h) => w >= h ? fov : Math.min(88, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.45) * 180 / Math.PI);

// The film's garden was planted and its sanctuary laid out before the camera rolled; the labels on those shots say so.
const crops = ['sage', 'tomato', 'beans', 'squash', 'clover', 'yarrow', 'tomato', 'beans'];
const pieces = [['arch', 5, 11], ['arch', 5, 4], ['lantern', 4, 13], ['lantern', 9, 13], ['lantern', 4, 8], ['lantern', 9, 8], ['tree', 0, 0], ['tree', 12, 0], ['tree', 0, 9], ['tree', 12, 9], ['water', 6, 1], ['bench', 2, 5], ['bench', 10, 5], ['table', 10, 2], ['planter', 1, 3], ['planter', 2, 12], ['planter', 10, 12], ['stones', 4, 1], ['stones', 9, 1], ['birdhouse', 0, 5], ['path', 6, 5], ['path', 7, 6], ['path', 6, 7], ['path', 7, 8], ['path', 6, 9], ['path', 7, 10], ['path', 7, 12], ['flowers', 3, 13], ['flowers', 10, 13], ['flowers', 3, 8], ['flowers', 10, 8], ['flowers', 3, 9], ['flowers', 10, 9], ['flowers', 3, 10], ['flowers', 10, 10], ['flowers', 2, 7], ['flowers', 11, 7], ['flowers', 5, 2], ['flowers', 8, 2], ['flowers', 5, 1], ['flowers', 8, 1], ['flowers', 0, 12], ['flowers', 13, 12], ['flowers', 1, 13], ['flowers', 12, 13]];
const SAVE = JSON.stringify({version: 1, plot: {name: 'Quiet Oak', ground: 'clover', accent: 'terracotta', items: pieces.map(([piece, x, z]) => ({piece, x, z, turn: 0}))}, comfort: {detail: 'rich', reduced: false, guide: false}, learned: ['look', 'move', 'talk'], garden: {day: 6, clock: 20, beds: crops.map((crop, i) => ({crop, growth: [1, .9, .8, 1, .95, 1, .7, 1][i], health: 1, water: .7, life: .7, mulch: .6}))}});

async function gamePage(browser, w, h, hud) {
  const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1}); await context.route(/^https:\/\//, (r) => r.abort());
  await context.addInitScript((s) => { localStorage.setItem('lemuria:living-earth:v1:guest', s); }, SAVE);
  const page = await context.newPage(), flight = {n: 0, errors: []}; page.on('request', () => flight.n++); for (const e of ['requestfinished', 'requestfailed']) page.on(e, () => flight.n--); page.on('pageerror', (e) => flight.errors.push(e.message));
  await page.goto(site + '/worlds/living-earth?film=1'); await page.addStyleTag({content: '.earth{position:fixed!important;inset:0!important;z-index:9999}.earth[data-cinema]::before,.earth[data-cinema]::after{display:none!important}' + (hud ? '' : '.earth>:not(.earth-view){display:none!important}')});
  const go = page.getByRole('button', {name: /^(Start|Continue|Resume) Game$/, includeHidden: true}); await go.waitFor({state: 'attached', timeout: 90000}); await go.evaluate((b) => b.click());
  await page.waitForFunction(() => window.__livingEarthFilm, null, {timeout: 60000}); return {page, context, flight};
}
const still = async (flight) => { const until = Date.now() + 20000; while (flight.n > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 4)); };

/** Films one shot into `dir`. `part` is the range of seconds wanted; the clock always runs from the start of the shot. */
async function shoot(s, dir, w, h, fps, part, times) {
  const tag = sha(JSON.stringify([s, w, h, fps, part, times, build, film.standing])).slice(0, 16), done = join(dir, 'done.json');
  if (existsSync(done)) { const d = JSON.parse(readFileSync(done, 'utf8')); if (d.tag === tag) return {...d, kept: true}; }
  rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true}); const from = Date.now(), at = times ?? Array.from({length: Math.round((part[1] - part[0]) * fps)}, (_, i) => part[0] + i / fps);
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), low = [];
  const write = (i, url) => writeFileSync(join(dir, String(i).padStart(5, '0') + '.jpg'), typeof url === 'string' ? Buffer.from(url.slice(url.indexOf(',') + 1), 'base64') : url);
  let ready = 0, errors = [];
  try {
    if (s.kind === 'earth') {
      const page = await browser.newPage({viewport: {width: w, height: h}}); await page.goto(site + '/film/blank'); await page.evaluate(earthScene, [s.mode, s.seconds, w, h]); ready = Date.now();
      for (const [i, t] of at.entries()) write(i, await page.evaluate((q) => window.earthFrame(q), t));
    } else {
      const {page, flight} = await gamePage(browser, w, h, s.hud), film1 = (f, a) => page.evaluate(f, a);
      if (s.kind === 'world') {
        const o = place(s.on), c = Math.cos(o.yaw), n = Math.sin(o.yaw), put = ([x, y, z]) => ({x: o.x + x * c + z * n, z: o.z - x * n + z * c, y});
        // The player waits out of the picture; the land gathers around what the camera looks at, first and last key alike.
        const keys = s.keys.map((k) => ({...k, eye: put(k.eye), look: put(k.look), fov: lens(k.fov, w, h)}));
        const shot = (hs) => JSON.stringify({format: 'lemuria.living-earth.shot.v1', name: s.id, keys: keys.map((k, i) => ({...k, eye: {...k.eye, y: k.eye.y + hs[i][0]}, look: {...k.look, y: k.look.y + hs[i][1]}}))});
        const heights = () => o.ground ? film1((ks) => ks.map((k) => [window.__livingEarthFilm.height(k.eye.x, k.eye.z), window.__livingEarthFilm.height(k.look.x, k.look.z)]), keys) : keys.map(() => [o.y, o.y]);
        const load = async (t) => { if (!await film1((j) => window.__livingEarthFilm.shot(j), shot(hs))) throw Error(s.id + ': the game refused this shot'); await film1((q) => window.__livingEarthFilm.seek(q), t); await film1(() => window.__livingEarthFilm.settle()); await still(flight); };
        const hs = await heights();
        for (const t of [s.seconds, part[0]]) await load(t);
        for (let t = 0; t <= s.seconds; t += .25) { const near = await film1(([j, q]) => window.__livingEarthFilm.clear(j, q), [shot(hs), t]); if (near < .5) low.push(+t.toFixed(2)); }
      } else {
        await film1((p) => { const f = window.__livingEarthFilm; f.place(p.x, p.z, p.yaw); f.aim(p.yaw, p.pitch, p.zoom); }, s.start); await film1(() => window.__livingEarthFilm.settle()); await film1((p) => window.__livingEarthFilm.aim(p.yaw, p.pitch, p.zoom), s.start); await still(flight);
      }
      ready = Date.now(); let last = s.kind === 'play' ? 0 : part[0], moved = 0;
      const lead = s.kind === 'play' ? Array.from({length: Math.round(part[0] * fps)}, (_, i) => i / fps) : [], all = [...lead, ...at];
      for (const [i, t] of all.entries()) {
        // A play shot is stepped finely enough for the walking body, whatever the frame rate.
        if (s.kind === 'play') {
          const turns = [{at: 0, yaw: s.start.yaw}, ...s.moves.filter((m) => m.yaw !== undefined)], k = Math.max(0, turns.findLastIndex((m) => m.at <= t)), a = turns[k], b = turns[k + 1], u = b ? (t - a.at) / (b.at - a.at) : 0, yaw = a.yaw + ((b?.yaw ?? a.yaw) - a.yaw) * u * u * (3 - 2 * u);
          for (; moved < s.moves.length && s.moves[moved].at <= t + 1e-6; moved++) await film1((m) => { const f = window.__livingEarthFilm; if (m.hold) f.hold(m.hold); if (m.jump) f.jump(); }, s.moves[moved]);
          await film1(([y, p]) => window.__livingEarthFilm.aim(y, p), [yaw, s.start.pitch]);
          const dt = t - last, n = Math.max(1, Math.ceil(dt / .05)); if (n > 1) await film1(([d, k]) => window.__livingEarthFilm.step(d, k), [dt / n, n - 1]); last = t;
          const url = await film1((d) => window.__livingEarthFilm.frame(d, 'image/jpeg', .95), dt / n); if (i >= lead.length) write(i - lead.length, s.hud ? await page.screenshot({type: 'jpeg', quality: 95}) : url);
        } else {
          await film1((q) => window.__livingEarthFilm.seek(q), t); if (times) await film1(() => window.__livingEarthFilm.step(.12, 6));
          write(i, await film1((d) => window.__livingEarthFilm.frame(d, 'image/jpeg', .95), times ? 1 / fps : t - last)); last = t;
        }
        await still(flight);
      }
      errors = [...new Set(flight.errors)].slice(0, 5);
    }
  } finally { await browser.close(); }
  const d = {tag, id: s.id, frames: at.length, loadSeconds: (ready - from) / 1000, secondsPerFrame: +((Date.now() - ready) / 1000 / at.length).toFixed(3), insideSomething: low, errors};
  writeFileSync(done, JSON.stringify(d)); return d;
}

/** Runs in the page: Earth from the local NASA Blue Marble picture, with code-made stars, air and lights. */
async function earthScene([mode, seconds, w, h]) {
  const X = await import('three'), r = new X.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); r.setSize(w, h); r.toneMapping = X.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; document.body.append(r.domElement);
  const scene = new X.Scene(), cam = new X.PerspectiveCamera(w < h ? 58 : 34, w / h, .01, 200), at = (lat, lon, k = 1) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new X.Vector3(Math.cos(a) * Math.cos(b) * k, Math.sin(a) * k, -Math.cos(a) * Math.sin(b) * k); };
  const map = await new X.TextureLoader().loadAsync('/film/earth.jpg'); map.colorSpace = X.SRGBColorSpace; map.anisotropy = 8; scene.add(new X.Mesh(new X.SphereGeometry(1, 128, 96), new X.MeshStandardMaterial({map, roughness: .85})));
  const air = new X.ShaderMaterial({transparent: true, side: X.BackSide, blending: X.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 n,p;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 n,p;uniform vec3 sun;void main(){float e=dot(normalize(p-cameraPosition),n);float a=pow(clamp(e*2.2,0.,1.),2.4)*clamp(dot(n,sun)*1.4+.5,0.,1.);gl_FragColor=vec4(vec3(.32,.62,1.)*a*1.1,a);}', uniforms: {sun: {value: new X.Vector3()}}});
  scene.add(new X.Mesh(new X.SphereGeometry(1.045, 96, 64), air));
  let seed = 1111; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const stars = new Float32Array(2400 * 3); for (let i = 0; i < 2400; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - z * z); stars.set([q * Math.cos(a) * 90, z * 90, q * Math.sin(a) * 90], i * 3); }
  const sg = new X.BufferGeometry(); sg.setAttribute('position', new X.BufferAttribute(stars, 3)); scene.add(new X.Points(sg, new X.PointsMaterial({color: '#cfdcf2', size: 1.4, sizeAttenuation: false, transparent: true, opacity: .7})));
  const sun = new X.DirectionalLight('#fff3dd', mode === 'vision' ? 1.1 : 3.2), home = at(35.5, -119.5); sun.position.copy(at(18, mode === 'vision' ? -30 : -75, 10)); air.uniforms.sun.value.copy(sun.position).normalize(); scene.add(sun, new X.AmbientLight('#8fa9d8', mode === 'vision' ? .55 : .12));
  let lights = null; const N = 1111;
  if (mode === 'vision') {
    // 1,111 lights strewn over land by a fixed rule. They stand for a number, not for places.
    const img = new Image(); img.src = '/film/water.png'; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data, wet = px[((c.height >> 1) * c.width + (c.width * .1 | 0)) * 4] > 127, pts = [];
    while (pts.length < N) { const z = rnd() * 1.75 - .8, lat = Math.asin(z) * 180 / Math.PI, lon = rnd() * 360 - 180, i = (Math.floor((90 - lat) / 180 * c.height) * c.width + Math.floor((lon + 180) / 360 * c.width)) * 4; if ((px[i] > 127) !== wet) pts.push(at(lat, lon, 1.004)); }
    pts.sort((a, b) => a.distanceTo(home) - b.distanceTo(home)); const geo = new X.BufferGeometry().setFromPoints(pts); geo.setAttribute('k', new X.BufferAttribute(Float32Array.from(pts, (_, i) => i / N), 1));
    lights = new X.ShaderMaterial({transparent: true, depthWrite: false, blending: X.AdditiveBlending, uniforms: {t: {value: 0}, s: {value: h / 720}}, vertexShader: 'attribute float k;uniform float t,s;varying float a;void main(){a=clamp((t-k)*9.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*(7.+9.*(1.-smoothstep(0.,.12,t-k)));}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vec3(1.,.8,.42)*g*a*1.6,g*a);}'}); scene.add(new X.Points(geo, lights));
  }
  const ease = (u) => u * u * (3 - 2 * u);
  window.earthFrame = (t) => {
    const u = ease(Math.min(1, t / seconds)); let p;
    if (mode === 'approach') { p = at(12 + 23.5 * u, -60 - 59.5 * u, 4.6 * (1.42 / 4.6) ** u); } else p = at(30 - 14 * u, -119 + 75 * (t / seconds), 2.5 + 1.9 * u);
    cam.position.copy(p); cam.lookAt(0, 0, 0); if (lights) lights.uniforms.t.value = Math.max(0, (t - .6) / (seconds * .62)); r.render(scene, cam); return r.domElement.toDataURL('image/jpeg', .95);
  };
}

// ---- Words on the picture ----
async function overlays(shots, w, h, dir) {
  mkdirSync(dir, {recursive: true}); const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: w, height: h}}), u = Math.min(w, h) / 720, esc = (t) => t.replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c])), tall = h > w;
  for (const s of shots) {
    const body = s.kind === 'title'
      ? `<main><h1>${esc(film.title)}</h1><p>Heal the land. Elevate human life. Build a world that can replicate.</p><small>Black Mountain is a proposal. ${esc(film.standing.replace(/^A proposal\. /, ''))}<br>Filmed in the Living Earth game, except the two pictures of Earth. Buildings are concepts. Earth: NASA Blue Marble. Land: USGS elevation data. Music: original, made by code.</small></main>`
      : `<footer class="${s.hud ? 'hud' : ''}"><div>${s.caption ? `<h2>${esc(s.caption)}</h2>` : ''}<b>${esc(s.label)}</b></div>${s.kind === 'earth' ? '' : `<i>${esc(film.standing)}</i>`}</footer>`;
    await page.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;font-family:Inter,sans-serif;color:#fbf5e6;position:relative;overflow:hidden}footer{position:absolute;inset:auto 0 0;padding:${90 * u}px ${36 * u}px ${(tall ? 130 : 28) * u}px;display:flex;flex-direction:${tall ? 'column' : 'row'};justify-content:space-between;align-items:${tall ? 'flex-start' : 'flex-end'};gap:${(tall ? 10 : 30) * u}px;background:linear-gradient(transparent,#04100ecc)}footer.hud{inset:0 0 auto;padding:${8 * u}px ${36 * u}px;background:#04100ecc;align-items:center}h2{font:600 ${(tall ? 44 : 32) * u}px 'Inter Display',Inter,sans-serif;letter-spacing:-.01em;margin-bottom:${6 * u}px}b,i{font:500 ${(tall ? 21 : 16) * u}px/1.35 Inter,sans-serif;opacity:.92}i{text-align:${tall ? 'left' : 'right'};max-width:${(tall ? 640 : 460) * u}px}main{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;text-align:center;padding:${40 * u}px;background:radial-gradient(circle at 50% 42%,#12463d,#061613 72%)}h1{font:600 ${(tall ? 80 : 92) * u}px/1.05 'Inter Display',Inter,sans-serif;letter-spacing:-.03em;color:#ffdd8f}main p{font-size:${(tall ? 28 : 25) * u}px;line-height:1.4;margin:${22 * u}px 0 ${60 * u}px;max-width:${840 * u}px}small{font-size:${(tall ? 19 : 15) * u}px;line-height:1.55;opacity:.85;max-width:${(tall ? 600 : 860) * u}px}</style>${body}`);
    await page.screenshot({path: join(dir, s.id + '.png'), omitBackground: true});
  }
  await browser.close();
}

function assemble(shots, clips, w, h, words, file) {
  // Each shot becomes a clip with its words on, then the clips fade into one another under the music.
  const cut = film.crossfade, parts = shots.map((s, i) => { const f = join(words, s.id + '.mp4'), secs = clips[i].seconds; ff(...(s.kind === 'title' ? ['-f', 'lavfi', '-i', `color=c=0x061613:s=${w}x${h}:r=${FPS}:d=${secs}`] : ['-framerate', String(FPS), '-i', join(clips[i].dir, '%05d.jpg')]), '-i', join(words, s.id + '.png'), '-filter_complex', // the game's own picture stops above its menu bar, so it is scaled to fill the frame
      `[0]scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},setsar=1[p];[p][1]overlay=format=auto,format=yuv420p`, '-t', String(secs), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-r', String(FPS), f); return f; });
  let chain = '', at = 0; const total = clips.reduce((n, c) => n + c.seconds, 0) - cut * (clips.length - 1);
  parts.forEach((_, i) => { if (i) { at += clips[i - 1].seconds - cut; chain += `[${i === 1 ? '0' : 'x' + (i - 1)}][${i}]xfade=duration=${cut}:offset=${at.toFixed(3)}[x${i}];`; } });
  const wav = file.replace(/\.mp4$/, '.wav'); writeFileSync(wav, score(total));
  ff(...parts.flatMap((p) => ['-i', p]), '-i', wav, '-filter_complex', chain + `[${parts.length > 1 ? 'x' + (parts.length - 1) : '0'}]fade=in:d=0.8,fade=out:st=${(total - 1).toFixed(3)}:d=1,format=yuv420p[v]`, '-map', '[v]', '-map', parts.length + ':a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', total.toFixed(3), file);
  return total;
}
async function pool(jobs) { const res = []; let next = 0; await Promise.all(Array.from({length: Math.min(JOBS, jobs.length)}, async () => { while (next < jobs.length) { const i = next++; res[i] = await jobs[i](); } })); return res; }
const say = (d, extra = '') => { console.log(`${d.id}${extra}: ${d.frames} frames, ${d.kept ? 'kept from an earlier run' : d.secondsPerFrame + ' s a frame, ' + d.loadSeconds.toFixed(0) + ' s to load'}${d.insideSomething?.length ? ', CAMERA IN GROUND OR TREE at ' + d.insideSomething.join(', ') + ' s' : ''}${d.errors?.length ? ', PAGE ERRORS ' + d.errors.join(' | ') : ''}`); return d; };

const started = Date.now();
try {
  const check = arg('verify', null);
  if (check) {
    const s = film.shots.find((q) => q.id === check), read = async (n) => { const dir = join(out, 'verify-' + n); rmSync(dir, {recursive: true, force: true}); const d = await shoot(s, dir, W, H, FPS, [0, 1]); return Array.from({length: d.frames}, (_, i) => sha(readFileSync(join(dir, String(i).padStart(5, '0') + '.jpg'))).slice(0, 12)); };
    const a = await read(1), b = await read(2), same = a.filter((v, i) => v === b[i]).length; console.log(`${check}: ${same} of ${a.length} frames identical in two separate runs`); if (same !== a.length) process.exitCode = 1;
  } else {
    const wanted = film.shots.filter((s) => !only?.length || only.includes(s.id)), left = wanted.filter((s) => missing(s).length), shots = wanted.filter((s) => !missing(s).length);
    for (const s of left) console.log(s.id + ': LEFT OUT, not in this world: ' + missing(s).join(', '));
    const live = shots.filter((s) => s.kind !== 'title');
    if (stills) {
      const got = await pool(live.map((s) => () => shoot(s, join(out, s.id), W, H, FPS, [0, s.seconds], [0, s.seconds / 2, s.seconds - 1 / FPS]).then((d) => say(d))));
      ff(...live.flatMap((s) => ['-i', join(out, s.id, '%05d.jpg')]), '-filter_complex', live.map((_, i) => `[${i}]scale=426:-2,tile=3x1[r${i}]`).join(';') + ';' + live.map((_, i) => `[r${i}]`).join('') + (live.length > 1 ? `vstack=${live.length}` : 'null'), '-frames:v', '1', join(out, 'contact.jpg'));
      console.log('Contact sheet, three frames a row, in order ' + got.map((d) => d.id).join(', ') + ': ' + join(out, 'contact.jpg'));
    } else {
      const main = await pool(live.map((s) => () => shoot(s, join(out, 'frames', s.id), W, H, FPS, [0, s.seconds]).then((d) => say(d))));
      const words = join(out, 'words'); await overlays(shots, W, H, words); const file = join(out, 'genesis.mp4');
      const seconds = assemble(shots, shots.map((s) => ({dir: join(out, 'frames', s.id), seconds: s.seconds})), W, H, words, file);
      ff('-i', file, '-vf', `fps=${(20 / seconds).toFixed(5)},scale=384:-2,tile=4x5`, '-frames:v', '1', join(out, 'contact.jpg'));
      let social = null; const short = shots.filter((s) => s.social);
      if (!has('no-social') && short.length > 1) {
        const got = await pool(short.filter((s) => s.kind !== 'title').map((s) => () => shoot(s, join(out, 'social', s.id), H, W, FPS, s.social).then((d) => say(d, ' (vertical)')))), sw = join(out, 'social-words'); await overlays(short, H, W, sw);
        const f = join(out, 'genesis-social.mp4'); social = {file: 'genesis-social.mp4', size: H + 'x' + W, seconds: +assemble(short, short.map((s) => ({dir: join(out, 'social', s.id), seconds: s.social[1] - s.social[0]})), H, W, sw, f).toFixed(2), sha256: sha(readFileSync(f)), shots: got.map((d) => d.id)};
      }
      writeFileSync(join(out, 'manifest.json'), JSON.stringify({title: film.title, standing: film.standing, size: W + 'x' + H, fps: FPS, seconds: +seconds.toFixed(2), sha256: sha(readFileSync(file)), build, social,
        shots: shots.map((s) => ({id: s.id, beat: s.beat, seconds: s.seconds, caption: s.caption, kind: {world: 'game world', play: 'gameplay', earth: 'illustration', title: 'title card'}[s.kind], label: s.label, subject: s.on ?? s.needs?.join(), model: s.on ? place(s.on)?.model : undefined, ...(({secondsPerFrame, insideSomething, errors}) => ({secondsPerFrame, insideSomething, errors}))(main.find((d) => d.id === s.id) ?? {})})),
        leftOut: [...left.map((s) => ({id: s.id, beat: s.beat, why: 'Not in the built world: ' + missing(s).join(', ')})), {beat: 9, why: 'Temple of the White Buffalo: consultation only, so it is neither modelled nor shown. The healing gardens stand in its place in the sequence.'}, {beat: 5, why: 'The lake: the land data holds watercourses but no lake, so none is shown.'}]}, null, 1));
      console.log(`Film: ${file} (${seconds.toFixed(1)} s)${social ? `\nShort vertical cut: ${join(out, social.file)} (${social.seconds} s)` : ''}`);
    }
    console.log(`Took ${((Date.now() - started) / 60000).toFixed(1)} minutes`); const bad = [...left]; if (bad.length) console.log(bad.length + ' shots left out');
  }
} finally { server.close(); }
