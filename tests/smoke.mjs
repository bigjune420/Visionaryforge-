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
const appearanceStyles = file('appearance.css');
const appearanceScript = file('appearance.js');
const channelsSchema = file('channels-thumbnails-schema.sql');
const premiumStyles = file('premium.css');
const studioStyles = file('creator-studio.css');
const channel = file('channel.html');
const marketplace = file('marketplace.html');
const marketReview = file('marketplace-review.html');
const marketplaceSchema = file('marketplace-schema.sql');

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
assert.equal(videoB.paused,true,'Switching apps pauses ordinary playback');

// Browser-confirmed PiP is exempt from scroll and visibility pauses, not single-player or navigation cleanup.
fakeDocument.pictureInPictureElement=videoB;
videoB.paused=false;
videoB.rect=rect(-300,0);
windowListeners.get('scroll')();
assert.equal(videoB.paused,false,'Confirmed PiP survives scrolling out of view');
videoA.paused=false;
documentListeners.get('visibilitychange')();
assert.equal(videoA.paused,true,'Ordinary background media still pauses during PiP');
assert.equal(videoB.paused,false,'Confirmed PiP survives background visibility change');
fakeDocument.pictureInPictureElement=null;
documentListeners.get('visibilitychange')();
assert.equal(videoB.paused,true,'Background playback pauses after PiP ends on visibility check');
fakeDocument.pictureInPictureElement=videoB;
videoB.paused=false;videoA.paused=false;
documentListeners.get('play')({target:videoA});
assert.equal(videoB.paused,true,'Explicit second playback still stops PiP');
videoB.paused=false;
windowListeners.get('pagehide')();
assert.equal(videoB.paused,true,'Page navigation still cleans up PiP playback');


// Ten-second muted preview tests (mocked scroll observer; no real network call).
const autoPreview=file('auto-preview.js');
new Function(autoPreview);
assert.match(autoPreview,/const DELAY_MS = 4000/);
assert.match(autoPreview,/const MIN_VISIBLE = 0\.65/);
assert.match(autoPreview,/entry\.media\.muted = true/);
assert.match(autoPreview,/entry\.media\.playsInline = true/);
assert.ok(home.includes('<script src="auto-preview.js"></script>'),'Preview controller is loaded on Discover');
assert.ok(home.includes('window.VFAutoPreview?.watch(stage,preview,hint'),'Local cards support preview');
assert.ok(home.includes('window.VFAutoPreview?.watch(stage,inlineVideo,hint'),'Approved videos support preview');
assert.ok(home.includes('window.VFAutoPreview?.clear(grid)'),'Feed refresh cleans up old previews');
assert.ok(home.includes('window.VFAutoPreview?.cancel()'),'Manual play cancels muted previews');
assert.ok(home.includes("createSignedUrl(video.storage_path,600)"),'Approved preview uses private signed URLs');
assert.ok(home.includes("Auto-preview after 4s · muted"),'Preview delay and mute behavior are shown to viewers');

