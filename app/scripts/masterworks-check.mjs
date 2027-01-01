// Masterworks browser acceptance: the built app and the real models. Each space opens, draws, can be walked, toured, heard and lit;
// The space fills the screen; its places, tour, sound, sun and headset are rows of the game menu.
// VR runs through the real WorldXR session on the scripted runtime (scripts/xr-emulator.js), which proves the code path, not a headset.
// Usage (after `npm run assets && npm run build`): node scripts/masterworks-check.mjs [slug ...]
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, 'test-results/browser'), port = Number(process.env.CHECK_PORT) || 4187, base = 'http://localhost:' + port, errors = [];
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml'};
const server = createServer((req, res) => { const path = new URL(req.url, 'http://x').pathname; let file = normalize(join(dist, decodeURIComponent(path)));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) { if (extname(path)) { res.writeHead(404); res.end(); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file)); }).listen(port);
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']});
const all = JSON.parse(readFileSync(join(dist, 'worlds/masterworks/manifest.json'), 'utf8')).spaces.map((s) => s.slug), slugs = process.argv.slice(2).length ? process.argv.slice(2) : all, S = (p) => p.evaluate(() => window.__lemuriaMasterwork);
const wait = (p, f, a, s = 90) => p.waitForFunction(f, a, {timeout: s * 1000, polling: 250});
/** Opens a row of the menu's Map, as soon as the space has handed it over. The space waits while the menu is open. */
const row = (p, tab, id) => wait(p, ([t, i]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show('map', t, i); return m.chosen === i; }, [tab, id], 60);
/** Opens a row and does what it is for: the menu closes. */
const go = async (p, tab, id) => { await row(p, tab, id); await p.evaluate(() => window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click()); await ui.walking(p); };
/** A click waits until the button stands still over two pictures; without a graphics card two pictures can take longer than half a minute. */
const patient = async (c) => { c.setDefaultTimeout(120000); return c.newPage(); };
/** The page with tour, sound, places, sun and headset. */
const tools = async (p) => { await row(p, 'study', 'tools'); await p.getByTestId('masterwork-sound').waitFor({timeout: 30000}); };
async function visit(slug, tag, w, h) {
  const phone = tag !== 'desktop', c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone}), p = await patient(c), at = tag + ' ' + slug, check = (ok, why) => { if (!ok) errors.push(at + ': ' + why); };
  p.on('pageerror', (e) => errors.push(at + ' pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|React DevTools|ERR_|Failed to load/i.test(m.text())) errors.push(at + ' console: ' + m.text().slice(0, 200)); });
  try {
    await p.addInitScript({path: join(app, 'scripts/xr-emulator.js')}); await p.goto(base + '/worlds/masterworks' + (slug === all[0] ? '' : '?space=' + slug), {waitUntil: 'domcontentloaded'});
    if (slug === all[0]) { await p.getByTestId('masterwork-card-' + slug).waitFor({timeout: 60000}); check(await p.locator('[data-testid^="masterwork-card-"]').count() === 11, 'eleven cards'); check(await p.getByRole('region', {name: 'Held for consultation'}).count() === 1, 'held places are named'); await p.waitForTimeout(800); await p.screenshot({path: join(out, tag + '-masterworks.png')}); await p.getByTestId('masterwork-card-' + slug).click(); }
    await wait(p, (id) => window.__lemuriaMasterwork?.slug === id && window.__lemuriaMasterwork.ready, slug); await p.waitForTimeout(1500);
    check(await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page')].map((e) => e.scrollWidth - e.clientWidth))) <= 0, 'the page scrolls sideways');
    const a = await S(p); await p.screenshot({timeout: 90000, path: join(out, `${tag}-masterwork-${slug}-start.png`)});
    await p.getByTestId('masterwork-stage').focus(); await p.keyboard.down('KeyW'); await wait(p, (q) => Math.hypot(window.__lemuriaMasterwork.position[0] - q[0], window.__lemuriaMasterwork.position[2] - q[2]) > .5, a.position, 120).catch(() => check(false, 'W did not walk')); await p.keyboard.up('KeyW');
    // Sound on from the page of the space, off again from Settings, Sound.
    await tools(p); await p.getByTestId('masterwork-sound').click(); await ui.walk(p); await wait(p, () => window.__lemuriaMasterwork.sound === 'running', null, 120).catch(() => check(false, 'sound did not start'));
    await ui.show(p, 'settings', 'sound'); await p.locator('.nm-menu .opt').filter({hasText: 'Sound of the room'}).getByRole('button', {name: 'Next'}).evaluate((b) => b.click()); await ui.walk(p); await wait(p, () => window.__lemuriaMasterwork.sound === 'off', null, 120).catch(() => check(false, 'sound did not stop'));
    await tools(p); const name = await p.getByRole('group', {name: 'Places inside'}).getByRole('button').first().innerText(); await go(p, 'places', 'room-' + name); await wait(p, (n) => window.__lemuriaMasterwork.room === n, name, 120).catch(() => check(false, 'did not arrive in ' + name)); await p.waitForTimeout(700); await p.screenshot({timeout: 90000, path: join(out, `${tag}-masterwork-${slug}-inside.png`)});
    await go(p, 'travel', 'tour'); await wait(p, () => window.__lemuriaMasterwork.tour > .004, null, 120).catch(() => check(false, 'the tour did not move'));
    // While the tour runs, the button to stop it stands on the screen.
    const stop = ui.extra(p, 'Stop the tour'); await stop.waitFor({timeout: 30000}); /* a real press: the menu may put an equal button in its place just now, and a click sent to the old one is lost */ await stop.click({timeout: 60000}); await wait(p, () => window.__lemuriaMasterwork.tour === null, null, 120).catch(() => check(false, 'the tour did not stop'));
    await tools(p); await p.getByLabel('Hour, solar time').fill('17'); await ui.walk(p); await wait(p, () => window.__lemuriaMasterwork.sun === 17, null, 120).catch(() => check(false, 'the sun did not move'));
    if (!phone && [all[0], 'amphitheatre'].includes(slug)) { await tools(p); await p.getByRole('button', {name: 'VR preview'}).click(); await p.getByRole('button', {name: 'Allow and start'}).click(); await wait(p, () => window.__lemuriaMasterwork.vr, null, 120).catch(() => check(false, 'VR did not start'));
      const y = (await S(p)).position; check(y.every(Number.isFinite), 'VR position'); await p.getByRole('button', {name: 'Exit immersive mode'}).click(); await p.locator('[data-xr-state="idle"]').waitFor({timeout: 30000}); await ui.walk(p); await wait(p, () => !window.__lemuriaMasterwork.vr, null, 120).catch(() => check(false, 'VR did not end')); }
    if (phone) await p.screenshot({path: join(out, `${tag}-masterwork-${slug}-page.png`)});
    console.log('ok', at, a.calls, 'draws', a.triangles, 'triangles');
  } catch (e) { errors.push(at + ': ' + String(e.message).split('\n').slice(0, 5).join(' ')); }
  await c.close();
}
for (const s of slugs) await visit(s, 'desktop', 1024, 640);
await visit(slugs[0], '390', 390, 844);
// L72-07 activities: found, kept over a reload, quiet, breathing and the way back to the map, all on the one canvas.
async function activities(tag, w, h, slug) {
  const phone = tag !== 'desktop', c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone, deviceScaleFactor: Number(process.env.SHOT_SCALE) || 1}), p = await patient(c), at = tag + ' activities ' + slug, check = (ok, why) => { if (!ok) errors.push(at + ': ' + why); }, T = (id) => p.getByTestId('masterwork-' + id), url = base + '/worlds/masterworks?space=' + slug;
  const open = async () => { await p.goto(url, {waitUntil: 'domcontentloaded'}); await wait(p, () => window.__lemuriaMasterwork?.ready); }, until = (f, a, why, s = 120) => wait(p, f, a, s).catch(() => check(false, why)), page = async () => { await row(p, 'study', 'explore'); await T('progress').waitFor({timeout: 30000}); }, found = async () => { await page(); return Number((await T('progress').innerText()).split(' ')[0]); };
  p.on('pageerror', (e) => errors.push(at + ' pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|React DevTools|ERR_|Failed to load/i.test(m.text())) errors.push(at + ' console: ' + m.text().slice(0, 200)); });
  try {
    // The guide closes the menu and walks; moving takes over.
    await open(); const start = (await S(p)).position, was = await found();
    await T('guide').click(); await ui.walking(p); await until(() => window.__lemuriaMasterwork.guide, null, 'the guide did not start'); await until(() => /Walking there/.test(window.__lemuriaMenu.root.querySelector('.goal')?.textContent ?? ''), null, 'the screen does not say where the guide goes', 30); await until((q) => Math.hypot(window.__lemuriaMasterwork.position[0] - q[0], window.__lemuriaMasterwork.position[2] - q[2]) > 1, start, 'the guide did not walk');
    await T('stage').focus(); await p.keyboard.down('KeyS'); await until(() => window.__lemuriaMasterwork.guide === null, null, 'walking did not take over from the guide'); await p.keyboard.up('KeyS');
    // Planting: guide until a bed is within reach, look closer from the land itself, and it counts.
    // Each walk is seen to begin before its end is waited for: a slow machine shows the start a moment after the press.
    const near = (ms) => ui.offered(p, /Look closer/, ms).then(() => true, () => false);
    for (let i = 0; i < 14 && !await near(i ? 5000 : 800); i++) { await page(); if (await T('guide').isDisabled()) break; await T('guide').click(); await wait(p, () => window.__lemuriaMasterwork.guide, null, 8).catch(() => {}); await wait(p, () => window.__lemuriaMasterwork.guide === null, null, 120).catch(() => {}); await ui.walk(p); }
    check(await near(5000), 'no planting was offered'); if (phone) await ui.use(p); else { await T('stage').focus(); await p.keyboard.press('KeyE'); } await p.waitForTimeout(400); await page(); await p.getByText('No species has been surveyed or chosen').waitFor(); check(/ [1-9] of \d plants/.test(await T('progress').innerText()), 'the plant was not counted');
    await tools(p); const name = await p.getByRole('group', {name: 'Places inside'}).getByRole('button').first().innerText(); await go(p, 'places', 'room-' + name); await until((n) => window.__lemuriaMasterwork.room === n, name, 'no room'); await p.waitForTimeout(600); const now = await found(); check(now > was, 'the place was not counted');
    await T('sit').click(); await ui.walking(p); await until(() => window.__lemuriaMasterwork.sit, null, 'did not sit'); await ui.extra(p, 'Stand up').waitFor({state: 'attached', timeout: 30000}).catch(() => check(false, 'no way to stand up on the screen')); if (!phone) { await T('stage').focus(); await p.keyboard.press('KeyE'); await until(() => !window.__lemuriaMasterwork.sit, null, 'E did not stand up'); }
    await page(); await T('breathe').click(); await ui.walking(p); await until(() => window.__lemuriaMasterwork.breath > .8, null, 'the breath did not fill'); await T('breath').waitFor(); /* the menu keeps its own figure, asleep; the place itself has one */ await wait(p, () => document.querySelectorAll('canvas:not(.nm-still)').length - document.querySelectorAll('.nm-hero canvas').length === 1, null, 60).catch(() => check(false, 'more than one canvas')); await p.screenshot({timeout: 90000, path: join(out, tag + '-sanctuary-breathe.png')}); await ui.extra(p, 'Stop breathing').evaluate((b) => b.click()); await T('breath').waitFor({state: 'detached', timeout: 60000});
    await page(); await T('note').fill('A synthetic note.'); await p.getByRole('button', {name: 'Keep this note'}).click(); await p.screenshot({timeout: 90000, path: join(out, tag + '-sanctuary-activities.png')});
    check(/safety review|not switched on|Sign in/.test(await T('company').innerText()), 'the closed door for playing together does not say why');
    check(await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page')].map((e) => e.scrollWidth - e.clientWidth))) <= 0, 'the page scrolls sideways');
    await tools(p); await T('sound').click(); await ui.walk(p); await until(() => window.__lemuriaMasterwork.sound === 'running', null, 'sound did not start'); await tools(p); await p.getByLabel('Sound volume').fill('0.3');
    await T('quiet').click(); check(await T('sound').isDisabled(), 'quiet left the sound'); await ui.walk(p); await until(() => window.__lemuriaMasterwork.sound === 'off', null, 'quiet left the sound on'); check(/Quiet/.test(await ui.goal(p)), 'quiet left notes on the screen');
    const stood = (await S(p)).position; await open(); await p.waitForTimeout(600); const back = (await S(p)).position; check(Math.hypot(back[0] - stood[0], back[2] - stood[2]) < .3, 'a reload lost the place'); check(await found() === now, 'a reload lost what was found'); check(await T('note').inputValue() === 'A synthetic note.', 'a reload lost the note'); await tools(p); check(await T('quiet').getAttribute('aria-pressed') === 'true', 'a reload lost quiet mode');
    check(await p.evaluate(() => !(localStorage.getItem('playground:place-progress:v1:guest') ?? '').includes('synthetic')), 'the note reached the game save');
    console.log('ok', at);
  } catch (e) { errors.push(at + ': ' + String(e.message).split('\n').slice(0, 5).join(' ')); }
  await c.close();
}
if (all.includes('meditation-pavilions') && (!process.argv[2] || slugs.includes('meditation-pavilions'))) await Promise.all([activities('desktop', 1280, 800, 'meditation-pavilions'), activities('390', 390, 844, 'meditation-pavilions')]);
/** The words of the Temple lie clear of the menu's buttons and of the walking stick. */
const clear=async(p,ids)=>{const hit=await p.evaluate(ids=>{const seen=e=>getComputedStyle(e).visibility!=='hidden'&&e.getClientRects().length>0,words=e=>{if(e.tagName!=='P')return e.getBoundingClientRect();const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},
 there=[...window.__lemuriaMenu.root.querySelectorAll('.prompt,.extra button,.thumbs button,.open,.views .cb'),...document.querySelectorAll('.walk-ring')].filter(seen).map(e=>[e.textContent.trim()||e.className,e.getBoundingClientRect()]).filter(q=>q[1].width&&q[1].height),bad=[];
 for(const id of ids)for(const e of document.querySelectorAll('[data-testid='+id+']')){const a=words(e);for(const[n,b]of there)if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)bad.push(id+' under '+n)}return{bad,n:there.length}},ids);if(!hit.n)throw Error('no buttons found to compare with');if(hit.bad.length)throw Error(hit.bad.join(', '))};
// L80: use the built Temple metadata and the normal guest resume path to start near a real cushion.
async function templeSeat(tag,w,h){
 const phone=tag!=='desktop',ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone}),p=await ctx.newPage();
 try{
  const bytes=readFileSync(join(dist,'worlds/masterworks/temple-of-resonance.glb')),meta=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
  const s=meta.nodes[0].extras.interaction.seats.find(s=>s.id==='grand-1');if(!s)throw Error('original cushion missing');
  const start=[s.at[0]-.8*Math.sin(s.yaw),s.at[1]-.2,s.at[2]-.8*Math.cos(s.yaw)];
  await p.addInitScript(({start,yaw})=>{if(!sessionStorage.getItem('temple-seat-fixture')){sessionStorage.setItem('temple-seat-fixture','1');sessionStorage.setItem('lemuria:masterwork-at:guest',JSON.stringify({slug:'temple-of-resonance',p:start,yaw}));}},{start,yaw:s.yaw});
  await p.goto(base+'/worlds/masterworks?space=temple-of-resonance',{waitUntil:'domcontentloaded'});
  await wait(p,()=>window.__lemuriaMasterwork?.ready,null,120);
  await ui.walk(p);
  await ui.offered(p,/Sit on cushion/,30000);
  if(phone)await ui.use(p);else{await p.getByTestId('masterwork-stage').focus();await p.keyboard.press('KeyE');}
  await wait(p,()=>window.__lemuriaMasterwork?.seatPhase==='seated'&&window.__lemuriaMasterwork.sit,null,120);
  const seated=await S(p);
  if(seated.seat!==s.id||Math.hypot(seated.position[0]-s.at[0],seated.position[2]-s.at[2])>.05||seated.canvases!==1)throw Error('cushion alignment or canvas count');
  await p.getByTestId('temple-seat-status').waitFor();
  await p.screenshot({timeout:90000,path:join(out,tag+'-temple-seated.png')});await clear(p,['temple-seat-status','resonance-seal']);
  if(phone)await ui.extra(p,'Stand up').evaluate(b=>b.click());else{await p.getByTestId('masterwork-stage').focus();await p.keyboard.press('KeyE');}
  await wait(p,()=>window.__lemuriaMasterwork?.seatPhase===null&&!window.__lemuriaMasterwork.sit,null,120);
  const stood=await S(p);if(Math.hypot(stood.position[0]-seated.position[0],stood.position[2]-seated.position[2])>.05)throw Error('slid while standing');
  await p.reload({waitUntil:'domcontentloaded'});await wait(p,()=>window.__lemuriaMasterwork?.ready,null,120);
  const reloaded=await S(p);if(reloaded.sit||reloaded.seatPhase!==null)throw Error('reloaded into stale seated state');
  console.log('ok',tag,'Temple cushion interaction');
 }catch(e){errors.push(tag+' Temple cushion: '+String(e.message).split('\n')[0]);}finally{await ctx.close();}
}
if(slugs.includes('temple-of-resonance'))await Promise.all([templeSeat('desktop',1024,640),templeSeat('390',390,844)]);
// L81-03: instrument feedback must remain usable with sound disabled. Isolated guest fixture only;
// this is not the authenticated native approach or cooperative acceptance.
async function mutedTempleInstrument(tag,w,h){
 const phone=tag!=='desktop',ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(tag+' Temple instrument pageerror: '+e.message));
 try{
  const bytes=readFileSync(join(dist,'worlds/masterworks/temple-of-resonance.glb')),meta=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
  const drum=meta.nodes[0].extras.interaction.audio.find(e=>e.id==='resonance-drum');
  if(!drum)throw Error('original drum emitter missing');
  const start=[drum.at[0]-.9,drum.at[1]-.7355,drum.at[2]];
  await p.addInitScript(start=>{if(!sessionStorage.getItem('temple-instrument-fixture')){sessionStorage.setItem('temple-instrument-fixture','1');sessionStorage.setItem('lemuria:masterwork-at:guest',JSON.stringify({slug:'temple-of-resonance',p:start,yaw:-Math.PI/2}));}localStorage.removeItem('lemuria:quiet:v1');},start);
  await p.goto(base+'/worlds/masterworks?space=temple-of-resonance',{waitUntil:'domcontentloaded'});
  await wait(p,()=>window.__lemuriaMasterwork?.ready,null,120);await ui.walk(p);
  await ui.offered(p,/Play Frame drum/,30000);
  const before=await S(p);if(before.sound!=='off')throw Error('sound must initially be off');
  if(phone)await ui.use(p);else{await p.getByTestId('masterwork-stage').focus();await p.keyboard.press('KeyE');}
  const cue=p.getByTestId('temple-instrument-cue');await cue.waitFor({timeout:30000});
  if(!/Frame drum played · 1 · sound off/.test(await cue.innerText()))throw Error('muted instrument feedback missing');
  if((await S(p)).sound!=='off')throw Error('muted interaction started audio');
  await p.screenshot({timeout:90000,path:join(out,tag+'-temple-muted-instrument.png')});await clear(p,['temple-instrument-cue','resonance-seal']);
  console.log('ok',tag,'Temple muted instrument interaction');
 }catch(e){errors.push(tag+' Temple instrument: '+String(e.message).split('\n')[0]);}finally{await ctx.close();}
}
if(slugs.includes('temple-of-resonance'))await Promise.all([mutedTempleInstrument('desktop',1024,640),mutedTempleInstrument('390',390,844)]);
await browser.close(); server.close(); for (const e of errors) console.log('ERROR ' + e); console.log(errors.length ? 'FAILED' : 'PASSED'); process.exit(errors.length ? 1 : 0);
