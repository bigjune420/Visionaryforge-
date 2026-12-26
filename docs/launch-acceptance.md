# V.F limited launch acceptance gates

Target: summer 2027, conditional on evidence. This is a test plan, not a claim of implementation. Issues #8–#11 remain open.

| Gate | Required evidence |
| --- | --- |
| Build | Website CI and Android debug APK from the same staging commit; record SHA, artifact and test date. |
| Accounts | Two distinct test users: registration, confirmation, login, recovery, logout; deny cross-account reads, writes and deletes through direct API requests. |
| Storage | Private uploads, resumable transfer, owner-only drafts, reviewer approval, signed playback; deny anonymous originals and unapproved media. |
| Playback | Physical Android: tap to play, single active player, four-second muted preview, scroll away and return, automatic PiP on Home, return and close; verify full-screen controls and approved layout. |
| Marketplace | Deny original asset access without verified entitlement; preview only as applied background; test screenshots limitation; checkout remains disabled. |
| Safety | Reporting, blocking, moderation, age controls, recovery, privacy, accessibility, reduced motion and backup restoration tested before opening public access. |
| Recruitment | Admin-only authorization, deduplication, provenance, opt-out suppression, approval queue, zero default spending, audit and emergency pause; no live sending. |

Record each test as pending, passed or failed, with commit, environment, device/OS (where applicable), date and evidence. Mock tests are not physical device tests. Never use real customer data for acceptance tests.

## Roadmap additions (queued)
Preserve existing 21 divisions and issue scopes. Social Networking: Forge Pulse short posts, replies, reposts, hashtags, chronological/trending feeds and moderation/accessibility first; later live audio, sponsored/shoppable posts and affiliate tracking. Business Center: Partner Network and Fair Business Promise (transparent fees, fair contracts, creator ownership, sponsor profiles/offers, measurable analytics, no pay-to-restore organic reach). Personal Forge AI consent-based preferences; translation then dubbing; rearrangeable navigation; watch parties; theme marketplace; chronological/new creator/favorites/trending/personalized feeds. Creator economy: wallet, analytics, storefronts, memberships, tipping, collaboration, scheduled publishing, copyright disputes and licensing receipts. Security: 2FA, recovery, audience controls, blocking/muting/reporting, child safety, parental controls, anti-spam/scam, secure payments/refunds, backups. Performance: low-data/battery modes, Lite and Ultimate free settings, accessibility and reduced motion.

Preserve metallic V.F header, categories, composer, stories, full-width feed, engagement and Home/Forge+/Friends/Groups/Notifications/Profile navigation; Studio-only customization bubble. Pulse Lighting: 10–15s border circuit, 5s each straight sweep, soft trails, adjustable color/speed/brightness/intensity/off, no rapid flashing; optional music-reactive, movie ambient, metallic marketplace and AI energy themes.

Assess V.F Media archive integration and merchandise co-branding; EasyPost planning only ($200 testing ceiling, no transaction without explicit approval). Equal treatment of AI and traditional artists. No production deployment, paid activation or outreach without authorization.


## 2026-12-26 — owner-reported functional acceptance

The owner reports passing upload, sign-in, video engagement controls (like/dislike, subscribe, comments, share), fullscreen and automatic PiP. The owner also confirmed the requested reopen/persistence, cross-account visibility/engagement and playback on another phone checks worked. The owner subsequently clarified that these tests were performed on the staging website, not the installed Android APK. This is owner-reported browser/device evidence; exact tested website URL and deployed revision, device/OS, account setup and individual test evidence are not yet recorded. Native Android APK acceptance remains pending. Do not treat this as independent security verification. The README still describes browser-local uploads, so reconcile the actual tested environment and storage behavior before claiming shared publishing.

Known CI evidence at the time of this entry:
- Website static checks #337 succeeded on `3bacc32ed933c6b17eb55fa2a6ae556edb39d841`.
- Android APK build #12 succeeded on `66dab474f00cc52fe838ffdb3668d0afc76da35d`; not the same revision.
- The repository contains `beta/VF-layout-test-9b16900.apk`; this APK was not the target of the reported staging-website test.

## Closed beta preparation — proposed initial cohort: 10–20 invited adult testers

1. Identify the exact owner-tested staging website URL and deployed revision. Confirm access from an independent browser session. Separately generate a matching verified Android build and checksum when necessary; confirm installer access on a phone not signed in to the owner's GitHub account.
2. Run the Accounts and Storage security gates above using synthetic test accounts and non-sensitive, owned test videos. Confirm private drafts cannot be accessed or modified by other accounts; confirm shared publishing works as intended. Do not invite real users before these gates and a private test environment are verified.
3. Invite a small, consent-based cohort using individual messages after gate review; no public release or paid services. Ask testers to report device/Android version, exact build, steps, expected vs actual results, and sanitized screenshots if useful. Never request passwords or personal media.
4. Test installation, sign-in/recovery, video upload and playback, all engagement controls, persistence, two-account visibility, scroll pause/resume, PiP and fullscreen, poor-network recovery, accessibility and account isolation.
5. Track failures in the launch-readiness issue; critical security/data-loss failures stop expansion. Fix and retest on the same identified build before increasing cohort size. No production merge or public launch without acceptance review.

Suggested invitation (draft only): “I'm building V.F and looking for a small group of Android beta testers. Would you be interested in trying the app and giving honest feedback? It's free to test, still in development, and you can stop at any time. I'll share the verified test build and instructions once it's ready.”