const previewDocumentListeners=new Map(),previewWindowListeners=new Map(),previewTimers=new Map();
let previewObserver,previewTimerId=0;
class FakeIntersectionObserver{
  constructor(callback){this.callback=callback;previewObserver=this;}
  observe(){} unobserve(){}
  show(target,ratio){this.callback([{target,intersectionRatio:ratio}]);}
}
const fakeVideo=(isPreview=true)=>({
  paused:true,muted:false,defaultMuted:false,playsInline:false,hidden:true,played:0,pauses:0,
  classList:{contains:k=>isPreview&&k==='inline-preview'},
  play(){this.paused=false;this.played++;return Promise.resolve();},
  pause(){this.paused=true;this.pauses++;},
  load(){},setAttribute(){},removeAttribute(){}
});
const makeStage=()=>{
 const values=new Set();
 return {isConnected:true,classList:{add:k=>values.add(k),remove:k=>values.delete(k),contains:k=>values.has(k)}};
};
const previewVideo1=fakeVideo(),previewVideo2=fakeVideo(),fullVideo=fakeVideo(false);
const previewDocument={
  hidden:false,
  addEventListener:(event,handler)=>previewDocumentListeners.set(event,handler),
  querySelectorAll:()=>[previewVideo1,previewVideo2,fullVideo]
};
const previewWindow={
  addEventListener:(event,handler)=>previewWindowListeners.set(event,handler)
};
const previewContext={
  document:previewDocument,window:previewWindow,IntersectionObserver:FakeIntersectionObserver,
  setTimeout:(callback,delay)=>{const id=++previewTimerId;previewTimers.set(id,{callback,delay});return id;},
  clearTimeout:id=>previewTimers.delete(id),
  URL:{revokeObjectURL:()=>{}}
};
runInNewContext(autoPreview,previewContext);
const controller=previewWindow.VFAutoPreview;
const stage1=makeStage(),stage2=makeStage();
const hint1={textContent:'Preview in 4s'},hint2={textContent:'Preview in 4s'};
let firstPreviewUrlFetches=0;
controller.watch(stage1,previewVideo1,hint1,async()=>{firstPreviewUrlFetches++;return 'https://example.test/v1.mp4';});
previewObserver.show(stage1,1);
assert.equal(previewTimers.size,1,'First visible video schedules preview');
assert.equal(Array.from(previewTimers.values())[0].delay,4000,'Preview waits 4 seconds');
assert.equal(previewVideo1.played,0,'No autoplay before 4 seconds');
let [nextPreviewId,nextPreviewTimer]=previewTimers.entries().next().value;
previewTimers.delete(nextPreviewId);nextPreviewTimer.callback();
await new Promise(setImmediate);
assert.equal(previewVideo1.played,1,'First video auto previews after timer');
assert.equal(previewVideo1.muted,true,'Auto preview is muted');
assert.equal(previewVideo1.playsInline,true,'Auto preview plays inline on Android');
assert.ok(stage1.classList.contains('previewing'),'Preview layout activated');
assert.equal(firstPreviewUrlFetches,1,'Initial preview generates one link');
previewVideo1.currentTime=3.25;
previewObserver.show(stage1,0.2);
assert.equal(previewVideo1.paused,true,'Preview pauses when scrolled out of view');
previewObserver.show(stage1,1);
await new Promise(setImmediate);
assert.equal(previewTimers.size,0,'Returning to preview requires no new countdown');
assert.equal(previewVideo1.played,2,'Scrolling back automatically resumes muted preview');
assert.equal(previewVideo1.paused,false,'Returning preview plays immediately');
assert.equal(previewVideo1.currentTime,3.25,'Preview resumes from previous playback position');
assert.equal(firstPreviewUrlFetches,1,'Resuming does not generate another signed link');
assert.equal(previewVideo1.muted,true,'Resumed preview stays muted');

controller.watch(stage2,previewVideo2,hint2,async()=>'https://example.test/v2.mp4');
previewObserver.show(stage1,0);
previewObserver.show(stage2,1);
assert.equal(previewTimers.size,1,'Second card can schedule its own preview');
previewDocument.hidden=true;previewDocumentListeners.get('visibilitychange')();
assert.equal(previewTimers.size,0,'Going to background cancels pending autoplay');
previewDocument.hidden=false;previewDocumentListeners.get('visibilitychange')();
assert.equal(previewTimers.size,1,'Returning to visible card requires another full delay');
fullVideo.paused=false;
previewDocumentListeners.get('play')({target:fullVideo});
assert.equal(previewTimers.size,0,'User-initiated full playback cancels pending autoplay');
previewObserver.show(stage2,1);
assert.equal(previewTimers.size,0,'Full playback is never interrupted by autoplay');
fullVideo.paused=true;
controller.clear({contains:stage=>stage===stage1||stage===stage2});
assert.equal(previewTimers.size,0,'Removing feed cards cleans up preview timers');


