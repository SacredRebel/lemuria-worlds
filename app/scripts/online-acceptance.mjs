#!/usr/bin/env node
// L-06 online multiplayer acceptance: two independent authenticated accounts (A, B) and an
// unauthorized outsider (X) against Playground's playground_world_action RPC.
//
// DISPOSABLE PROJECTS ONLY. It refuses the hosted Playground project. Run it against a fresh or
// baseline-upgraded disposable Supabase stack with the exact forward migration applied, where
// A and B hold an active room grant for ACCEPT_ROOM and X does not.
//
//   ACCEPT_URL, ACCEPT_PUBLIC_KEY            disposable project URL and publishable/anon key
//   ACCEPT_TOKEN_A, ACCEPT_TOKEN_B, ACCEPT_TOKEN_X   user access tokens (never printed)
//   ACCEPT_ROOM                              room id with grants for A and B only
//   node scripts/online-acceptance.mjs --phase=main
//   (operator revokes B's room grant, or B's session, with A and B still connected)
//   node scripts/online-acceptance.mjs --phase=after-revoke
//
// Prints a JSON report with no tokens or user ids. Exit code 1 if any check fails.
// Passing this does not enable anything: online stays off until community/online-acceptance.json
// records the reviewed evidence, approver, date and migration commit.
import assert from 'node:assert/strict';

const env = process.env;
const phase = (process.argv.find(a => a.startsWith('--phase=')) || '--phase=main').slice(8);
const need = ['ACCEPT_URL', 'ACCEPT_PUBLIC_KEY', 'ACCEPT_TOKEN_A', 'ACCEPT_TOKEN_B', 'ACCEPT_TOKEN_X', 'ACCEPT_ROOM'];
const missing = need.filter(k => !env[k]);
if (missing.length) { console.error('Missing: ' + missing.join(', ')); process.exit(2); }
if (/prxxjicrzhfosqggqtup/.test(env.ACCEPT_URL)) { console.error('Refusing the hosted Playground project. Use a disposable stack.'); process.exit(2); }
if (!/^[a-z0-9:-]{1,64}$/.test(env.ACCEPT_ROOM)) { console.error('Invalid ACCEPT_ROOM'); process.exit(2); }

