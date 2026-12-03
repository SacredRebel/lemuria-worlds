# AGENTS.md — read this first (every AI agent, every session)

This is **Lemuria Worlds** (`SacredRebel/lemuria-worlds`, **public**). It holds Lemuria's 3D: the Lemurian Sanctuary, the seven Lemuria worlds, the World Portal game screen, the World Regeneration Game, Black Mountain worlds and phases (as a **proposal**), Future Earth and Build Future Earth, Lemuria's avatar outfits and jewellery, and the Blender source and GLB assets (in Git LFS). It is opened from the Lemuria dashboard.

**Architecture:** `SacredRebel/playground-app` → `docs/ECOSYSTEM.md` (decided by Paul, 3 December 2026). It wins over every other doc, this one included.

## Lane
| Lane | Who | Repo | Branch prefix |
|---|---|---|---|
| Lemuria worlds and Blender | Mark's Claude | this repo | `worlds/` |
| Platform | Mark's GPT agent | `playground-app` | `platform/` |
| Lemuria website | Paul's Claude | `lemuria-life` | as that repo says |

- **Stay in this lane.** Never edit another lane's repo. To ask something of another lane, add a note to that repo's `HANDOFF.md` (newest first: what, why, by when).
- **At most one open PR in this lane.** No stacked PRs and no PRs based on other PRs.
- **One worktree and one branch per task.** Merge into `main` when its checks pass, then delete the branch the same day.

## How this repo connects to Playground: three plugs only
1. **Sign in with Playground.** This app trusts the Playground account (Supabase Auth now, NodeID later). Never put tokens in URLs.
2. **Lemuria's community card.** Playground's globe opens Lemuria from the card.
3. **Missions and contribution.** Lemuria's missions run on Playground's engine, linked to Lemuria's node.

This app never copies Playground's mission, steward-review, XP or ledger code. It links to them.

## Hard rules
1. **This repo is public.** Everything committed is world-readable.
   - No secrets: no keys, service-role keys, private keys, seed phrases, emails or member data.
   - Browser code uses only public `VITE_` values.
   - No private documents (deeds, parcel maps, contracts, unpublished decks). Reference them by ID only.
2. **Black Mountain Ranch stays a proposal.**
   - It is labelled as not surveyed, not georeferenced, not acquired and not entitled.
   - There is no on-site mission or access without a written, reviewed permission. Today none exists.
3. **Respect.**
   - Do not depict or claim real Indigenous ceremonies, regalia or nations.
   - Do not use a real person's likeness without consent.
4. **Truth in the UI.**
   - Nothing is shown as live, real or verified unless it comes from Playground's database.
   - Demo data says "Demo".
   - Simulations never award verified XP, tokens, land access or physical impact.
5. **No real money.**
   - No token sale, swap, transfer or reward code here.
   - XP never converts to tokens.
6. **Assets.**
   - Use only original or properly licensed assets. Record each one in `docs/ASSET-LICENSES.md` with its source and licence.
   - Provide low-poly levels of detail that run on phones.
   - One asset per branch. Each PR includes the exported GLB and screenshots.
   - `.blend`, `.glb`, textures, audio and video go in Git LFS (`.gitattributes`).
7. **No new paid services or accounts** without Paul's yes.
8. **Done means shown.**
   - Every PR lists what changed, the commands run and their results, and what is not done.
   - UI PRs include screenshots at 390 px and at desktop width.
   - Test output goes in the PR, not in `docs/`.

## Files this repo keeps
- `AGENTS.md`: these rules
- `docs/STATUS.md`: where things stand and the current task batch
- `docs/BLOCKERS.md`: only things a person must do, with exact click paths
- `HANDOFF.md`: notes from other lanes
- `docs/MOVE-PLAN.md`: what comes over from `playground-app`
- `docs/ASSET-LICENSES.md`: the asset register

Keep no other status reports and no evidence dumps.