// Cinematic channel, real thumbnail and public discovery feature checks.
assert.ok(home.includes('href="premium.css"') && home.includes('id="public-filters"'),'Premium public Discover layout exists');
assert.ok(home.includes('select(\'id,owner_id,title,storage_path,thumbnail_path,category,created_at\')'),'Public listing loads category and thumbnail data');
assert.ok(home.includes("createSignedUrl(video.thumbnail_path,600)"),'Approved thumbnails use short-lived image links');
assert.ok(home.includes("creatorLink.href='channel.html?id='"),'Video creator names link to their channel');
assert.ok(home.includes('filterPublicGrid()'),'Public category and search filter is wired');
assert.ok(home.includes("window.VFAutoPreview?.watch(stage,inlineVideo"),'4-second auto preview stays connected');
assert.ok(home.includes("window.VFAutoPreview?.cancel()"),'Manual playback still cancels preview');
assert.ok(account.includes('href="creator-studio.css"'),'Creator Studio uses premium styling');
assert.ok(account.includes('id="bio" maxlength="280"'),'Creators have an editable bio');
assert.ok(account.includes('id="public-channel-link"'),'Creator Studio links to the public channel');
assert.ok(account.includes('id="upload-category"'),'Creator upload includes category');
assert.ok(account.includes("const THUMBNAIL_BUCKET='creator-thumbnails'"),'Creator uploads use private thumbnail storage');
assert.ok(account.includes('canvas.toBlob(resolve'), 'Thumbnails are compressed in browser');
assert.ok(account.includes("update({thumbnail_path:path})"),'Creator thumbnail path is saved to database');
assert.ok(channel.includes('href="premium.css"'),'Public channel has premium styling');
assert.ok(channel.includes("eq('status','approved')"),'Creator channel filters approved video IDs');
assert.ok(channel.includes("eq('owner_id',channelId)"),'Creator channel shows only that creator');
assert.ok(channel.includes("select('display_name,bio')"),'Creator profile bio is shown');
assert.ok(channel.includes('createSignedUrl(video.thumbnail_path,600)'), 'Creator channel reads approved signed thumbnails');
assert.ok(channel.includes('window.VFAutoPreview?.watch(stage,preview'),'Creator channel retains muted auto-preview');
const channelModule = channel.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(channelModule,'Creator channel module is present');
new AsyncFunction(channelModule[1].replace(/^import .*$/gm,''));
assert.ok(premiumStyles.includes('@media(max-width:650px)'), 'Premium mobile layout exists');
assert.ok(studioStyles.includes('.creator-thumbnail'), 'Creator thumbnail upload preview is styled');
assert.match(channelsSchema,/creator_uploads_thumbnail_owner_folder/);
assert.match(channelsSchema,/creator_uploads_category_allowed/);
assert.match(channelsSchema,/for update to authenticated/);
assert.match(channelsSchema,/create policy "Approved video thumbnails are discoverable"/);
assert.match(channelsSchema,/bucket_id='creator-thumbnails'/);
assert.match(channelsSchema,/p\.status='approved'/);


