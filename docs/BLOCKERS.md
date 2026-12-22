# Blockers: things only a person can do (newest first)

Never paste keys, passwords or emails into this repo, PRs, issues or chat. It is public.

## For Paul

### P8 Live data so Lemuria's missions appear (Supabase project `prxxjicrzhfosqggqtup`)
Re-checked read-only on 5 December 2026: 200 missions, all `draft`; `nodes` and `community_mission_links` empty. Since L-04 (PR #15) the World Portal's **Real contribution** board (chapter 7 of the journey) reads `public.community_missions('lemuria')` as anon and lists exactly what it returns: published, unexpired missions linked to a verified, opted-in community node. Today it truthfully says none are published. Nothing in this lane publishes, links or chooses missions.
1. **Invite test accounts:** Authentication → Users → **Invite user**. Sign-up stays invite-only.
2. **Email code:** Authentication → Emails → Templates → Magic Link: include `{{ .Token }}` so invitees get a 6-digit code. Code and password sign-in need no redirect URL, so P4 is only needed if a link-based flow is added later.
3. **Lemuria node:** an admin creates node `lemuria` (`node_type` community, status verified, `public_opt_in`, `consent_confirmed` and `verification_confirmed` true). Do this only after the community card is approved.
4. **Authorize missions one by one:** for each mission you individually approve, a steward reviews it, sets `capacity` and `ends_at`, and publishes it on Playground. Leave every other draft as draft. Suggested first candidates by chapter of the journey (your choice, not this lane's): one soil, one water and one community mission.
5. **Link each published mission:** `select public.set_community_mission('lemuria', '<id>', <version>, true);` as an admin.
6. **Check:** `select public.community_missions('lemuria');` must return only the missions you approved, each with `status` `published` and a future `endsAt`. Then open https://lemuria-worlds.vercel.app/portal → Missions: the board lists them with steps, evidence, permissions and safety, and links to `VITE_PLAYGROUND_ORIGIN/missions/<id>?version=<n>`.
7. **Steward review stays on Playground:** before announcing a mission, confirm at least one independent steward (never the submitter) is available to review its evidence on Playground.

### P10 Published community events for Lemuria (Playground backend, B-12)
Lemuria's community board (chapter 6) already calls `public.community_events(p_node text)` and shows only what it returns. Until the function exists it says "Playground has not enabled community events yet"; it never invents events, attendance or RSVPs. Proposed contract for Playground to implement (Paul decides; reviewed migration in a disposable environment first, never applied directly to the hosted project):
- **Function:** `public.community_events(p_node text) returns jsonb`, `stable`, `security definer`, `set search_path = ''`, `grant execute to anon, authenticated`. Same gate as `community_missions`: node exists, `status = 'verified'`, `node_type = 'community'`, `public_opt_in`, `consent_confirmed`, `verification_confirmed`.
- **Rows:** only `status = 'published'` and `ends_at > now()`, ordered by `starts_at`, `limit 20`.
- **Fields per event (camelCase JSON):** `id` (text/uuid), `title` (≤140), `summary` (≤400), `status` (`published`), `startsAt`, `endsAt` (ISO timestamps), `format` (`online` | `in_world` | `in_person`), `locationLabel` (general area only; never a street address or private parcel), `url` (Playground path `/events/<id>` for details and RSVP).
- **Never returned:** organiser emails or phone numbers, attendee lists or counts, exact addresses, Black Mountain Ranch on-site events (no permission exists).
- **Writes:** creating, publishing and RSVP stay on Playground under steward/admin roles with RLS; Lemuria only reads.
- **Check:** `select public.community_events('lemuria');` returns `[]` or only published, future events; the Lemuria board then lists them with a "Details and RSVP on Playground" link.

### P1 Vercel project for lemuria-worlds: project live; remaining steps 3 to 5
**Done:** the project exists in Paul's Vercel team and serves `main` at https://lemuria-worlds.vercel.app. The install and build commands now come from the repo's `vercel.json`, so steps 1 and 2 below are historical. Its avatar build is verified by the CI `production` job (4 December 2026).
**Still open (owner only):** step 3 (sign-in env values; this lane cannot see whether they are set. Without them the journey's community and contribution boards say "This build is not connected to Playground"), the optional step 4 (custom domain) and step 5 (any custom URL).
1. vercel.com → your team → **Add New… → Project** → Import `SacredRebel/lemuria-worlds`. **Root directory:** `app`.
2. **Framework preset:** Vite. **Install command:** `npm ci && pip3 install numpy pillow`. **Build command:** `npm run assets && npm run build`. **Output directory:** `dist`. **Production branch:** `main`.
   - `npm run assets` builds every 3D model from source in a few seconds and downloads the two pinned Rocketbox bodies from GitHub (hash-checked). Git LFS is **not** needed.
3. **Settings → Environment Variables**, for Production and Preview:
   - `VITE_PLAYGROUND_SUPABASE_URL` = the Project URL of `prxxjicrzhfosqggqtup`, from Supabase Dashboard → **Project Settings → Data API**.
   - `VITE_PLAYGROUND_SUPABASE_ANON_KEY` = that project's **publishable / anon** key, from **Project Settings → API Keys**. Never the service-role or secret key.
   - `VITE_PLAYGROUND_ORIGIN` = Playground's production address (e.g. `https://playground-app.vercel.app`). It powers "Back to Playground" and the mission links.
   - `VITE_SOCIAL_WORLD_BETA` must remain unset/false until P7 and separate security acceptance. Do not enable the retired Realtime flag.
4. Optional: **Settings → Domains** → add e.g. `worlds.lemuria.life`, then add the DNS record Vercel shows.
5. Post the production URL in `HANDOFF.md` (or tell Mark). It is needed for P4.

### P2 — Resolved: public repository
The founder confirmed continued public visibility on 3 December 2026. [Approval record](https://github.com/SacredRebel/lemuria-worlds/pull/3#issuecomment-7397577550). Public visibility does not authorize confidential documents, personal data or uncleared material.

### P3 Git LFS quota (not needed: runtime models are generated at build time; only for future `.blend` sources)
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

### P6 — Resolved for the existing generated runtime asset set
Founder approval recorded 3 December 2026: public redistribution of original generated environments and the licensed jewellery-free linen avatars; build-time source generation instead of LFS for reproducible runtime assets; and synthetic gameplay screenshot publication through the existing PNG-only CI gate. [Approval record](https://github.com/SacredRebel/lemuria-worlds/pull/3#issuecomment-7397577550). Actions repository variable `LEMURIA_PUBLIC_EVIDENCE_APPROVED=true` was created successfully. Preserve the pinned upstream MIT notices, hash verification and generated-asset checks. Other approved non-generated binary authoring sources still use Git LFS. No approval for pendant/cuff jewellery, dressed V5 originals with jewellery, confidential documents, personal data or other unreviewed assets. Do not delete the source archive. Full CI and visual acceptance remain mandatory.

### P7 Online multiplayer — approve, switch on, and play the first session (updated 22 December 2026)
Lemuria Live is built and closed ([docs/design/live.md](design/live.md)). It uses a new Playground function, `lemuria_live_v1`, on `platform/l64-live-rooms`. Only Paul can:
1. Review and merge that migration, then stage it. Nothing has been applied to the hosted project.
2. Decide on a voice relay (TURN). Without one, voice between two homes may not connect. Choices and costs are in the design note.
3. Set `VITE_LIVE_ROOMS=true`, record the approval in `community/live-acceptance.json`, and open the server's own switch. All three are needed.
4. Play the first session with Mark on two devices with real microphones. The steps are in the design note.

Do not apply the retired `docs/design/realtime-rooms-policy.sql` or enable `VITE_SOCIAL_WORLD_BETA`.

### P9 Restricted archive preservation
All 43 design-document source blobs were located and individually dispositioned in MOVE-LOG as archive-only. The source archive remains intact; it is not an approved confidential storage destination. Before any archive deletion, verify a restricted durable copy of the originals accessible only to authorized integration owners and confirm necessary design continuity. No private originals are republished in this repository.

## For Mark

### M1 Blender sources
Put the `.blend` files for the sanctuary, the seven worlds and any outfits or jewellery somewhere this lane can read them:
- attach them in chat; or
- commit them to a `worlds/blender-sources` branch with Git LFS installed (`git lfs install` first).

### M2 (resolved 3 Dec)
The `seven-worlds` and `detail` GLBs are generated by `build-seven-worlds.mjs` and `build-world-detail.mjs`, verified against the archived files.
