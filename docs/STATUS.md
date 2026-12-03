# Status: Lemuria worlds lane

**Updated:** 3 December 2026 (PST).

**Where it stands:** the repository is set up, with rules, an LFS config, a move plan and an asset register. There is no app code yet. Nothing is deployed.

The Lemuria code still lives in `playground-app`, spread over stacked draft PRs. The Platform lane is consolidating it (brief Step 1) and will put Lemuria's part on `archive/lemuria-worlds` with a `MOVE-LIST.md`. This lane moves it from there.

## Next batch (in order)
- [x] **W1 Set up the repo:** `AGENTS.md`, `docs/STATUS.md`, `docs/BLOCKERS.md`, `HANDOFF.md`, `.gitattributes` (LFS), `.gitignore`, `docs/MOVE-PLAN.md`, `docs/ASSET-LICENSES.md`.
- [ ] **W2 App scaffold:**
  - Vite, React, TypeScript, Tailwind and three / React Three Fiber, on the same versions as playground-app so the moved code builds unchanged;
  - a CI workflow that runs `npm ci`, `tsc --noEmit`, `vitest run` and `npm run build` on every PR;
  - an empty landing page labelled "Lemuria worlds (preview)".
  - **Needs** a session with npm registry access (not available in the current cloud sandbox) or CI.
- [ ] **W3 Move the worlds** from `archive/lemuria-worlds` in this order, one PR at a time:
  1. Sanctuary;
  2. seven-worlds gallery;
  3. World Portal and Activity Studio;
  4. Future Earth and Build Future Earth;
  5. Black Mountain (proposal).
  - Take the files from `MOVE-LIST.md`, not from the old PRs.
  - Each PR: build, tests and screenshots at 390 px and desktop.
  - **Blocked on** the Platform lane's archive branch.
- [ ] **W4 Sign in with Playground client:** a session from Playground's Supabase Auth through the public URL and anon key only, a return URL allow-list, and no tokens in URLs. **Blocked on** the Platform lane's `docs/design/community-plugs.md` and on BLOCKERS P1 and P4.
- [ ] **W5 Lemuria shell:**
  - Lemuria's own header, look and "Back to Playground" link;
  - the shadcn primitives copied in;
  - no platform navigation.
- [ ] **W6 Missions plug:** world stations link to Playground's mission pages for missions linked to Lemuria's node. Verified progress is read through the plug, never computed here. Bring over PR #62's Lemuria parts:
  - the seven-world learning paths;
  - the restoration, building and community-design activities;
  - the Black Mountain conceptual twin panel.
- [ ] **W7 Asset licences:** record the source and licence of the `seven-worlds` and `detail` GLBs before they are merged here. Until then they stay on the archive branch.
- [ ] **W8 Blender pipeline:**
  - `blender/` source files in LFS;
  - an export script that writes GLB plus phone LODs and checks triangle and texture budgets;
  - one asset per branch, with an exported GLB and screenshots in the PR.
  - **Needs** the `.blend` files (BLOCKERS M1).
- [ ] **W9 Deploy:** a Vercel preview, then production, from `main` only, once P1 is done. Smoke-test the deployed URL at 390 px and desktop.
- [ ] **W10 Proposal audit:** every Black Mountain and Future Earth screen says proposal, not surveyed and not acquired. No on-site missions.

## Not in this lane
- Platform work: the globe, nodes, missions engine, steward review, World Builder tool and passport.
- lemuria.life, including the member dashboard that will open this app after 12 December.