// Customer appearance settings: accessible, persistent and scoped to their device.
for (const [label, page] of [['Discover',home],['Account',account],['Channel',channel],['Earnings',earnings],['Review',review]]) {
  assert.ok(page.includes('href="appearance.css"'), label+' loads appearance styles');
  assert.ok(/defer\s+src="appearance\.js(?:\?[^"]*)?"/.test(page), label+' loads shared appearance settings');
}
new Function(appearanceScript); // Parse theme JS without executing browser UI.
assert.match(appearanceScript,/STORAGE_KEY = 'vf-appearance-v1'/);
assert.match(appearanceScript,/localStorage\.setItem\(STORAGE_KEY,/);
assert.match(appearanceScript,/localStorage\.getItem\(STORAGE_KEY\)/);
assert.ok(appearanceScript.includes("image/jpeg")&&appearanceScript.includes("image/webp"),'Photos are restricted to standard raster formats');
assert.ok(appearanceScript.includes("canvas.toDataURL('image/webp'"),'Customer photos are resized and compressed locally');
assert.ok(appearanceScript.includes('colorsFromImage(image)'),'Skin accent colors are derived from the image');
assert.ok(appearanceScript.includes("skin not applied")===false,'Photo failures are not silently ignored');
assert.ok(appearanceScript.includes('image stays on this device.'),'UI explains privacy');
assert.ok(!/\.upload\s*\(|fetch\s*\(/.test(appearanceScript),'Photo skins are not uploaded to any server');
assert.ok(appearanceScript.includes("file.size > 16 * 1024 * 1024"),'Oversized image uploads are refused');
assert.ok(appearanceScript.includes('validImage(value.image)'), 'Restored data URLs are validated');
assert.ok(appearanceScript.includes('fontSelect.onchange'), 'Font choices apply interactively');
assert.ok(appearanceScript.includes('modeSelect.onchange'), 'Photo effects apply interactively');
assert.ok(appearanceScript.includes("panel.setAttribute('role', 'dialog')"),'Settings have an accessible dialog');
assert.ok(appearanceStyles.includes('html.vf-has-skin body'),'Custom artwork covers site background');
assert.ok(appearanceStyles.includes("var(--vf-skin-overlay-strong,.23)"), 'Photo uses adjustable lightweight gradient rather than 88% dark masking');
assert.ok(appearanceStyles.includes("var(--vf-skin-overlay-soft,.15)"), 'Photo visibility controls the second gradient');
assert.ok(appearanceStyles.includes("var(--vf-skin-image)!important"), 'Hero and page background include the actual chosen image');
assert.ok(!appearanceStyles.includes('rgba(7,8,17,.88)'), 'Old over-dark photo overlay is gone');
assert.ok(appearanceScript.includes('id="vf-background-strength"'), 'Image visibility slider is present');
assert.ok(appearanceScript.includes("strengthSlider.oninput"), 'Drag changes background opacity live');
assert.ok(appearanceScript.includes("strengthSlider.onchange"), 'Slider saves settings after release, not every drag event');
assert.ok(appearanceScript.includes('visibility: 85'), 'Photo defaults to a vivid 85% visibility');

// Cross-site color customization: curated palette + custom colors + persistence.
assert.ok(appearanceScript.includes("const PALETTES = Object.freeze"),'Curated color palette registry exists');
assert.ok(appearanceScript.includes("id=\"vf-palette-grid\""),'Color gallery is present in Customize');
assert.ok(appearanceScript.includes("id=\"vf-color-bg\""),'Customers can choose background color');
assert.ok(appearanceScript.includes("id=\"vf-color-accent\""),'Customers can choose primary accent');
assert.ok(appearanceScript.includes("id=\"vf-color-glow\""),'Customers can choose secondary accent');
assert.ok(appearanceScript.includes("change({palette:'custom',themeBg:bgPicker.value"),'Custom color picks persist');
assert.ok(appearanceScript.includes("btn.setAttribute('aria-label','Use '+preset.label+' color theme')"),'Preset buttons have labels');
assert.ok(appearanceScript.includes("btn.setAttribute('aria-pressed'"),'Preset buttons report selection');
assert.ok(appearanceScript.includes("Object.hasOwn(PALETTES,value.palette)"),'Palette keys are validated before use');
assert.ok(appearanceScript.includes("validColor(value.themeAccent)"),'Custom accent hex input is validated');
assert.ok(appearanceScript.includes("root.style.setProperty('--vf-theme-bg', colors.bg)"),'Background color is applied');
assert.ok(appearanceScript.includes("root.style.setProperty('--vf-theme-accent', colors.accent)"),'Accent color is applied');
assert.ok(appearanceStyles.includes("--vf-theme-accent"),'CSS consumes theme accent');
assert.ok(appearanceStyles.includes("--vf-theme-bg"),'CSS consumes theme background');
assert.ok(appearanceStyles.includes(".vf-palette-grid"),'Swatches use mobile-responsive grid');
assert.ok(appearanceStyles.includes("color-mix(in srgb,var(--vf-theme-accent)"),'Theme colors affect interface surfaces');
assert.ok(appearanceStyles.includes("semantic red Reject / green Approve"),'Moderation states remain semantically colored');
// Independently themeable interiors below thumbnails and video previews.
assert.ok(home.includes("info.className='vf-card-info'"),'Home public and local video cards contain information panels');
assert.equal((home.match(/className='vf-card-info'/g)||[]).length,2,'Both local and public feeds expose information panels');
assert.ok(channel.includes("info.className='vf-card-info'"),'Creator channels expose an independent info panel');
assert.ok(appearanceScript.includes('id="vf-card-bg"'), 'Information background has a color picker');
assert.ok(appearanceScript.includes('id="vf-card-title"'), 'Video titles have an independent color picker');
assert.ok(appearanceScript.includes('id="vf-card-meta"'), 'Creator and video details have an independent color picker');
assert.ok(appearanceScript.includes("cardBgPicker.oninput"), 'Card background changes are previewed live');
assert.ok(appearanceScript.includes("cardTitlePicker.oninput"), 'Title color changes are previewed live');
assert.ok(appearanceScript.includes("cardMetaPicker.oninput"), 'Detail color changes are previewed live');
assert.ok(appearanceScript.includes("cardBgPicker.onchange=saveCardColors"), 'Card colors persist after final selection');
assert.ok(appearanceScript.includes("cardBg:null,cardTitle:null,cardMeta:null"),'Customers can reset interior to palette defaults');
assert.ok(appearanceScript.includes("validColor(value.cardBg)"), 'Information colors are validated');
assert.ok(appearanceScript.includes("prefersDarkLetters(panelBg)"),'Title and details contrast with the background automatically');
assert.ok(appearanceStyles.includes(".vf-card-info"),'Theme colors extend inside video cards');
assert.ok(appearanceStyles.includes("background:var(--vf-card-info-bg)!important"),'Information panel has its own fill');
assert.ok(appearanceStyles.includes("color:var(--vf-card-title-color)!important"),'Video title text uses its own color');
assert.ok(appearanceStyles.includes("color:var(--vf-card-detail-color)!important"),'Creator metadata uses its own color');
assert.ok(appearanceStyles.includes(".vf-card-color-sample"),'Customers can preview title and metadata colors in Customize');

const paletteKeys=['photo','violet','ocean','sapphire','emerald','ruby','sunset','gold','rose',
  'teal','crimson','copper','lavender','mint','amber','ice','cyber','monochrome','custom'];
for(const name of paletteKeys) assert.ok(appearanceScript.includes(name+": {label:"),
  name+' color preset exists');

assert.ok(appearanceScript.includes("visibility: Number.isFinite(value.visibility)"), 'Saved strength is validated');
assert.ok(appearanceStyles.includes('html.vf-skin-neon'),'Neon skin exists');
assert.ok(appearanceStyles.includes('html.vf-skin-comic'),'Comic Pop skin exists');
assert.ok(appearanceStyles.includes('html.vf-skin-dreamy'),'Dreamy skin exists');
assert.ok(appearanceStyles.includes('font-family:var(--vf-user-font)!important'),'Chosen font applies to app UI');
assert.ok(appearanceStyles.includes('html body .brand-mark'),'Brand identity remains distinct from user typography');

// Verify a saved preference applies to the document even before the panel mounts.
const themeClasses=new Set(),themeProperties=new Map(),themeEvents=new Map();
const themeDocument={
  readyState:'loading',
  documentElement:{
    dataset:{},
    style:{setProperty:(name,value)=>themeProperties.set(name,value),
      removeProperty:name=>themeProperties.delete(name)},
    classList:{toggle:(name,flag)=>flag?themeClasses.add(name):themeClasses.delete(name),
      add:name=>themeClasses.add(name),remove:name=>themeClasses.delete(name)}
  },
  head:{append:()=>{}},
  createElement:tag=>({tagName:tag,dataset:{}}),
  addEventListener:(name,cb)=>themeEvents.set(name,cb)
};
const themeSaved={
  font:'elegant',mode:'neon',image:'data:image/png;base64,YWJjZA==',
  accent:'#ab55cc',glow:'#66bbaa',visibility:90
};
const themeStorage={getItem:()=>JSON.stringify(themeSaved),setItem:()=>{}};
runInNewContext(appearanceScript,{
  document:themeDocument,window:{addEventListener:()=>{}},localStorage:themeStorage
});
assert.ok(themeClasses.has('vf-has-skin'),'Saved photo skin is restored');
assert.ok(themeClasses.has('vf-skin-neon'),'Saved skin effect is restored');
assert.ok(themeProperties.get('--vf-user-font').includes('Playfair Display'),'Saved font is restored');
assert.ok(themeProperties.get('--vf-skin-image').startsWith('url("data:image/png;base64,'),'Saved photo renders as CSS background');
assert.equal(themeProperties.get('--vf-skin-accent'),'#ab55cc','Saved accent color is restored');
assert.equal(themeProperties.get('--vf-skin-overlay-strong'),'0.190','90% visibility uses a light backdrop overlay');
assert.equal(themeProperties.get('--vf-skin-overlay-soft'),'0.120','90% visibility keeps the image visible');
const customThemeValues=new Map();
const customStyle={setProperty:(name,value)=>customThemeValues.set(name,value),
  removeProperty:name=>customThemeValues.delete(name)};
const customDoc={
  readyState:'loading',documentElement:{dataset:{},style:customStyle,
    classList:{toggle:()=>{},add:()=>{},remove:()=>{}}},
  head:{append:()=>{}},
  createElement:tag=>({tagName:tag,dataset:{}}),
  addEventListener:()=>{}
};
runInNewContext(appearanceScript,{
  document:customDoc,window:{addEventListener:()=>{}},
  localStorage:{getItem:()=>JSON.stringify({palette:'custom',font:'original',
    themeBg:'#112233',themeAccent:'#f0c040',themeGlow:'#20f0f0',
    cardBg:'#fef2d5',cardTitle:'#1d2330',cardMeta:'#465266'}),setItem:()=>{}}
});
assert.equal(customThemeValues.get('--vf-theme-bg'),'#112233','Custom background restores across pages');
assert.equal(customThemeValues.get('--vf-theme-accent'),'#f0c040','Custom primary restores across pages');
assert.equal(customThemeValues.get('--vf-theme-glow'),'#20f0f0','Custom secondary restores across pages');
assert.equal(customThemeValues.get('--vf-skin-accent'),'#f0c040','Photo skins honor a custom accent');
assert.equal(customThemeValues.get('--vf-card-info-bg'),'#fef2d5','Saved video information background restores');
assert.equal(customThemeValues.get('--vf-card-title-color'),'#1d2330','Saved video title color restores');
assert.equal(customThemeValues.get('--vf-card-detail-color'),'#465266','Saved creator and detail text color restores');



// Creator-owned skin & banner marketplace pilot; paid checkout is intentionally disabled.
assert.ok(home.includes('href="marketplace.html"'), 'Marketplace accessible from the homepage header');
assert.ok(!home.includes('id="vf-market-promo"'), 'Discover feed stays free of marketplace promotional interruptions');
assert.ok(account.includes('href="marketplace.html#sell"'), 'Creator Studio links to market design uploads');
assert.ok(account.includes('href="marketplace-review.html"'), 'Authorized reviewers can navigate to design moderation');
assert.ok(marketplace.includes('Original creators retain copyright'), 'Creator retains copyright visibly');
assert.ok(marketplace.includes('Sales launch coming later'), 'Payment launch is not falsely claimed');
assert.ok(marketplace.includes('id="sell-form" hidden'), 'Submission form starts hidden until auth check');
assert.ok(marketplace.includes("from('marketplace_artworks')"), 'Marketplace accesses the approved-only database');
assert.ok(marketplace.includes(".eq('status','approved')"), 'Marketplace displays approved submissions only');
assert.ok(marketplace.includes("createSignedUrl(item.preview_path,120)"), 'Public marketplace uses short-lived watermarked preview links');
assert.ok(marketplace.includes("Purchase required · Checkout coming soon"), 'All marketplace originals require purchase');
assert.ok(marketplace.includes("button.type='button';button.disabled=true"), 'Paid checkout action is disabled until verification exists');
assert.doesNotMatch(marketplace,/createSignedUrl\(item\.asset_path/,'Public catalog cannot sign original artwork links');
assert.ok(marketplace.includes("from('marketplace_catalog')"), 'Public catalog omits original source paths');
assert.ok(marketplace.includes('id="ownership" required'), 'Creators must assert upload rights before listing');
assert.ok(marketplace.includes('id="make-banner"'), 'In-app banner maker action is available');
assert.ok(marketplace.includes('id="banner-maker-text"'), 'Creators can enter unique banner text');
assert.ok(marketplace.includes("ctx.createLinearGradient(0,0,w,h)"), 'Banner maker uses user-selected gradient');
assert.ok(marketplace.includes("ctx.fillText(headline,w/2,h/2"), 'Banner maker renders the creator headline');
assert.ok(marketplace.includes("generatedBannerFile=new File([blob]"), 'Generated banner is submit-ready without other graphics apps');
assert.ok(marketplace.includes("generatedBannerFile||$('design-image').files[0]"), 'Creator can select a generated or uploaded image');

assert.ok(marketplace.includes('p.fillText(\'V.F PREVIEW\''), 'Marketplace previews include a visible watermark');
assert.ok(marketplace.includes(".upload(originalPath,original"), 'Original assets uploaded to private source bucket');
assert.ok(marketplace.includes(".upload(previewPath,thumb"), 'Separate watermarked preview uploaded');
assert.ok(marketplace.includes("license_kind:'personal_vf_display'"), 'New listing specifies personal-use licensing');
assert.ok(marketplace.includes("retire_my_marketplace_artwork"), 'Creator can retire listing');
assert.ok(marketReview.includes("from('platform_reviewers')"), 'Only authorized reviewers see review tools');
assert.ok(marketReview.includes(".eq('status','pending')"), 'Review queue filters pending designs');
assert.ok(marketReview.includes("decide('approved')") && marketReview.includes("decide('rejected')"),
  'Reviewers can approve or reject original designs');
assert.ok(appearanceScript.includes("window.VFApplyMarketplaceAsset=async"), 'Appearance controller can apply catalog designs');
assert.ok(appearanceScript.includes("kind==='skin'"), 'Free skins affect site-wide photo skin');
assert.ok(appearanceScript.includes("bannerImage:image.image"), 'Free banners affect top artwork independently');
assert.ok(appearanceScript.includes("root.classList.toggle('vf-has-banner'"), 'Banner background is applied across pages');
assert.ok(appearanceScript.includes('id="vf-banner-upload"'), 'Creators can personalize banner artwork');
assert.ok(appearanceStyles.includes("html.vf-has-banner body"), 'Independent banner has CSS');
assert.ok(premiumStyles.includes("#vf-market-promo"), 'Marketplace campaign is styled');
assert.match(marketplaceSchema,/create table public\.marketplace_artworks/);
assert.match(marketplaceSchema,/alter table public\.marketplace_artworks enable row level security/);
assert.match(marketplaceSchema,/status='approved'/);
assert.match(marketplaceSchema,/drop policy if exists "Free approved originals may be applied by visitors"/);
assert.match(marketplaceSchema,/check\(price_cents between 1 and 1000000\)/);
assert.match(marketplaceSchema,/create policy "Creator submits only their own original designs for review"/);
assert.match(marketplaceSchema,/create policy "Reviewer exclusively decides marketplace publication"/);
assert.match(marketplaceSchema,/original_rights_confirmed boolean not null/);
assert.match(marketplaceSchema,/revoke all on public\.marketplace_artworks from anon,authenticated/);
assert.match(marketplaceSchema,/revoke all on function public\.retire_my_marketplace_artwork\(uuid\) from public,anon/);
assert.match(marketplaceSchema,/grant update\(status\) on public\.marketplace_artworks to authenticated/);
assert.match(marketplaceSchema,/create policy "Design previews are public only after review"/);
assert.match(marketplaceSchema,/create policy "Approved marketplace designs are publicly discoverable"/);

assert.match(marketplaceSchema,/create table public\.marketplace_purchase_entitlements/);
assert.match(marketplaceSchema,/buyer_id uuid not null references auth\.users/);
assert.match(marketplaceSchema,/verified_payment_id text not null unique/);
assert.match(marketplaceSchema,/verified_at timestamptz not null/);
assert.match(marketplaceSchema,/alter table public\.marketplace_purchase_entitlements enable row level security/);
assert.match(marketplaceSchema,/revoke all on public\.marketplace_purchase_entitlements from public,anon,authenticated/);
assert.match(marketplaceSchema,/grant select on public\.marketplace_purchase_entitlements to authenticated/);
assert.doesNotMatch(marketplaceSchema,/grant (?:insert|update|delete) on public\.marketplace_purchase_entitlements to authenticated/);
assert.match(marketplaceSchema,/create policy "Verified paying buyer may access their licensed artwork"/);
assert.match(marketplaceSchema,/e\.buyer_id=\(select auth\.uid\(\)\)/);
assert.match(marketplaceSchema,/e\.verified_at is not null and e\.revoked_at is null/);
assert.match(marketplaceSchema,/null::text as free_asset_path/);
assert.match(marketplaceSchema,/create policy "Creator may retire their own artwork"/);
assert.match(marketplaceSchema,/alter function public\.retire_my_marketplace_artwork\(uuid\) security invoker/);

assert.ok(marketplace.includes("p.fillText('PREVIEW ONLY · ORIGINAL LOCKED'"),'Previews are visibly marked as not licensed');
assert.ok(marketplace.includes("p.fillText('V.F PREVIEW'"),'Previews contain repeated watermarks');
assert.ok(marketplace.includes("const maxW=kind==='banner'?640:520"),'Preview is reduced resolution');
assert.ok(marketplace.includes("min=\"0.01\""), 'Marketplace requires a positive price');
assert.ok(marketReview.includes("safetyCheck.onchange"),'Reviewers must check the watermark before approval');
assert.ok(marketReview.includes("if(next==='approved'&&!safetyCheck.checked)"),'Review will not approve unchecked previews');
assert.ok(account.includes('Approved video thumbnails and anything displayed publicly can be saved or screenshotted.'),
  'Creator Studio warns against exposing premium source art in public thumbnails');

const marketModule=marketplace.match(/<script type="module">([\s\S]*?)<\/script>/);
const marketReviewModule=marketReview.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(marketModule,'Marketplace module exists');
assert.ok(marketReviewModule,'Reviewer module exists');
new AsyncFunction(marketModule[1].replace(/^import .*$/gm,''));
new AsyncFunction(marketReviewModule[1].replace(/^import .*$/gm,''));

console.log('Static smoke checks passed. Live auth, email and isolation still require a staging test.');


// Android picker and actual private-upload entry point regression checks.
const nativeActivity=file('android/app/src/main/java/com/visionaryforge/app/MainActivity.java');
assert.match(home,/href="account\.html#video-uploads">Upload video/);
assert.match(home,/Save video on this device only/);
assert.match(account,/id="video-uploads"/);
assert.match(nativeActivity,/ACTION_OPEN_DOCUMENT/);
assert.match(nativeActivity,/ACTION_GET_CONTENT/);
assert.doesNotMatch(nativeActivity,/DocumentsContract\.isDocumentUri/);
assert.match(nativeActivity,/checkUriPermission/);
assert.match(nativeActivity,/trustedPage\(web\)/);
assert.match(nativeActivity,/playing&&pendingMedia==null/);
assert.match(nativeActivity,/setAllowFileAccess\(false\)/);
assert.doesNotMatch(file('android/app/src/main/AndroidManifest.xml'),/READ_MEDIA|READ_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE/);

// Exercise the real validation and submit functions with mock storage and a
// standard File/Blob. No live upload, user token or cloud write is performed.
const validationSource=account.slice(account.indexOf('const MAX_VIDEO_SIZE='),account.indexOf('let currentPrivateUrl='));
const submitSource=account.slice(account.indexOf('let activeTusUpload=null;'),account.indexOf('async function refresh()'));
const fields=new Map();
const field=id=>{
  if(!fields.has(id))fields.set(id,{files:[],dataset:{},disabled:false,addEventListener(){},reset(){}});
  return fields.get(id);
};
field('upload-title').value='Test';
field('upload-category').value='Other';
const calls=[];
let failStorage=false, failMetadata=false, sessionOwner='test-owner';
const mockStorage={
  upload:async(path,body,options)=>{calls.push(['upload',path,body.type,options]);return {error:failStorage?new Error('network failure'):null}},
  remove:async paths=>{calls.push(['remove',paths]);return {error:null}}
};
const mockDb={
  auth:{getSession:async()=>({data:{session:{access_token:'mock',user:{id:sessionOwner}}},error:null})},
  storage:{from:bucket=>{assert.equal(bucket,'creator-private-videos');return mockStorage}},
  from:table=>({insert:async row=>{assert.equal(table,'creator_uploads');calls.push(['insert',row]);return {error:failMetadata?new Error('metadata failure'):null}}})
};
const uploadContext={
  $:field,s:mockDb,user:{id:'test-owner'},VIDEO_BUCKET:'creator-private-videos',
  Uint8Array,crypto:{randomUUID:()=> 'generated-id'},localStorage:{removeItem(){},getItem(){return null},setItem(){}},
  loadUploads:async()=>{}
};
runInNewContext(validationSource+'\n'+submitSource,uploadContext);
const mp4=new File([new Uint8Array([0,0,0,16,102,116,121,112,105,115,111,109,0,0,0,0])],'phone.MP4',{type:''});
field('upload-file').files=[mp4];
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls[0][0],'upload');
assert.equal(calls[0][1],'test-owner/generated-id.mp4');
assert.equal(calls[0][2],'video/mp4');
assert.equal(calls[0][3].upsert,false);
assert.equal(calls[1][1].mime_type,'video/mp4');
assert.equal(calls[1][1].owner_id,'test-owner');
assert.equal(field('upload-status').dataset.kind,'ok');
assert.equal(field('logout').disabled,false);
calls.length=0;
failStorage=true;
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls.length,1,'Storage failure cannot create a database row');
assert.match(field('upload-status').textContent,/network failure/);
assert.equal(field('upload-submit').disabled,false);
failStorage=false;failMetadata=true;calls.length=0;
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls[2][0],'remove','Definite metadata failure cleans up the private file');
failMetadata=false;calls.length=0;sessionOwner='another-owner';
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls.length,0,'Session mismatch cannot upload');
sessionOwner='test-owner';
field('upload-file').files=[new File(['not a video'],'fake.mp4')];
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls.length,0,'Unknown MIME with invalid signature is rejected');
field('upload-file').files=[{name:'huge.mp4',type:'video/mp4',size:52428801}];
await field('upload-form').onsubmit({preventDefault(){}});
assert.equal(calls.length,0,'Oversized files are rejected before network access');
console.log('Android upload entry point, validation and mocked private upload checks passed.');
