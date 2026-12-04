// Dependency-free static smoke checks. Run: node tests/smoke.mjs
// These tests do not prove live Supabase authentication or database isolation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const account = file('account.html');
const home = file('index.html');
const config = file('config.js');
const schema = file('schema.sql');

assert.match(home, /href="account\.html"/);
assert.match(home, /indexedDB\.open\('visionaryforge'/);
assert.match(account, /import \{url,key\} from '\.\/config\.js'/);
assert.match(config, /export const url = 'https:\/\/[a-z0-9]+\.supabase\.co'/);
assert.match(config, /export const key = 'sb_publishable_[A-Za-z0-9_-]+'/);
assert.doesNotMatch(config, /export const key\s*=\s*['"](?:sb_secret_|eyJ)/);
assert.match(account, /@supabase\/supabase-js@2\.\d+\.\d+\/\+esm/);
assert.match(account, /emailRedirectTo:redirectUrl/);
assert.match(account, /resetPasswordForEmail/);
assert.match(account, /PASSWORD_RECOVERY/);
assert.match(account, /\.eq\('owner_id',user\.id\)/);
assert.match(schema, /alter table public\.profiles enable row level security/i);
assert.match(schema, /alter table public\.video_drafts enable row level security/i);
const match = account.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(match, 'Creator account module script exists');
const inlineScript = match[1].replace(/^import .*$/gm, '');
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
new AsyncFunction(inlineScript); // Parse script without running it.
console.log('Static smoke checks passed. Live auth, email and isolation still require a staging test.');
