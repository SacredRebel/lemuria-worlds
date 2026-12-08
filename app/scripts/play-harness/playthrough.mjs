// Plays the whole V17.1 story in the logic harness with real keyboard, pointer (touch joystick) and a scripted
// standard gamepad, then checks pause, settings, save, reload/resume and corrupt-save recovery.
//   node scripts/play-harness/build.mjs && node scripts/play-harness/playthrough.mjs
// Env: CHROME_PATH (optional browser binary), PLAY_OUT (screenshots and video, default test-results/play-harness/run).
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const here = fileURLToPath(new URL('.', import.meta.url)), app = join(here, '../..');
const out = process.env.PLAY_OUT ?? join(app, 'test-results/play-harness/run');
mkdirSync(out, {recursive: true});
const port = 4870 + Math.floor(Math.random() * 100);
const server = spawn(process.execPath, [join(here, 'build.mjs'), '--serve', String(port)], {stdio: ['ignore', 'pipe', 'inherit']});
await new Promise((ok, fail) => { server.stdout.on('data', d => String(d).includes('harness on') && ok()); server.on('exit', c => fail(Error('server exited ' + c))); });
const base = 'http://127.0.0.1:' + port + '/';
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=swiftshader']});
const report = {startedAt: new Date().toISOString(), runs: []};

// A scripted standard-mapping gamepad the page reads through navigator.getGamepads().
const padScript = () => {
  const buttons = Array.from({length: 17}, () => ({pressed: false, value: 0, touched: false}));
  window.__pad = {connected: true, mapping: 'standard', id: 'scripted', index: 0, axes: [0, 0, 0, 0], buttons, timestamp: 0};
  window.__padOn = false;
  navigator.getGamepads = () => window.__padOn ? [window.__pad] : [];
};