const sub = (token) => { try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub || null; } catch { return null; } };
const users = {A: env.ACCEPT_TOKEN_A, B: env.ACCEPT_TOKEN_B, X: env.ACCEPT_TOKEN_X};
const uids = Object.fromEntries(Object.entries(users).map(([k, t]) => [k, sub(t)]));
if (Object.values(uids).some(u=>typeof u!=='string'||!u) || new Set(Object.values(uids)).size!==3) { console.error('Three distinct authenticated account tokens are required.'); process.exit(2); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function act(who, action, data = {}, room = env.ACCEPT_ROOM) {
  const res = await fetch(env.ACCEPT_URL.replace(/\/$/, '') + '/rest/v1/rpc/playground_world_action', {
    method: 'POST',
    headers: {apikey: env.ACCEPT_PUBLIC_KEY, authorization: 'Bearer ' + users[who], 'content-type': 'application/json'},
    body: JSON.stringify({p_room: room, p_action: action, p_data: data}),
  });
  const body = await res.json().catch(() => null);
  return {ok: res.ok, body, error: res.ok ? null : String(body?.message || res.status)};
}
const poll = async (who, x = 0, z = 0) => { await sleep(260); return act(who, 'poll', {x, z}); };
const leaks = (snapshot) => Object.values(uids).filter(Boolean).filter(u => JSON.stringify(snapshot).includes(u));

const report = {phase, checks: []};
async function check(name, fn) {
  try { await fn(); report.checks.push({name, pass: true}); }
  catch (e) { report.checks.push({name, pass: false, detail: (e instanceof Error ? e.message : String(e)).slice(0, 300)}); }
}

if (phase === 'main') {
  let aliasA = '', aliasB = '', idOfAForB = '', idOfBForA = '';
  await check('A and B join with server-owned aliases', async () => {
    const a = await poll('A'); assert.ok(a.ok, a.error); aliasA = a.body.alias;
    const b = await poll('B'); assert.ok(b.ok, b.error); aliasB = b.body.alias;
    assert.ok(aliasA && aliasB && aliasA !== aliasB);
  });
  await check('A and B see each other; ids are room aliases, never auth ids', async () => {
    const a = await poll('A'); const b = await poll('B');
    const peerB = a.body.peers.find(p => p.name === aliasB); const peerA = b.body.peers.find(p => p.name === aliasA);
    assert.ok(peerA && peerB, 'peers missing');
    idOfAForB = peerA.id; idOfBForA = peerB.id;
    assert.notEqual(peerA.id, uids.A); assert.notEqual(peerB.id, uids.B);
  });
  await check('outsider X cannot read, join, chat, block or report', async () => {
    for (const [action, data] of [['poll', {x: 0, z: 0}], ['chat', {text: 'hi', scope: 'room'}], ['block', {target: idOfAForB}], ['report', {target: idOfAForB, reason: 'x'}], ['leave', {}]]) {
      const r = await act('X', action, data); assert.equal(r.ok, false, 'X allowed: ' + action);
    }
    const a = await poll('A'); assert.ok(!a.body.peers.some(p => p.name !== aliasB), 'unexpected traveler visible');
  });
  await check('sender identity is server-owned: spoofed name and sender fields are ignored', async () => {
    await sleep(1100);
    const r = await act('A', 'chat', {id: crypto.randomUUID(), text: 'spoof-check', scope: 'room', name: 'Admin', sender: uids.B});
    assert.ok(r.ok, r.error);
    const b = await poll('B'); const line = b.body.lines.find(l => l.text === 'spoof-check');
    assert.ok(line, 'not delivered'); assert.equal(line.name, aliasA);
  });
  await check('exact retry is deduplicated; reused id with different text is refused', async () => {
    await sleep(1100);
    const id = crypto.randomUUID();
    assert.ok((await act('A', 'chat', {id, text: 'once-only', scope: 'room'})).ok);
    await sleep(300);
    await act('A', 'chat', {id, text: 'once-only', scope: 'room'});
    await sleep(300);
    assert.equal((await act('A', 'chat', {id, text: 'changed', scope: 'room'})).ok, false);
    const b = await poll('B'); assert.equal(b.body.lines.filter(l => l.text === 'once-only').length, 1);
  });
  await check('rate limits: requests under 200 ms and chats under 1 s are refused', async () => {
    await sleep(1100);
    assert.ok((await act('A', 'chat', {id: crypto.randomUUID(), text: 'rate-1', scope: 'room'})).ok);
    const fast = await act('A', 'poll', {x: 0, z: 0}); assert.equal(fast.ok, false, 'fast poll allowed');
    await sleep(250);
    const chat2 = await act('A', 'chat', {id: crypto.randomUUID(), text: 'rate-2', scope: 'room'}); assert.equal(chat2.ok, false, 'fast chat allowed');
  });
  await check('message privacy: nearby chat does not reach a distant member; room chat does', async () => {
    for (let i = 0; i < 12; i++) { await poll('B', 8, 0); await poll('A', 0, 0); }
    await sleep(1100);
    assert.ok((await act('A', 'chat', {id: crypto.randomUUID(), text: 'nearby-secret', scope: 'nearby'})).ok);
    await sleep(1100);
    assert.ok((await act('A', 'chat', {id: crypto.randomUUID(), text: 'room-hello', scope: 'room'})).ok);
    const b = await poll('B', 8, 0);
    assert.ok(!b.body.lines.some(l => l.text === 'nearby-secret'), 'nearby message leaked');
    assert.ok(b.body.lines.some(l => l.text === 'room-hello'), 'room message missing');
  });
  await check('account isolation: snapshots never contain any auth user id', async () => {
    const a = await poll('A'); const b = await poll('B', 8, 0);
    assert.deepEqual(leaks(a.body), []); assert.deepEqual(leaks(b.body), []);
  });
  await check('report is accepted once per minute', async () => {
    await sleep(300);
    assert.ok((await act('A', 'report', {target: idOfBForA, reason: 'acceptance fixture'})).ok);
    await sleep(300);
    assert.equal((await act('A', 'report', {target: idOfBForA, reason: 'again'})).ok, false);
  });
  await check('block: B stops receiving A', async () => {
    await poll('B', 8, 0);
    assert.ok((await act('B', 'block', {target: idOfAForB})).ok);
    await sleep(1100);
    await act('A', 'chat', {id: crypto.randomUUID(), text: 'after-block', scope: 'room'});
    const b = await poll('B', 8, 0); assert.ok(!b.body.lines.some(l => l.text === 'after-block'));
  });
  await check('another room is isolated without its own grant', async () => {
    const other = await act('A', 'poll', {x: 0, z: 0}, env.ACCEPT_ROOM.slice(0, 50) + '-other'); assert.equal(other.ok, false);
  });
} else if (phase === 'after-revoke') {
  await check('revoked B is denied on the next request', async () => {
    const b = await poll('B'); assert.equal(b.ok, false, 'revoked account still allowed');
  });
  await check('A continues and no longer sees B after presence expiry', async () => {
    await sleep(16000);
    const a = await poll('A'); assert.ok(a.ok, a.error); assert.equal(a.body.peers.length, 0);
  });
  await check('leave clears presence', async () => {
    assert.ok((await act('A', 'leave')).ok);
  });
} else { console.error('Unknown phase'); process.exit(2); }

console.log(JSON.stringify(report, null, 2));
process.exitCode = report.checks.every(c => c.pass) ? 0 : 1;
