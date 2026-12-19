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
