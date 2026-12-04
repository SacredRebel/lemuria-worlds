# Status: Lemuria Worlds — W-01 transfer in progress (3 December 2026 PST)

**Active draft:** PR #3, `worlds/W-01-transfer`. Playground PR #67 merged; original archive remains intact. No release, hosting, database change or ownership handoff.

## Latest verified checkpoint — 3 December 2026 PST
- CI [47238033990](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47238033990) at `6502cb60f215e12b2086782ddb83a88dce5944c2`: source generation, TypeScript, 36 test files / 111 passing tests (1 skipped), production build passed; 22 page/viewport smoke checks reported no errors or overflow; both avatar models loaded and restored with all 13 controls selected. Multiplayer People click timed out and navigation destination locator was ambiguous; zero of 14 world-walk checks completed. No screenshot artifact published.
- `5b59e0ff31768aa8915759aab745fa5ce63d58d3`: candidate browser responsiveness and navigation-label repairs, retaining real click and movement assertions.
- `e948ddcac56c59f6e3c432b2393b4ceebc478215`: validated latest-request-wins avatar loading and persistence, with invalid-model and stale-selection browser regressions. Exact-head acceptance not yet observed.
- `1420d28dad9c7b5aaf55853bc6a09c8f5e8ccde7`: all 43 prior pending documents dispositioned individually with verified source blob references, no original contents copied publicly. Restricted durable preservation still required before any source-archive deletion.
- Public asset redistribution, source-generation architecture exception, screenshot publication and full browser acceptance remain outstanding. PR stays draft; no formal ownership handoff or online enablement.

## Earlier verified / open
- At inspected head `be3619a691dde86063f4580fbb08ef9b72dbc14b`, the independent application and source-generation pipeline exist. MOVE-LOG accounts for all 245 original paths: 112 moved, 35 generated incl. textures, 43 then-pending public design-document review, 55 other dispositions. Ledger claims reproduction of assets, not a completed public-rights audit.
- CI run [47234262941](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47234262941) passed npm ci, source generation, typecheck, npm test, build, Chromium installation; browser step was still running at inspection. Test tools are temporarily installed after npm ci, not lockfile dependencies.
- W-01 acceptance changes on `a132642266c513ceafbc358ea2f1dcbd1e3cdcd5`: read-only CI token, no automatic public evidence branch or dist export; screenshot-only upload requires explicit owner approval via repo variable `LEMURIA_PUBLIC_EVIDENCE_APPROVED=true`. Enhanced browser script requires all seven gallery worlds at both desktop and 390px, actual position changes and destination interaction, strict asset/renderer errors, both avatar files/13 clip names, selection and reload. New run [47234711057](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47234711057) was in progress; no new passing browser evidence claimed.
- Current checkout environment still cannot resolve github.com and has no git-lfs executable; CI is the available execution path. No LFS fsck performed. Generated-asset approach is an exception to ECOSYSTEM.md / AGENTS.md until Paul explicitly approves or materialized LFS is restored; retained LFS attributes are not proof of compliance.
- The 43 previously pending design documents now have archive-only dispositions; restricted preservation and authorized review remain necessary before archive deletion. Jewellery/dressed V5 assets withheld; only linen-only variants built. Actual Blender originals and public redistribution approval remain open. Do not mark move complete, merge, delete archive or write the completion marker before gates resolve.
- Old CI runs still use previous workflow (automatic public evidence branch); owner should cancel those running attempts and inspect any existing evidence branch before authorizing screenshots.

## Latest repair
- Browser run 47234711057 passed generation, typecheck, unit tests and build, but timed out waiting for one peer in the local Community Circle. Both avatars loaded and restored; 13 animation controls selected. All 22 route/viewport smoke captures had no page errors or horizontal overflow. The failed multiplayer stage prevented the 14 world-walk checks from executing.
- Commit 900fb5d0036176f1ffc505cb700214c83a2d26ea replaces forced clicks with real scoped interactions, checks joined state and tab selection, verifies both peers and chat delivery, captures room diagnostics and continues the strict world-walk checks even if multiplayer fails. This is a candidate fix, not a passing run or proof of a transport defect.
- Reconciled the three main documentation commits, preserving Claude's prepared W2 plugs and live mission blockers (renumbered P8 to avoid P6 asset approval conflict). No W2 app changes or hosted database writes.

## W2 plugs prepared ahead of the move (3 December 2026, Mark's Claude)
- Built and tested outside this repo, on Mark's Claude's local branch `worlds/playground-plugs`, because this repo takes no app code before "Move done". Port only after the verified W-01 handoff; reconcile with the existing Vite plugs.
- **Sign in with Playground:**
  - invite-only email code or password against Playground's Supabase Auth, using the public key;
  - no tokens in URLs and no redirect needed;
  - the session lasts for the tab and restores on reload.
- **Missions:** each world's field station lists the missions Playground links to Lemuria's node for that world's category, using Playground's existing RPCs (`community_missions`, `join_community`, `accept_mission`, `my_missions`). Evidence and steward review stay in Playground. Progress is read, never computed here.
- **Community card:** `community/lemuria.card.json`, status `concept`.
- **Tests:**
  - 13 protocol tests, and a browser acceptance run at 390 px and desktop, against a local stand-in that speaks the same protocol: sign-in, join, accept, reload restore, no tokens in URLs.
  - Not tested against the live project: there is no network from the agent environment, and the live data is not ready (BLOCKERS P8).
- To port after the move: the JS plugs become `app/src/plugs/*.ts` in the Vite app.

## Next
1. Verify exact head with complete CI and review actual screenshots after P6 approval; fix failures, verify genuine avatar animations and Sanctuary/other world navigation.
2. Resolve P2/P6 and the LFS architecture decision; review remaining inventory and document legitimate exclusions. Preserve archive until approved, verified transfer is merged.
3. Record successful transfer SHA in HANDOFF.md under the agreed convention; only then Mark Claude owns the application.
4. W-02/W-03 and later tasks follow docs/ROADMAP.md; shared identity/mission plugs and online multiplayer remain gated. No site merge before 12 December. Financial activation remains off.
