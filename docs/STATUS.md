# Status: Lemuria Worlds — W-01 transfer in progress (3 December 2026 PST)

**Active draft:** PR #3, `worlds/W-01-transfer`. Playground PR #67 merged; original archive remains intact. No release, hosting, database change or ownership handoff.

## Verified / open
- At inspected head `be3619a691dde86063f4580fbb08ef9b72dbc14b`, the independent application and source-generation pipeline exist. MOVE-LOG accounts for all 245 original paths: 112 moved, 35 generated incl. textures, 43 pending public design-document review, 55 other dispositions. Ledger claims reproduction of assets, not a completed public-rights audit.
- CI run [47234262941](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47234262941) passed npm ci, source generation, typecheck, npm test, build, Chromium installation; browser step was still running at inspection. Test tools are temporarily installed after npm ci, not lockfile dependencies.
- W-01 acceptance changes on `a132642266c513ceafbc358ea2f1dcbd1e3cdcd5`: read-only CI token, no automatic public evidence branch or dist export; screenshot-only upload requires explicit owner approval via repo variable `LEMURIA_PUBLIC_EVIDENCE_APPROVED=true`. Enhanced browser script requires all seven gallery worlds at both desktop and 390px, actual position changes and destination interaction, strict asset/renderer errors, both avatar files/13 clip names, selection and reload. New run [47234711057](https://github.com/SacredRebel/lemuria-worlds/actions/runs/47234711057) was in progress; no new passing browser evidence claimed.
- Current checkout environment still cannot resolve github.com and has no git-lfs executable; CI is the available execution path. No LFS fsck performed. Generated-asset approach is an exception to ECOSYSTEM.md / AGENTS.md until Paul explicitly approves or materialized LFS is restored; retained LFS attributes are not proof of compliance.
- 43 pending design documents must be reviewed for public disclosure, resolved per path and preserved in source archive where excluded. Jewellery/dressed V5 assets withheld; only linen-only variants built. Actual Blender originals and public redistribution approval remain open. Do not mark move complete, merge, delete archive or write the completion marker before gates resolve.
- Old CI runs still use previous workflow (automatic public evidence branch); owner should cancel those running attempts and inspect any existing evidence branch before authorizing screenshots.

## Next
1. Verify exact head with complete CI and review actual screenshots after P6 approval; fix failures, verify genuine avatar animations and Sanctuary/other world navigation.
2. Resolve P2/P6 and the LFS architecture decision; review remaining inventory and document legitimate exclusions. Preserve archive until approved, verified transfer is merged.
3. Record successful transfer SHA in HANDOFF.md under the agreed convention; only then Mark Claude owns the application.
4. W-02/W-03 and later tasks follow docs/ROADMAP.md; shared identity/mission plugs and online multiplayer remain gated. No site merge before 12 December. Financial activation remains off.
