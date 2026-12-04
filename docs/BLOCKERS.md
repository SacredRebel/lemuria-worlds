# Blockers: things only a person can do (newest first)

Never paste keys, passwords or emails into this repo, PRs, issues or chat. It is public.

## For Paul

### P8 Live data so Lemuria's missions appear (Supabase project `prxxjicrzhfosqggqtup`)
Checked read-only on 3 December 2026: 200 missions, all `draft`; no community nodes; no mission links; no accounts. Until these steps are done, stations truthfully show "no missions linked yet".
1. **Invite test accounts:** Authentication → Users → **Invite user**. Sign-up stays invite-only.
2. **Email code:** Authentication → Emails → Templates → Magic Link: include `{{ .Token }}` so invitees get a 6-digit code. Code and password sign-in need no redirect URL, so P4 is only needed if a link-based flow is added later.
3. **Lemuria node:** an admin creates node `lemuria` (`node_type` community, status verified, `public_opt_in`, `consent_confirmed` and `verification_confirmed` true). Do this only after the community card is approved.
4. **Publish and link missions:** a steward publishes reviewed missions with capacity and an end date. An admin links each one with `public.set_community_mission('lemuria', <id>, <version>, true)`. Categories soil, water, education, community, biodiversity and technology show at the matching world.

### P1 Vercel project for lemuria-worlds
**Do this after** you have decided P2 and P6 and the move PR (#3) has merged. Per the organize prompt, nobody sets up hosting before your decision.
1. vercel.com → your team → **Add New… → Project** → Import `SacredRebel/lemuria-worlds`. **Root directory:** `app`.
2. **Framework preset:** Vite. **Install command:** `npm ci && pip3 install numpy pillow`. **Build command:** `npm run assets && npm run build`. **Output directory:** `dist`. **Production branch:** `main`.
   - `npm run assets` builds every 3D model from source in a few seconds and downloads the two pinned Rocketbox bodies from GitHub (hash-checked). Git LFS is **not** needed.
3. **Settings → Environment Variables**, for Production and Preview:
   - `VITE_PLAYGROUND_SUPABASE_URL` = the Project URL of `prxxjicrzhfosqggqtup`, from Supabase Dashboard → **Project Settings → Data API**.
   - `VITE_PLAYGROUND_SUPABASE_ANON_KEY` = that project's **publishable / anon** key, from **Project Settings → API Keys**. Never the service-role or secret key.
   - `VITE_PLAYGROUND_ORIGIN` = Playground's production address (e.g. `https://playground-app.vercel.app`). It powers "Back to Playground" and the mission links.
   - `VITE_LEMURIA_REALTIME` = `true` **only after P7**. Leave it unset until then.
4. Optional: **Settings → Domains** → add e.g. `worlds.lemuria.life`, then add the DNS record Vercel shows.
5. Post the production URL in `HANDOFF.md` (or tell Mark). It is needed for P4.

### P2 Confirm the repo stays public
`lemuria-worlds` is public. That lets Vercel's free plan deploy commits from any author, which avoids the private-repo author rule noted in ECOSYSTEM.md. It also means anyone can read:
- the Black Mountain *proposal* data (zones, phases, concept layout);
- the GLB models;
- the Blender sources.
Reply "public is fine" or "make it private". If private, decide whose Vercel account deploys it.

### P3 Git LFS quota (no longer needed for the move)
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

### P6 Publishing the generated models and avatars
Everything the worlds show is built from code in this public repo:
- the Sanctuary, kit, seven worlds, detail layers, landmarks, temple and garden come from the project's own generators;
- the two Lemurian linen avatars are pinned MIT Rocketbox bodies plus Lemuria's linen and motion code.

**Reply "publish generated assets: yes"**, or say what to hold back.

The pendant and cuff (the jewellery) are **not** included. Their licence note asks for your approval before public redistribution. To approve them, reply "jewellery: yes". They can then be added back to the avatars in one PR.

### P7 Turn on online multiplayer (Realtime private rooms)
Same-browser rooms already work. Online rooms between people need one database change on Playground's project, which only you approve.
1. Read `docs/design/realtime-rooms-policy.sql`. It has two policies on `realtime.messages`:
   - only signed-in accounts;
   - only topics named `lemuria-world:*`;
   - broadcast only;
   - nothing stored.
2. Test it on a disposable Supabase branch first: Dashboard → project → **Branches → Create branch**, then run the SQL in that branch's SQL editor. Rollback lines are in the file.
3. If it passes, apply it to the main project (SQL editor or a reviewed migration).
4. Dashboard → **Realtime → Settings**: check whether anything else uses public channels. If nothing does, turn **Allow public access** off so private channels are enforced.
5. Set `VITE_LEMURIA_REALTIME=true` in Vercel (P1) and redeploy.

## For Mark

### M1 Blender sources
Put the `.blend` files for the sanctuary, the seven worlds and any outfits or jewellery somewhere this lane can read them:
- attach them in chat; or
- commit them to a `worlds/blender-sources` branch with Git LFS installed (`git lfs install` first).

### M2 (resolved 3 Dec)
The `seven-worlds` and `detail` GLBs are generated by `build-seven-worlds.mjs` and `build-world-detail.mjs`, verified against the archived files.
