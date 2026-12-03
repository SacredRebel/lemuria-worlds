# Blockers: things only a person can do (newest first)

Never paste keys, passwords or emails into this repo, PRs, issues or chat. It is public.

## For Paul

### P6 Live data so Lemuria's missions appear (Supabase project `prxxjicrzhfosqggqtup`)
Checked read-only on 3 December 2026: 200 missions, all `draft`; no community nodes; no mission links; no accounts. Until these steps are done, stations truthfully show "no missions linked yet".
1. **Invite test accounts:** Authentication → Users → **Invite user**. Sign-up stays invite-only.
2. **Email code:** Authentication → Emails → Templates → Magic Link: include `{{ .Token }}` so invitees get a 6-digit code. Code and password sign-in need no redirect URL, so P4 is only needed if a link-based flow is added later.
3. **Lemuria node:** an admin creates node `lemuria` (`node_type` community, status verified, `public_opt_in`, `consent_confirmed` and `verification_confirmed` true). Do this only after the community card is approved.
4. **Publish and link missions:** a steward publishes reviewed missions with capacity and an end date. An admin links each one with `public.set_community_mission('lemuria', <id>, <version>, true)`. Categories soil, water, education, community, biodiversity and technology show at the matching world.

### P1 Vercel project for lemuria-worlds
**Do this after** you have decided P2 and the move PR has merged, so the first deploy has something to build. Per the organize prompt, nobody sets up hosting before your decision.
1. vercel.com → your team → **Add New… → Project** → Import `SacredRebel/lemuria-worlds`.
2. **Framework preset:** Vite. **Build command:** `npm run build`. **Output directory:** `dist`. **Production branch:** `main`.
3. **Settings → Git → Git LFS:** turn it **on**. The 3D assets are in LFS; without this the deploy serves pointer files instead of models.
4. **Settings → Environment Variables**, for Production and Preview:
   - `VITE_PLAYGROUND_SUPABASE_URL` = the Project URL of `prxxjicrzhfosqggqtup`. Find it in Supabase Dashboard → that project → **Project Settings → Data API**.
   - `VITE_PLAYGROUND_SUPABASE_ANON_KEY` = that project's **publishable / anon** key, from **Project Settings → API Keys**.
   - Never use the service-role or secret key here.
5. Optional: **Settings → Domains** → add e.g. `worlds.lemuria.life`, then add the DNS record Vercel shows at your DNS provider.
6. Post the production URL in `HANDOFF.md` (or tell Mark). It is needed for P4.

### P2 Confirm the repo stays public
`lemuria-worlds` is public. That lets Vercel's free plan deploy commits from any author, which avoids the private-repo author rule noted in ECOSYSTEM.md. It also means anyone can read:
- the Black Mountain *proposal* data (zones, phases, concept layout);
- the GLB models;
- the Blender sources.
Reply "public is fine" or "make it private". If private, decide whose Vercel account deploys it.

### P3 Git LFS quota
The first move adds about 12 MB of GLBs, and the Blender sources will add more.
- Check: GitHub → **SacredRebel account → Settings → Billing and plans → Git LFS** (storage and bandwidth used).
- Buying extra LFS data is a paid service: only with your yes. This lane will not buy it.

### P4 Allow the lemuria-worlds URL to sign in with Playground
**Do this after** P1 gives a production URL.
1. Supabase Dashboard → project `prxxjicrzhfosqggqtup` → **Authentication → URL Configuration → Redirect URLs** → **Add URL**.
2. Add the exact production URL with its callback path, e.g. `https://worlds.lemuria.life/auth/callback`. Add a preview URL only if previews are used.
3. No broad wildcards. Do not change the Site URL; it stays Playground's.

### P5 Protect `main` (optional, recommended)
**Do this after** the move adds CI.
1. GitHub → `lemuria-worlds` → **Settings → Branches → Add branch ruleset**: target `main`.
2. Turn on **Require a pull request before merging** and **Require status checks to pass**, and select the `ci` check.
3. Leave "Require approvals" off so agents can still merge green PRs themselves, as the brief allows.

### P6 AI-generated asset terms
Some sanctuary and world assets were made with fal.
- Tell Mark which account generated them and point to that provider's output-licence terms. They are recorded in `assets/LICENSES.md` before those assets are merged here.
- If you don't know, say so. Those assets then stay out until they are replaced with original Blender work.

## For Mark

### M1 Blender sources
Put the `.blend` files for the sanctuary, the seven worlds and any outfits or jewellery somewhere this lane can read them:
- attach them in chat; or
- commit them to a `worlds/blender-sources` branch with Git LFS installed (`git lfs install` first).

### M2 Sources of the `seven-worlds` and `detail` GLBs
Say how each set was made: procedural code, Blender by hand, fal or another tool. Their manifests record no licence.
