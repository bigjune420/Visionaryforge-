# Visionaryforge v0.2
Includes v0.1 local video library plus a Supabase-backed account and private creator draft implementation. Not deployed or integration-tested.
1. Create a GitHub account and repository; upload these files at repository root.
2. Create a Supabase project. In SQL Editor run schema.sql once in a fresh project.
3. Edit config.js with the project URL and public publishable (or anon) key. Never use a secret/service-role key.
4. Deploy the repository as a static site (Cloudflare Pages, no build command, output directory root). Configure Supabase Auth Site URL and allowed redirect URLs to the deployed site. Keep email confirmation enabled.
5. Open account.html, register, confirm email, sign in, save a channel, create and delete a draft. Test with two accounts to verify drafts are isolated. Test sign-out and invalid login. Public video playback and uploads remain local-only; no public publishing yet.
Before public launch: abuse controls, moderation, privacy policy, copyright workflow, production email, security review, and managed video ingestion.
