// Dependency-free static smoke checks. Run: node tests/smoke.mjs
// These tests do not prove live Supabase authentication or database isolation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const account = file('account.html');
const home = file('index.html');
const config = file('config.js');
const schema = file('schema.sql');
const earnings = file('earnings.html');
const monetizeSchema = file('monetization-schema.sql');
const privateVideoSchema = file('private-video-schema.sql');
const review = file('review.html');
const publishingSchema = file('public-publishing-schema.sql');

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


// Review-gated public video publishing (static invariants, not a browser E2E).
assert.ok(account.includes("from('publication_requests')"),'Account can request review');
assert.ok(account.includes("'Request public release'"),'Owner gets review request action');
assert.ok(account.includes("'withdrawn'"),'Owner can unpublish');
assert.ok(account.includes(".eq('owner_id',user.id)"),'Owner library filters out uploads belonging to others');
assert.ok(account.includes('id="reviewer-link" hidden'), 'Review tools are initially hidden');
assert.ok(account.includes("from('platform_reviewers')"),'Reviewer link checks database role');
assert.ok(review.includes("from('platform_reviewers')"),'Reviewer page checks authorization');
assert.ok(review.includes("createSignedUrl(file.storage_path,600)"),'Reviewers can preview submissions');
assert.ok(review.includes("decide('approved')")&&review.includes("decide('rejected')"),'Reviewers can approve and reject');
assert.ok(home.includes('id="community"'), 'Homepage includes community Discover');
assert.ok(home.includes('id="public-grid"'), 'Approved video grid is present');
assert.ok(home.includes("eq('status','approved')"), 'Homepage explicitly filters approved requests');
assert.ok(home.includes("createSignedUrl(video.storage_path,600)"), 'Public playback signs approved storage objects');
assert.match(publishingSchema,/alter table public\.publication_requests enable row level security/i);
assert.match(publishingSchema,/alter table public\.platform_reviewers enable row level security/i);
assert.match(publishingSchema,/for insert to authenticated[\s\S]*status='pending'/i);
assert.match(publishingSchema,/for update to authenticated[\s\S]*status in \('approved','rejected','pending'\)/i);
assert.match(publishingSchema,/for select to anon,authenticated[\s\S]*status='approved'/i);
assert.match(publishingSchema,/revoke truncate, trigger, references on public\.creator_uploads from anon, authenticated/i);
const homeModules=[...home.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
assert.equal(homeModules.length,1,'Exactly one homepage public-feed module exists');
new AsyncFunction(homeModules[0][1].replace(/^import .*$/gm, ''));
const reviewModule=review.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(reviewModule,'Reviewer module exists');
new AsyncFunction(reviewModule[1].replace(/^import .*$/gm, ''));


// Single-player and scroll-away behavior regression tests.
const guard=file('playback-guard.js');
for(const [label,page] of [['home',home],['account',account],['review',review]]){
  assert.ok(page.includes('<script src="playback-guard.js"></script>'),
    label+' includes shared playback guard');
}
assert.match(guard, /window\.addEventListener\('scroll', pauseOffscreenVideos/);
assert.match(guard, /MIN_VISIBLE_FRACTION = 0\.5/);
assert.ok(home.includes("previous.pause();previous.removeAttribute('src');previous.load()"),'Old local video is stopped');
assert.ok(home.includes("playing.pause();playing.removeAttribute('src');playing.load()"),'Old public video is stopped');
assert.ok(home.includes("requestId!==latestPublicPlayRequest"),'Overlapping URL requests are ignored');
assert.ok(review.includes("pendingEl.querySelectorAll('video').forEach(video=>video.pause())"),'Re-rendering review queue stops its players');

// Execute the actual shared guard with mock DOM and window to verify its behavior.
class TestMedia {
  constructor(rect) { this.rect=rect; this.paused=true; this.pauses=0; }
  getBoundingClientRect(){return this.rect;}
  pause(){this.paused=true;this.pauses++;}
}
const rect=(top,bottom)=>({top,bottom,left:0,right:400,width:400,height:300});
const videoA=new TestMedia(rect(50,350)),videoB=new TestMedia(rect(75,375));
const documentListeners=new Map(),windowListeners=new Map();
const fakeDocument={
  documentElement:{clientWidth:400},hidden:false,
  addEventListener:(name,fn)=>documentListeners.set(name,fn),
  querySelectorAll:(selector)=>selector==='video'||selector==='video,audio'?[videoA,videoB]:[]
};
const fakeWindow={
  innerWidth:400,innerHeight:600,
  addEventListener:(name,fn)=>windowListeners.set(name,fn)
};
runInNewContext(guard,{window:fakeWindow,document:fakeDocument,HTMLMediaElement:TestMedia});
videoA.paused=false;videoB.paused=false;
documentListeners.get('play')({target:videoB});
assert.equal(videoA.paused,true,'Playing second video pauses first');
videoB.paused=false;videoB.rect=rect(-140,160); // 160 / 300 = 53% visible
windowListeners.get('scroll')();
assert.equal(videoB.paused,false,'Video stays playing while most is in view');
videoB.rect=rect(-180,120); // 120 / 300 = 40% visible
windowListeners.get('scroll')();
assert.equal(videoB.paused,true,'Video auto-pauses when mostly off screen');
videoB.rect=rect(10,310);
windowListeners.get('scroll')();
assert.equal(videoB.paused,true,'Scrolling back never auto-resumes a paused video');
videoB.paused=false;
fakeDocument.hidden=true;
documentListeners.get('visibilitychange')();
assert.equal(videoB.paused,true,'Switching apps pauses playback');

console.log('Static smoke checks passed. Live auth, email and isolation still require a staging test.');
