# Visionaryforge v0.2 — rebuild checkpoint

Visionaryforge is an early **static-site prototype**, not a deployed streaming service.

## What currently works in the code

- `index.html`: a video discovery layout, categories, search, and a **browser-local** video library backed by IndexedDB.
- `account.html`: Supabase email/password sign-in, creator display name, and private video **draft metadata**.
- `schema.sql`: the initial database schema and Row Level Security (RLS) policies.
- `config.js`: public Supabase project URL and **publishable** browser key. There is no secret/service-role key in the frontend.

**Important:** The local video uploads on the home page are not published to other users. Draft records do not contain video files.

## Current connection and verification

- The existing Supabase project `rfpuukajkzdoblpmaxnz` is `ACTIVE_HEALTHY`.
- The `profiles` and `video_drafts` tables exist and have RLS enabled.
- The owner's draft policy restricts access using `auth.uid() = owner_id`.
- Supabase reported no current security-advisor lints.
- Browser sign-in, email delivery, two-account isolation, and hosting are **not yet end-to-end tested**.

## Deployment and manual acceptance test

1. Deploy the repository as a static site (e.g. Cloudflare Pages). No build command is required; serve the repository root.
2. Set the deployed site URL in Supabase Authentication URL Configuration, and include the site's callback paths as allowed redirect URLs. Keep email confirmation enabled.
3. Visit `account.html`. Create an account, confirm the registration email, and sign in.
4. Save a creator display name and create/delete a draft.
5. Sign out. Test with a different account. Confirm account B cannot read, update, or delete account A's drafts.
6. Recheck Supabase security advisors and browser errors before opening public registration.

Do **not** paste secret/service-role keys into `config.js`. The publishable key can appear in browser code only because the database is protected separately by RLS.

## Before a public video launch

This project still needs production video storage/transcoding and playback, deployment and domain verification, moderation and copyright processes, abuse prevention, account recovery, privacy/terms policies, accessibility and performance checks, and real-device integration tests.

The existing local prototype and database are intentionally being preserved until the replacement is verified.