async function run(tag, viewport, mobile) {
  const context = await browser.newContext({viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, recordVideo: {dir: out, size: viewport}});
  await context.addInitScript(padScript);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const rec = {tag, steps: [], errors};
  const hud = page.locator('[data-play-hud]');
  const attr = async name => hud.getAttribute('data-' + name);
  const pos = async () => ({x: Number(await attr('x')), z: Number(await attr('z'))});
  const shot = async name => { await page.screenshot({path: join(out, tag + '-' + name + '.png')}); rec.steps.push(name); };
  const objective = () => attr('objective');
  const waitObjective = async (id, timeout = 20000) => page.waitForFunction(v => document.querySelector('[data-play-hud]')?.getAttribute('data-objective') === v, id, {timeout});
  const waitNear = async (id, timeout = 120000) => page.waitForFunction(v => (document.querySelector('[data-play-hud]')?.getAttribute('data-near') ?? '').startsWith(v), id, {timeout});
  const waitStill = async () => { let a = await pos(); for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); const b = await pos(); if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-3 && await attr('gait') === 'idle') return b; a = b; } return a; };
  // Guided travel to the current objective target (G), jogging with Shift held, then interact (E).
  const guideAndUse = async (nearPrefix) => {
    await page.keyboard.press('g');
    await page.keyboard.down('Shift');
    try { await waitNear(nearPrefix); } finally { await page.keyboard.up('Shift'); }
    await waitStill();
    await page.keyboard.press('e');
  };
  const answerQuiz = async (firstWrong) => {
    await page.getByRole('button', {name: /^Begin/}).click();
    for (let q = 0; q < 3; q++) {
      const options = page.locator('.lp-option');
      const n = await options.count();
      let wrongTried = !firstWrong || q > 0;
      for (let i = 0; i < n; i++) {
        await options.nth(i).click();
        const fb = await page.locator('.lp-feedback').textContent();
        if (fb.startsWith('Right')) break;
        if (!wrongTried) { wrongTried = true; rec.wrongFeedback = fb; }
      }
      await page.getByRole('button', {name: /^(Next question|Finish)$/}).click();
    }
    await page.getByText(/Lesson complete/).waitFor();
    await page.getByRole('button', {name: 'Continue'}).click();
  };

  const t0 = Date.now();
  await page.goto(base);
  await hud.waitFor({timeout: 15000});
  await shot('01-arrival');
  assert.equal(await objective(), 'look');

  // Walking with the keyboard (camera-relative): W moves away from the camera.
  const a = await pos();
  await page.keyboard.down('w'); await page.waitForTimeout(900); await page.keyboard.up('w');
  const b = await waitStill();
  rec.walk = {metres: +(Math.hypot(b.x - a.x, b.z - a.z)).toFixed(2), dz: +(b.z - a.z).toFixed(2)};
  assert.ok(b.z < a.z - 0.8, tag + ': W should walk north (away from the camera)');
  // Running covers more ground.
  await page.keyboard.down('Shift'); await page.keyboard.down('w'); await page.waitForTimeout(900);
  assert.equal(await attr('gait'), 'run');
  await page.keyboard.up('w'); await page.keyboard.up('Shift');
  const c = await waitStill();
  rec.run = {metres: +(Math.hypot(c.x - b.x, c.z - b.z)).toFixed(2)};
  assert.ok(rec.run.metres > rec.walk.metres, tag + ': running should cover more ground than walking');

  // Look around: on phones drag the view, on desktop hold L.
  if (mobile) {
    const scene = page.locator('.lp-scene');
    const box = await scene.boundingBox();
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * .4); await page.mouse.down();
    for (let i = 1; i <= 16; i++) await page.mouse.move(box.x + box.width * .8 - i * 18, box.y + box.height * .4);
    await page.mouse.up();
  } else { await page.keyboard.down('l'); await page.waitForTimeout(1000); await page.keyboard.up('l'); }
  await waitObjective('welcome');
  rec.yawAfterLook = Number(await attr('yaw'));
  await shot('02-looked-around');

  // Touch joystick on phones (pointer drag): walks the explorer.
  if (mobile) {
    const stick = page.getByRole('slider', {name: 'Move joystick'});
    const sb = await stick.boundingBox(), s0 = await pos();
    await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await page.mouse.down();
    await page.mouse.move(sb.x + sb.width / 2, sb.y + 4, {steps: 4}); await page.waitForTimeout(900); await page.mouse.up();
    const s1 = await waitStill();
    rec.joystick = {metres: +(Math.hypot(s1.x - s0.x, s1.z - s0.z)).toFixed(2)};
    assert.ok(rec.joystick.metres > 0.8, tag + ': the joystick should walk');
  }

  // Chapter 1. Welcome Stone (guided walk + E), read panel.
  await guideAndUse('welcome');
  await page.getByRole('dialog', {name: 'Welcome to the Sanctuary'}).waitFor();
  await shot('03-welcome-stone');
  await page.getByRole('button', {name: 'Continue'}).click();
  await waitObjective('cottage');
  // Door: open the cottage (save point).
  await guideAndUse('door-home');
  await page.getByRole('dialog', {name: 'Your cottage'}).waitFor();
  await shot('04-cottage-door');
  await page.getByRole('button', {name: 'Continue'}).click();
  rec.savedAfterDoor = await page.evaluate(() => Boolean(localStorage.getItem('lemuria:play:v1:harness')));
  assert.ok(rec.savedAfterDoor, tag + ': the cottage door should save');
  await waitObjective('circle');
  // Prompt by touch/click on phones, E on desktop.
  await page.keyboard.press('g'); await page.keyboard.down('Shift'); await waitNear('circle'); await page.keyboard.up('Shift'); await waitStill();
  const prompt = page.getByTestId('play-prompt');
  rec.circlePrompt = (await prompt.textContent()).trim();
  if (mobile) await prompt.click(); else await page.keyboard.press('Enter');
  await page.getByRole('button', {name: 'Continue'}).click();
  await waitObjective('water-lesson');

  // Chapter 2. Water lesson with one deliberately wrong answer.
  await guideAndUse('water');
  await answerQuiz(true);
  await waitObjective('rill');
  // Rill puzzle: the guide points at the next wrong sluice; first try the market sluice to see the flood warning.
  await page.keyboard.press('g'); await page.waitForTimeout(100); await page.keyboard.press('g'); // re-guide is harmless
  for (let i = 0; i < 4 && await objective() === 'rill'; i++) {
    const before = await objective();
    await page.keyboard.press('g'); await page.keyboard.down('Shift');
    await page.waitForFunction(() => (document.querySelector('[data-play-hud]')?.getAttribute('data-near') ?? '').startsWith('sluice-'), null, {timeout: 120000});
    await page.keyboard.up('Shift'); await waitStill(); await page.keyboard.press('e');
    await page.waitForTimeout(300);
    if (i === 0) await shot('05-sluice');
    void before;
  }
  await waitObjective('soil-lesson');
  rec.rillMessage = await page.locator('.lp-toast').allTextContents();

  // Chapter 3. Soil lesson, then the six orchard steps (existing stewardship route).
  await guideAndUse('soil');
  await answerQuiz(false);
  await waitObjective('orchard');
  for (let k = 0; k < 6; k++) {
    await guideAndUse('task-');
    await page.waitForFunction(n => document.querySelector('[data-testid=play-objective]')?.textContent?.includes(n + '/6') || document.querySelector('[data-play-hud]')?.getAttribute('data-objective') !== 'orchard', k + 1, {timeout: 10000});
    if (k === 0) await shot('06-orchard-step');
  }
  // Chapter 4: districts were all visited on the orchard route; rest on the orchard bench.
  await waitObjective('rest');
  await guideAndUse('seat-');
  await page.waitForFunction(() => document.querySelector('[data-testid=play-gait]')?.textContent === 'Sitting', null, {timeout: 5000});
  await shot('07-resting');

  // Chapter 5. Wisdom lesson and sun stones.
  await waitObjective('wisdom-lesson');
  await guideAndUse('wisdom');
  await answerQuiz(false);
  await waitObjective('stones');
  for (let i = 0; i < 14 && await objective() === 'stones'; i++) {
    const nearId = await attr('near');
    if (!nearId?.startsWith('stone-') || !(await page.evaluate(() => window.__game?.view.guiding === false))) {
      await page.keyboard.press('g'); await page.keyboard.down('Shift');
      await page.waitForFunction(() => (document.querySelector('[data-play-hud]')?.getAttribute('data-near') ?? '').startsWith('stone-'), null, {timeout: 120000});
      await page.keyboard.up('Shift'); await waitStill();
    }
    // Turn until the guide target moves on (the objective target names the next stone to fix).
    const target = await page.evaluate(() => window.__game.objective?.target(window.__game.play, window.__game.ctx)?.label);
    const here = await page.evaluate(() => window.__game.near?.label);
    if (target === here) await page.keyboard.press('e'); else { await page.keyboard.press('g'); await page.keyboard.down('Shift'); await page.waitForFunction(l => window.__game?.near?.label === l, target, {timeout: 120000}); await page.keyboard.up('Shift'); await waitStill(); }
    if (i === 1) await shot('08-sun-stone');
  }
  // Each stone needs several quarter-eighth turns; keep pressing E at the current target.
  for (let i = 0; i < 20 && await objective() === 'stones'; i++) {
    const target = await page.evaluate(() => window.__game.objective?.target(window.__game.play, window.__game.ctx)?.label);
    if (await page.evaluate(() => window.__game.near?.label) !== target) { await page.keyboard.press('g'); await page.keyboard.down('Shift'); await page.waitForFunction(l => window.__game?.near?.label === l, target, {timeout: 120000}); await page.keyboard.up('Shift'); await waitStill(); }
    await page.keyboard.press('e'); await page.waitForTimeout(120);
  }
  await waitObjective('finale');

  // Gamepad: Start pauses, stick walks, A interacts (scripted standard pad).
  await page.evaluate(() => { window.__padOn = true; window.__pad.buttons[9].pressed = true; });
  await page.waitForFunction(() => document.querySelector('[data-play-hud]')?.getAttribute('data-paused') === 'true', null, {timeout: 5000});
  await page.evaluate(() => { window.__pad.buttons[9].pressed = false; });
  await page.waitForTimeout(150);
  await page.evaluate(() => { window.__pad.buttons[9].pressed = true; });
  await page.waitForFunction(() => document.querySelector('[data-play-hud]')?.getAttribute('data-paused') === 'false', null, {timeout: 5000});
  await page.evaluate(() => { window.__pad.buttons[9].pressed = false; });
  const g0 = await pos();
  await page.evaluate(() => { window.__pad.axes[1] = -1; }); await page.waitForTimeout(800); await page.evaluate(() => { window.__pad.axes[1] = 0; });
  const g1 = await waitStill();
  rec.gamepad = {stickMetres: +(Math.hypot(g1.x - g0.x, g1.z - g0.z)).toFixed(2), prompt: (await page.locator('.lp-prompt kbd').count()) ? await page.locator('.lp-prompt kbd').textContent() : null};
  assert.ok(rec.gamepad.stickMetres > 0.8, tag + ': the gamepad stick should walk');
  await page.evaluate(() => { window.__padOn = false; });

  // Chapter 6. Finale: meditate at the heart of the Sanctuary → session summary.
  await guideAndUse('finale');
  await page.getByRole('dialog', {name: 'Session summary'}).waitFor({timeout: 10000});
  rec.summary = await page.getByRole('dialog', {name: 'Session summary'}).innerText();
  assert.match(rec.summary, /Practice in this game/);
  assert.match(rec.summary, /Verified contribution/);
  assert.match(rec.summary, /Not verified contribution/);
  await shot('09-summary');
  await page.getByRole('button', {name: 'Keep exploring'}).click();
  assert.equal(await objective(), 'complete');

  // A discovery (optional): walk to the nearest one with the keyboard guide is not available, so use the API-free route: free roam.
  // Pause menu, settings (free roaming hides the beacon), controls.
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', {name: 'Pause menu'}).waitFor();
  await shot('10-pause');
  await page.getByRole('button', {name: 'Settings'}).click();
  await page.getByLabel('Guidance').selectOption('free');
  await page.getByLabel('Text size').selectOption('1.15');
  await shot('11-settings');
  await page.getByRole('button', {name: 'Done'}).click();
  await page.getByRole('button', {name: 'Controls'}).click();
  await shot('12-controls');
  await page.getByRole('button', {name: 'Back'}).click();
  await page.getByRole('button', {name: 'Save now'}).click();
  await page.getByRole('button', {name: 'Resume'}).click();
  const saved = await pos();
  rec.settings = await page.evaluate(() => JSON.parse(localStorage.getItem('lemuria:play:settings:v1')));
  assert.equal(rec.settings.guidance, 'free');

  // Reload: progress, position and settings resume.
  await page.reload();
  await hud.waitFor();
  await page.waitForTimeout(300);
  const resumed = await pos();
  rec.resume = {saved, resumed, objective: await objective()};
  assert.ok(Math.hypot(saved.x - resumed.x, saved.z - resumed.z) < 0.05, tag + ': reload should resume at the saved position');
  assert.equal(rec.resume.objective, 'complete');

  // Recovery: a corrupt latest save falls back to the previous good save with a notice.
  // (Leave the game first: closing a live session saves it, which would overwrite the corruption.)
  await page.goto(base + 'blank');
  await page.evaluate(() => localStorage.setItem('lemuria:play:v1:harness', '{corrupt'));
  await page.goto(base); await hud.waitFor();
  rec.recovery = await page.locator('.lp-toast').allTextContents();
  assert.ok(rec.recovery.some(t => /previous save was restored/.test(t)), tag + ': corrupt save should fall back to the previous save');
  // Travel: Future Earth gate saves, then asks the app to navigate.
  await page.evaluate(() => { window.__game.actions.travel('/worlds/future-earth', 'portal-technology'); });
  rec.travel = await page.evaluate(() => window.__travelled);
  assert.equal(rec.travel, '/worlds/future-earth');
  rec.seconds = Math.round((Date.now() - t0) / 1000);
  await shot('13-after-recovery');
  rec.errors = errors;
  assert.deepEqual(errors, [], tag + ': page errors');
  await context.close();
  rec.video = (await page.video()?.path()) ?? null;
  report.runs.push(rec);
  console.log(tag, 'ok', JSON.stringify({walk: rec.walk, run: rec.run, joystick: rec.joystick, gamepad: rec.gamepad, resume: rec.resume.objective, seconds: rec.seconds}));
}

try {
  await run('desktop', {width: 1280, height: 800}, false);
  await run('mobile-390', {width: 390, height: 844}, true);
} finally {
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.kill();
}
