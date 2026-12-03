# Status: Lemuria worlds lane

**Updated:** 3 December 2026 (PST).

**Where it stands:**
- The repository is set up: rules, the LFS config in the organize-prompt layout, an asset register and a move inventory.
- There is no app code yet. Nothing is deployed.
- The Lemuria code still lives in `playground-app`, spread over stacked draft PRs.

## W2 plugs prepared ahead of the move (3 December 2026, Mark's Claude)
- Built and tested outside this repo, on Mark's Claude's local branch `worlds/playground-plugs`, because this repo takes no app code before "Move done". It lands as one PR after W1.
- **Sign in with Playground:**
  - invite-only email code or password against Playground's Supabase Auth, using the public key;
  - no tokens in URLs and no redirect needed;
  - the session lasts for the tab and restores on reload.
- **Missions:** each world's field station lists the missions Playground links to Lemuria's node for that world's category, using Playground's existing RPCs (`community_missions`, `join_community`, `accept_mission`, `my_missions`). Evidence and steward review stay in Playground. Progress is read, never computed here.
- **Community card:** `community/lemuria.card.json`, status `concept`.
- **Tests:**
  - 13 protocol tests, and a browser acceptance run at 390 px and desktop, against a local stand-in that speaks the same protocol: sign-in, join, accept, reload restore, no tokens in URLs.
  - Not tested against the live project: there is no network from the agent environment, and the live data is not ready (BLOCKERS P6).
- To port after the move: the JS plugs become `app/src/plugs/*.ts` in the Vite app.

## Sequence
1. **Mark's GPT, Platform lane:** consolidates `playground-app` and puts Lemuria's part on `archive/lemuria-worlds` with `MOVE-LIST.md` (ORGANIZE-PROMPT Step 1).
2. **Mark's GPT:** does the one-time move into this repo (Step 2) and writes "Move done at <sha>" in `HANDOFF.md`.
3. **Mark's Claude:** owns this repo from then on and works the batch below.

## Next batch (Mark's Claude, starts after "Move done")
- [x] **W0 Set up the repo:**
  - `AGENTS.md`, `.gitattributes`, `.gitignore`;
  - `assets/LICENSES.md`, `docs/design/move-inventory.md`;
  - `docs/STATUS.md`, `docs/BLOCKERS.md`, `HANDOFF.md`.
- [ ] **W1 Verify the move:**
  - On the move commit: `npm ci`, `npx tsc --noEmit`, the tests and `npm run build` pass.
  - The Sanctuary and the seven worlds load, with screenshots at 390 px and desktop.
  - `docs/MOVE-LOG.md` matches `docs/design/move-inventory.md`. List any file left behind or brought by mistake, and fix it in one PR.
- [ ] **W2 Plugs:**
  - **`app/src/plugs/playground-auth.ts`:** Sign in with Playground using Playground's public Supabase URL and anon key only, a return-URL allow-list, and no tokens in URLs.
  - **`missions.ts`:** world stations link to Playground's mission pages for missions linked to Lemuria's node. Verified progress is read, never computed here.
  - **`community-card.ts`:** reads `community/lemuria.card.json`.
  - **Needs** the Platform lane's `docs/design/community-plugs.md`, and BLOCKERS P1 and P4 before a live test.
- [ ] **W3 PR #62's Lemuria half**, from `playground-app` branch `feat/regenerative-bridge` @ `4a25472`:
  - the seven-world learning paths;
  - the restoration, regenerative-building and community-design activities;
  - the Black Mountain conceptual twin panel;
  - the `/regenerate` page, re-pointed at the missions plug.
- [ ] **W4 Asset licences:** write the source and licence of every set in `assets/LICENSES.md`. The `seven-worlds` and `detail` GLBs have none recorded; they stay out of `main` until they do (BLOCKERS M2 and P6).
- [ ] **W5 Blender pipeline, starting with the Sanctuary kit:**
  - `assets/source/sanctuary-kit/*.blend` in LFS;
  - `app/scripts/export-kit` writes GLB plus phone LODs and fails on triangle or texture budget overruns;
  - one asset per branch, with the GLB and screenshots in the PR.
  - **Needs** BLOCKERS M1.
- [ ] **W6 Proposal and respect audit:**
  - every Black Mountain and Future Earth screen says proposal, not surveyed and not acquired;
  - no on-site missions;
  - no depiction of real ceremonies or nations;
  - demo data says Demo.
- [ ] **W7 Deploy:** from `main` only, after Paul's P2 decision and P1. Smoke-test the deployed URL at 390 px and desktop; the exact URL and results go in the PR.

## Not in this lane
- Platform work: the globe, nodes, missions engine, steward review, the World Builder tool and the passport.
- lemuria.life, including the member dashboard that will open this app after 12 December.
