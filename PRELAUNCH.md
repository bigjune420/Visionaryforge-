# VisionaryForge prelaunch requirements

## Release gate
Do not merge into a production deployment, publish store apps, or publicly launch without explicit owner approval. Preserve existing main branch. Owner may prepare merchandise before release.

## Product requirements
- Web, Android and iOS with shared account and backend.
- Fixed bottom toolbar: Home, Explore, Create, Marketplace, Skins, Menu. Hide in fullscreen. Independent image, color, font, icon and opacity settings.
- Independent customization for main background, video borders, information panels, menus, buttons and profile banners. Private personal images by default. Accessible contrast and crop controls.
- Video playback pauses when scrolled out of view and resumes when visible if previously playing; respect manual pause and browser autoplay rules.
- Owner-only official free skin and banner publishing, preview, scheduling and retirement. Enforce authorization server-side.
- Ten free starter designs: Midnight Gold, Electric Blue, Crimson Elite, Cosmic Royalty, Emerald Luxury, Platinum Steel, Copper Royale, Diamond White, Ocean Depth, Volcanic Amber. Use original or appropriately licensed assets. Owner can add more.
- Creator marketplace: creator retains copyright; explicit license terms, ownership confirmation, reporting and takedown process. No unauthorized resale.
- Premium previews only as applied page backgrounds, using separately generated reduced-resolution watermarked composites. Never deliver unpurchased original assets to browser. Verify entitlements server-side; private storage. Screenshots cannot be completely prevented.
- Creator disclaimer: external theft outside platform control, to extent permitted by law; discourage uploading unprotected marketable originals to third-party apps. Legal review before launch.

## Current baseline
Main branch is a local video prototype and account/draft UI with SQL schema. Cloud video hosting, account configuration, marketplace, native apps and security tests remain unverified.

## Release checklist
- [ ] Account and authorization tests
- [ ] Cloud video playback and uploads
- [ ] Independent customization and privacy tests
- [ ] Owner publishing and free collection
- [ ] Marketplace payment, entitlement and preview security tests
- [ ] Legal review and moderation procedures
- [ ] Android and iOS builds and policy review
- [ ] Owner approval before public release
