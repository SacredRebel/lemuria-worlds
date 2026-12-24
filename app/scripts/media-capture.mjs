// Production media from the running environments (V32): stills and two short films captured in Chromium from
// the built app, the generated GLBs and the real R3F renderer, the same build the acceptance checks test.
// Everything here is an actual gameplay capture of a synthetic local session (no account, no real person, no
// real place): nothing is painted, composited or retouched. Conceptual artwork is never mixed in.
// Output: JPEG stills and MP4 films, printed base64-encoded between markers (as contact-sheet.mjs does) so
// reviewers who cannot download Actions artifacts can recover them, plus a manifest line with provenance.
// Run only where screenshot publication is approved (same CI gate as the artifact).
// Usage (after `npm run assets && npm run build`): node scripts/media-capture.mjs [step ...]
//   A step is the start of a label, such as `portal`, `phone`, `masterwork` or 'film film-sanctuary'. None means all.
// A failed step never stops or slows the others, and the exit code says whether anything is missing.
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/media');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.q2': 'application/octet-stream'};
const port = 4176, base = 'http://localhost:' + port;
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(port);

const commit = process.env.GITHUB_SHA ?? 'local', run = process.env.GITHUB_RUN_ID ?? 'local';
const worlds = JSON.parse(readFileSync(join(app, 'src/worlds/seven-worlds/data/seven-worlds.v1.json'), 'utf8')).worlds;
const houses = JSON.parse(readFileSync(join(app, '../assets/export/worlds/residences/manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0);
const short = (id) => id.replace(/^residence-/, '').replace(/^\d+-/, '');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const manifest = [], failures = [], only = process.argv.slice(2);
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

/** One still: what it shows, where it came from, and how it was made. */
async function still(target, name, meta) {
  const file = join(out, name + '.jpg');
  await target.screenshot({path: file, type: 'jpeg', quality: 86});
  manifest.push({file: name + '.jpg', kind: 'gameplay-capture', ...meta, commit, run});
}
async function attempt(label, fn) {
  if (only.length && !only.some((o) => label.startsWith(o))) return;
  const kept = new Set(browser.contexts());
  try { await fn(); } catch (e) { failures.push(label + ': ' + (e instanceof Error ? e.message : String(e)).split('\n')[0]); }
  // A window left open by a failed step keeps drawing its 3D view on the CPU, and every later step then times out too.
  for (const c of browser.contexts()) if (!kept.has(c)) await c.close().catch(() => {});
}
async function avatarCanvas(page) {
  const canvas = page.locator('canvas').first();
  await canvas.waitFor({state: 'visible', timeout: 60000});
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !!document.querySelector('canvas')?.dataset.renderedAvatar, null, {timeout: 60000});
  await page.waitForTimeout(1500);
  return canvas;
}
async function settleResidence(page, seconds = 25) {
  await page.waitForFunction(() => { const v = window.__lemuriaResidence?.view; return v && v.settled && v.visible; }, null, {timeout: seconds * 1000, polling: 200}).catch(() => {});
  await page.waitForTimeout(400);
}
async function openResidence(page, house) {
  await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle', timeout: 60000});
  await page.getByTestId('residence-card-' + short(house.id)).click();
  await page.waitForFunction((want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, house.concept, {timeout: 90000});
}
async function walkToRoom(page, name, upper) {
  await page.getByRole('group', {name: 'Rooms'}).getByRole('button', {name: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))}).click();
  await page.waitForFunction(([n, up]) => { const s = window.__lemuriaResidence; return s && s.room === n && !s.guiding && (s.level === 1) === up; }, [name, upper], {timeout: 120000});
}

try {
  // ---- Desktop stills (1440 × 810) ----
  const desk = await browser.newContext({viewport: {width: 1440, height: 810}, deviceScaleFactor: 1});
  const page = await desk.newPage();
  await attempt('sanctuary', async () => {
    await page.goto(base + '/sanctuary', {waitUntil: 'networkidle', timeout: 60000});
    const canvas = await avatarCanvas(page);
    await still(canvas, 'desktop-sanctuary-arrival', {route: '/sanctuary', viewport: '1440x810', shows: 'Lemurian Sanctuary: arrival path, temple and village under the shared sky'});
    await page.getByRole('button', {name: 'Orbit view'}).click();
    await page.waitForTimeout(2500);
    await still(canvas, 'desktop-sanctuary-overview', {route: '/sanctuary', viewport: '1440x810', shows: 'Lemurian Sanctuary from the orbit overview'});
    await page.getByRole('button', {name: 'Follow explorer'}).click();
  });
  for (const w of worlds) await attempt('world ' + w.id, async () => {
    await page.goto(base + '/worlds?world=' + w.id, {waitUntil: 'networkidle', timeout: 60000});
    await page.getByRole('button', {name: 'Open 3D viewer'}).click();
    await page.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + w.title}).waitFor({timeout: 60000});
    const canvas = await avatarCanvas(page);
    await still(canvas, 'desktop-world-' + w.id + '-day', {route: '/worlds?world=' + w.id, viewport: '1440x810', shows: w.title + ', daylight'});
    await page.getByLabel('Time of day').selectOption('golden');
    await page.waitForTimeout(1500);
    await still(canvas, 'desktop-world-' + w.id + '-golden', {route: '/worlds?world=' + w.id, viewport: '1440x810', shows: w.title + ', golden hour'});
  });
  await attempt('founders collection', async () => {
    await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle', timeout: 60000});
    await page.getByTestId('residence-collection').waitFor({timeout: 30000});
    await still(page, 'desktop-founders-collection', {route: '/worlds/residences', viewport: '1440x810', shows: 'Founders Collection: the ten concept residences (concept labelled)'});
  });
  for (const house of houses) await attempt('residence ' + house.id, async () => {
    await openResidence(page, house);
    const canvas = page.getByTestId('residence-canvas');
    await settleResidence(page);
    await still(canvas, 'desktop-residence-' + short(house.id) + '-approach', {route: '/worlds/residences?residence=' + short(house.id), viewport: '1440x810', shows: house.name + ' (concept), the approach'});
    const rooms = await page.getByRole('group', {name: 'Rooms'}).getByRole('button').allInnerTexts();
    const pick = rooms.map((r) => ({name: r.split('\n')[0].trim(), upper: /Upper level/.test(r)})).filter((r, i) => i === 0 || r.upper);
    for (const r of pick) {
      await walkToRoom(page, r.name, r.upper);
      await settleResidence(page);
      await still(canvas, 'desktop-residence-' + short(house.id) + '-' + slug(r.name), {route: '/worlds/residences?residence=' + short(house.id), viewport: '1440x810', shows: house.name + ' (concept), ' + r.name + (r.upper ? ', upper level' : '') + ', section cut'});
    }
  });
  // Lemuria Village (V34, territory L): each building's approach and every room, on the same explorer.
  const village = existsSync(join(app, '../assets/export/worlds/village/manifest.json')) ? JSON.parse(readFileSync(join(app, '../assets/export/worlds/village/manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0) : [];
  for (const b of village) await attempt('village ' + b.id, async () => {
    const vs = b.id.replace(/^village-\d+-/, '');
    await page.goto(base + '/worlds/village?building=' + vs, {waitUntil: 'networkidle', timeout: 60000});
    await page.waitForFunction((want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, b.concept, {timeout: 90000});
    const canvas = page.getByTestId('residence-canvas');
    await settleResidence(page);
    await still(canvas, 'desktop-village-' + vs + '-approach', {route: '/worlds/village?building=' + vs, viewport: '1440x810', shows: b.name + ' (concept, Lemuria Village, territory L), the approach'});
    const rooms = await page.getByRole('group', {name: 'Rooms'}).getByRole('button').allInnerTexts();
    for (const r of rooms.map((x) => ({name: x.split('\n')[0].trim(), upper: /Upper level/.test(x)}))) {
      await walkToRoom(page, r.name, r.upper);
      await settleResidence(page);
      await still(canvas, 'desktop-village-' + vs + '-' + slug(r.name), {route: '/worlds/village?building=' + vs, viewport: '1440x810', shows: b.name + ' (concept), ' + r.name + (r.upper ? ', upper level' : '')});
    }
  });
  await attempt('black mountain', async () => {
    await page.goto(base + '/worlds/black-mountain', {waitUntil: 'networkidle', timeout: 60000});
    await page.waitForTimeout(2500);
    await still(page, 'desktop-black-mountain-twin', {route: '/worlds/black-mountain', viewport: '1440x810', shows: 'Black Mountain Ranch proposal explorer (proposal; not surveyed, not georeferenced)'});
  });
  await attempt('portal', async () => {
    // A fresh browser profile: after the visits above the arrival offers to resume the journey instead.
    const fresh = await browser.newContext({viewport: {width: 1440, height: 810}, deviceScaleFactor: 1});
    const page = await fresh.newPage();
    // The hub at /portal opens the world itself; the Sanctuary with its HUD is one step further in.
    await page.goto(base + '/portal?depth=portal', {waitUntil: 'networkidle', timeout: 60000});
    await page.getByText('Having trouble? Use a simple character').click();
    await page.getByRole('textbox', {name: 'Starter character name'}).fill('Synthetic explorer');
    await page.getByText('Choose another place').click();
    await page.getByRole('radio', {name: /Central Lemurian Sanctuary/}).check();
    await page.getByRole('button', {name: 'Start Game', exact: true}).click({timeout: 60000});
    await page.waitForFunction(() => !!document.querySelector('.world-hud-canvas canvas')?.dataset.renderedAvatar, null, {timeout: 60000});
    await page.waitForTimeout(1500);
    await still(page, 'desktop-portal-full-hud', {route: '/portal', viewport: '1440x810', shows: 'World Portal, full HUD'});
    await page.getByRole('button', {name: 'Minimal HUD', exact: true}).click();
    await page.getByRole('button', {name: 'Cinematic mode', exact: true}).click();
    await page.waitForTimeout(1200);
    await still(page, 'desktop-portal-cinematic', {route: '/portal', viewport: '1440x810', shows: 'World Portal, cinematic mode (no HUD)'});
    await fresh.close();
  });
  // Masterworks (L72-07): the sanctuary activities on the one existing view.
  const masterwork = async (p, slug) => { await p.goto(base + '/worlds/masterworks?space=' + slug, {waitUntil: 'networkidle', timeout: 60000}); await p.waitForFunction((s) => window.__lemuriaMasterwork?.slug === s && window.__lemuriaMasterwork.ready, slug, {timeout: 90000}); await p.waitForTimeout(1200); };
  for (const [slug, room] of [['temple-of-sound', 'Hall of listening'], ['water-garden', 'Water pavilion'], ['botanical-labyrinth', 'Living arbour']]) await attempt('masterwork ' + slug, async () => {
    await masterwork(page, slug);
    await page.getByRole('group', {name: 'Places inside'}).getByRole('button', {name: room}).click();
    await page.waitForFunction((r) => window.__lemuriaMasterwork.room === r, room, {timeout: 30000});
    await page.getByTestId('masterwork-breathe').click();
    await page.waitForFunction(() => window.__lemuriaMasterwork.breath > .7, null, {timeout: 30000});
    await still(page.getByTestId('masterwork-stage'), 'desktop-masterwork-' + slug + '-breathing', {route: '/worlds/masterworks?space=' + slug, viewport: '1440x810', shows: room + ' (concept, not built), with the optional breathing rhythm'});
  });
  await desk.close();

  // ---- Phone stills (390 × 844) ----
  const phone = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const mob = await phone.newPage();
  await attempt('phone sanctuary', async () => {
    await mob.goto(base + '/sanctuary', {waitUntil: 'networkidle', timeout: 60000});
    await still(await avatarCanvas(mob), 'phone-sanctuary-arrival', {route: '/sanctuary', viewport: '390x844@2x', shows: 'Lemurian Sanctuary on a phone'});
  });
  await attempt('phone collection', async () => {
    await mob.goto(base + '/worlds/residences', {waitUntil: 'networkidle', timeout: 60000});
    await mob.getByTestId('residence-collection').waitFor({timeout: 30000});
    await still(mob, 'phone-founders-collection', {route: '/worlds/residences', viewport: '390x844@2x', shows: 'Founders Collection on a phone'});
    const oak = houses.find((h) => /oak-court/.test(h.id));
    await openResidence(mob, oak);
    await walkToRoom(mob, 'Living hall', false);
    await settleResidence(mob);
    await still(mob, 'phone-residence-oak-court-living-hall', {route: '/worlds/residences?residence=oak-court', viewport: '390x844@2x', shows: 'Oak Court House (concept), living hall on a phone, with the walk pad'});
  });
  await attempt('phone world', async () => {
    const w = worlds[1] ?? worlds[0];
    await mob.goto(base + '/worlds?world=' + w.id, {waitUntil: 'networkidle', timeout: 60000});
    await mob.getByRole('button', {name: 'Open 3D viewer'}).click();
    await mob.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + w.title}).waitFor({timeout: 60000});
    await still(await avatarCanvas(mob), 'phone-world-' + w.id, {route: '/worlds?world=' + w.id, viewport: '390x844@2x', shows: w.title + ' on a phone'});
  });
  await attempt('phone masterwork', async () => {
    await masterwork(mob, 'water-garden');
    await still(mob, 'phone-masterwork-water-garden', {route: '/worlds/masterworks?space=water-garden', viewport: '390x844@2x', shows: 'Water Garden (concept, not built) on a phone, with the walk pad'});
  });
  await phone.close();

  // ---- Films: real-time recordings of guided walks (CPU renderer, so frame rates are what a phone without a GPU sees) ----
  const films = [];
  const film = async (name, shows, fn) => attempt('film ' + name, async () => {
    const dir = join(out, 'video-' + name); mkdirSync(dir, {recursive: true});
    const ctx = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1, recordVideo: {dir, size: {width: 1280, height: 720}}});
    const p = await ctx.newPage();
    try { await fn(p); } finally { await ctx.close(); }
    const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
    if (!webm) throw Error('no recording');
    // MP4 (H.264) where ffmpeg is installed; otherwise Playwright's own WebM recording, unchanged.
    let file = name + '.webm', size = '1280x720';
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(dir, webm), '-vf', 'scale=960:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(out, name + '.mp4')]);
      file = name + '.mp4'; size = '1280x720 recorded, 960 wide';
    } catch { copyFileSync(join(dir, webm), join(out, file)); }
    films.push(name);
    manifest.push({file, kind: 'gameplay-recording', shows, viewport: size, commit, run});
  });
  await film('film-residence-oak-court-tour', 'Oak Court House (concept): front door, living hall, courtyard and kitchen, walked by the guide, then outside again', async (p) => {
    await openResidence(p, houses.find((h) => /oak-court/.test(h.id)));
    await p.waitForTimeout(1500);
    await p.getByRole('button', {name: 'Enter', exact: true}).click();
    await p.waitForFunction(() => { const s = window.__lemuriaResidence; return s && s.inside && !s.guiding; }, null, {timeout: 90000});
    for (const room of ['Living hall', 'Oak courtyard', 'Kitchen and table']) { await walkToRoom(p, room, false); await p.waitForTimeout(1200); }
    await p.getByRole('button', {name: 'Step outside'}).click();
    await p.waitForFunction(() => { const s = window.__lemuriaResidence; return s && !s.inside && !s.guiding; }, null, {timeout: 90000});
    await p.waitForTimeout(1200);
  });
  await film('film-residence-stone-tower-stair', 'Stone Tower and Wing (concept): up the timber stair to the upper study and back down', async (p) => {
    await openResidence(p, houses.find((h) => /stone-tower/.test(h.id)));
    await p.getByRole('button', {name: 'Enter', exact: true}).click();
    await p.waitForFunction(() => { const s = window.__lemuriaResidence; return s && s.inside && !s.guiding; }, null, {timeout: 90000});
    await walkToRoom(p, 'Upper study', true); await p.waitForTimeout(1500);
    await walkToRoom(p, 'Study', false); await p.waitForTimeout(1200);
  });
  await film('film-masterwork-guided-walk', 'Meditation Pavilions (concept): the guide walks to the next place not found yet', async (p) => {
    await masterwork(p, 'meditation-pavilions');
    await p.getByTestId('masterwork-guide').click();
    await p.waitForFunction(() => window.__lemuriaMasterwork.guide, null, {timeout: 20000});
    await p.waitForFunction(() => window.__lemuriaMasterwork.guide === null, null, {timeout: 90000});
    await p.waitForTimeout(1000);
  });
  await film('film-sanctuary-guided-walk', 'Lemurian Sanctuary: the village guide walks the traveller along the paths', async (p) => {
    await p.goto(base + '/sanctuary', {waitUntil: 'networkidle', timeout: 60000});
    await avatarCanvas(p);
    const guide = p.getByRole('button', {name: /^Guide me to /}).first();
    await guide.click();
    await p.locator('canvas').first().scrollIntoViewIfNeeded(); // the scene only draws while it is on screen
    await p.waitForTimeout(14000);
  });

  // ---- Print ----
  for (const m of manifest) {
    const bytes = readFileSync(join(out, m.file));
    console.log(`LEMURIA-MEDIA-BEGIN ${m.file} ${bytes.length}`);
    console.log(bytes.toString('base64').replace(/.{1,120}/g, '$&\n').trimEnd());
    console.log(`LEMURIA-MEDIA-END ${m.file}`);
  }
  console.log('LEMURIA-MEDIA-MANIFEST ' + JSON.stringify({commit, run, items: manifest, failures}));
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify({captured: manifest.length, failures}, null, 2));
for (const f of failures) console.log('::error title=Media capture::' + f);
process.exitCode = failures.length || !manifest.length ? 1 : 0;
