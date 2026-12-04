// Dependency-free static smoke checks. Run: node tests/smoke.mjs
// These tests do not prove live Supabase authentication or database isolation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const account = file('account.html');
const home = file('index.html');
const config = file('config.js');
const schema = file('schema.sql');
const earnings = file('earnings.html');
const monetizeSchema = file('monetization-schema.sql');
const privateVideoSchema = file('private-video-schema.sql');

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

assert.ok(home.includes('href="earnings.html"'), 'Homepage links to Creator Studio');
assert.ok(account.includes('href="earnings.html"'), 'Signed-in account links to Creator Studio');
assert.ok(earnings.includes('Payments are not active yet'), 'No live payments are claimed');
assert.ok(earnings.includes("from('creator_monetization_settings')"), 'Settings are read from Supabase');
assert.ok(earnings.includes('auth.getUser()'), 'Signed-in identity checked');
assert.ok(earnings.includes('Payments remain disabled'), 'Preference save cannot charge');
assert.ok(!/sk_test_|sk_live_|sb_secret_/.test(earnings), 'No backend secrets in page');
assert.match(monetizeSchema, /enable row level security/i);
assert.match(monetizeSchema, /auth\.uid\(\)/);
const earningsModule = earnings.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(earningsModule, 'Creator Studio script exists');
new AsyncFunction(earningsModule[1].replace(/^import .*$/gm, ''));

assert.ok(account.includes('max 50 MB'), 'Uploader advertises 50 MB pilot');
assert.ok(account.includes('MAX_VIDEO_SIZE=50*1024*1024'), 'Client limits file size to 50 MiB');
assert.ok(account.includes("new tus.Upload(file"), 'Uses resumable uploads');
assert.ok(account.includes('chunkSize:6*1024*1024'), 'Uses six MiB chunks');
assert.ok(account.includes('findPreviousUploads()'), 'Can resume an interrupted upload');
assert.ok(account.includes('fingerprint:()=>Promise.resolve'), 'Resuming is bound to owner and file path');
assert.ok(account.includes('id="upload-progress"'), 'Progress meter is visible when needed');
assert.ok(account.includes('id="upload-pause"'), 'Pause/resume control exists');
assert.ok(account.includes("onError:reject"), 'TUS errors surface to the user');
assert.ok(privateVideoSchema.includes('52428800'), 'Private Storage and metadata use 50 MiB ceiling');
assert.match(privateVideoSchema,/alter table public\.creator_uploads enable row level security/i);
assert.match(privateVideoSchema,/on storage\.objects\s+for insert to authenticated/i);
assert.match(privateVideoSchema,/public,?\s*file_size_limit/i);

console.log('Static smoke checks passed. Live auth, email and isolation still require a staging test.');
