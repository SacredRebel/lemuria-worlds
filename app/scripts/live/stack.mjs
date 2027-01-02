#!/usr/bin/env node
// A disposable Playground backend for multiplayer checks: real Supabase Postgres, real GoTrue sessions and real
// PostgREST on loopback, built from Playground's own migrations. Never a hosted project; every value here is a fixture.
//   PLAYGROUND_DIR=<playground-app checkout> GOTRUE_DIR=<unpacked auth release> node scripts/live/stack.mjs
//   LIVE_SAFETY_DIR=<docs/design/proposed/live-safety of branch arch/live-safety>   also applies that proposal on top
// Prints "ready" and serves http://localhost:54321 until stopped. Needs Docker. All data is discarded.
import {spawn, execFileSync} from 'node:child_process';
import {createHmac} from 'node:crypto';
import {createServer, request} from 'node:http';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const PG = process.env.PLAYGROUND_DIR, GT = process.env.GOTRUE_DIR;
if (!PG || !GT) { console.error('Set PLAYGROUND_DIR and GOTRUE_DIR'); process.exit(2); }
export const SECRET = 'fixture-only-jwt-secret-with-more-than-32-characters';
const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
export function fixtureKey(role) { const h = b64({alg: 'HS256', typ: 'JWT'}) + '.' + b64({iss: 'fixture', role, iat: 1700000000, exp: 4000000000}); return h + '.' + createHmac('sha256', SECRET).update(h).digest('base64url'); }
const docker = (...a) => execFileSync('docker', a, {encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DB = 'lemlive-db', REST = 'lemlive-rest';
const sql = (text, user = 'postgres') => execFileSync('docker', ['exec', '-i', '-e', 'PGPASSWORD=postgres', DB, 'psql', '-h', 'localhost', '-U', user, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-At'], {input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1e8});

for (const n of [DB, REST]) try { docker('rm', '-f', n); } catch { /* not there */ }
docker('run', '-d', '--name', DB, '-e', 'POSTGRES_PASSWORD=postgres', '-e', 'JWT_SECRET=' + SECRET, '-p', '127.0.0.1:54322:5432', process.env.LIVE_DB_IMAGE || 'supabase/postgres:17.6.1.063');
for (let n = 0; ; n++) { try { sql('select 1', 'supabase_admin'); await sleep(1200); sql('select 1', 'supabase_admin'); break; } catch (e) { if (n > 60) throw e; await sleep(500); } }
sql("alter role supabase_auth_admin password 'postgres'; alter role authenticator password 'postgres'; alter role postgres password 'postgres';", 'supabase_admin');

const env = {...process.env, GOTRUE_API_HOST: '127.0.0.1', PORT: '54399', API_EXTERNAL_URL: 'http://localhost:54321/auth/v1', GOTRUE_DB_DRIVER: 'postgres',
  DATABASE_URL: 'postgres://supabase_auth_admin:postgres@127.0.0.1:54322/postgres?search_path=auth&sslmode=disable', GOTRUE_SITE_URL: 'http://localhost:4173', GOTRUE_URI_ALLOW_LIST: '*', GOTRUE_JWT_SECRET: SECRET,
  GOTRUE_JWT_EXP: process.env.LIVE_JWT_EXP || '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role', GOTRUE_DISABLE_SIGNUP: 'false', GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true',
  GOTRUE_MAILER_AUTOCONFIRM: 'true', GOTRUE_DB_MIGRATIONS_PATH: join(GT, 'migrations'), GOTRUE_LOG_LEVEL: 'error', GOTRUE_RATE_LIMIT_TOKEN_REFRESH: '10000', GOTRUE_SMTP_MAX_FREQUENCY: '1s'};
const bin = join(GT, 'auth');
execFileSync(bin, ['migrate'], {env, stdio: ['ignore', 'ignore', 'inherit']});
// Storage is not part of these checks: only the tables Playground's older migrations name.
sql(`create schema if not exists storage; grant usage on schema storage to postgres,anon,authenticated,service_role;
create table if not exists storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[],created_at timestamptz default now());
create table if not exists storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,metadata jsonb,created_at timestamptz default now());
alter table storage.objects enable row level security; alter table storage.buckets owner to postgres; alter table storage.objects owner to postgres;
create or replace function storage.foldername(name text) returns text[] language sql as $f$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $f$;`, 'supabase_admin');
const auth = spawn(bin, ['serve'], {env, stdio: 'ignore'});
const only = process.env.LIVE_MIGRATIONS_UNTIL;
for (const f of readdirSync(join(PG, 'supabase/migrations')).filter((n) => n.endsWith('.sql')).sort()) {
  if (only && f > only) break;
  try { sql(readFileSync(join(PG, 'supabase/migrations', f), 'utf8')); } catch (e) { console.error('Migration failed: ' + f + '\n' + e.stderr); auth.kill(); process.exit(1); }
}
if (process.env.LIVE_SAFETY_DIR) for (const f of readdirSync(process.env.LIVE_SAFETY_DIR).filter((n) => /^\d{14}_.*\.sql$/.test(n)).sort()) {
  try { sql(readFileSync(join(process.env.LIVE_SAFETY_DIR, f), 'utf8')); } catch (e) { console.error('Migration failed: ' + f + '\n' + e.stderr); auth.kill(); process.exit(1); }
}
// The server's own switch is closed after the migration. Only this disposable copy opens it.
if (!only || only >= '20261222030000') sql('update playground_private.live_switch set open=true');
docker('run', '-d', '--name', REST, '--network', 'host', '-e', 'PGRST_DB_URI=postgres://authenticator:postgres@127.0.0.1:54322/postgres', '-e', 'PGRST_DB_SCHEMAS=public', '-e', 'PGRST_DB_ANON_ROLE=anon', '-e', 'PGRST_JWT_SECRET=' + SECRET,
  '-e', 'PGRST_SERVER_PORT=54398', '-e', 'PGRST_SERVER_HOST=127.0.0.1', '-e', 'PGRST_DB_POOL=' + (process.env.LIVE_POOL || '10'), 'postgrest/postgrest:v13.0.7');

const cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*,authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer,content-profile,accept-profile', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-max-age': '600'};
const gate = createServer((q, s) => {
  if (q.method === 'OPTIONS') { s.writeHead(204, cors); s.end(); return; }
  const [port, path] = q.url.startsWith('/auth/v1') ? [54399, q.url.slice(8)] : q.url.startsWith('/rest/v1') ? [54398, q.url.slice(8)] : [0, ''];
  if (!port) { s.writeHead(404, cors); s.end(); return; }
  const headers = {...q.headers, host: '127.0.0.1:' + port}; if (!headers.authorization && headers.apikey) headers.authorization = 'Bearer ' + headers.apikey;
  const up = request({host: '127.0.0.1', port, path: path || '/', method: q.method, headers}, (r) => { const h = {...r.headers}; for (const k of Object.keys(h)) if (k.startsWith('access-control')) delete h[k]; s.writeHead(r.statusCode, {...h, ...cors}); r.pipe(s); });
  up.on('error', () => { if (!s.headersSent) s.writeHead(502, cors); s.end(); }); q.pipe(up);
});
gate.keepAliveTimeout = 60000; gate.listen(54321);
for (let n = 0; n < 80; n++) { const ok = await Promise.all(['/auth/v1/health', '/rest/v1/'].map((p) => fetch('http://localhost:54321' + p, {headers: {apikey: fixtureKey('anon')}}).then((r) => r.ok, () => false))); if (ok.every(Boolean)) break; await sleep(250); }
const stop = () => { auth.kill(); gate.close(); for (const n of [REST, DB]) try { docker('rm', '-f', n); } catch { /* gone */ } process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
console.log('ready');
