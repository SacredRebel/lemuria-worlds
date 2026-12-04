# AGENTS.md — read this first (every AI agent, every session)

This is **Lemuria Worlds** (`SacredRebel/lemuria-worlds`, **public**). It holds Lemuria's 3D: the Lemurian Sanctuary, the seven Lemuria worlds, the World Portal game screen, the World Regeneration Game, Black Mountain worlds and phases (as a **proposal**), Future Earth and Build Future Earth, Lemuria's avatar outfits and jewellery, and the Blender source and GLB assets (approved source generation for reproducible runtime assets; Git LFS for other approved binaries). It is opened from the Lemuria dashboard.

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
   - Use only original or properly licensed assets. Record each one in `assets/LICENSES.md` with its source and licence.
   - Provide low-poly levels of detail that run on phones.
   - One asset per branch. Each PR includes the exported GLB and screenshots.
   - Founder-approved W-01 exception (3 December 2026): the existing reproducible runtime GLBs and textures are generated at build time from the pinned, licensed sources, not committed as binary duplicates. See [the recorded approval](https://github.com/SacredRebel/lemuria-worlds/pull/3#issuecomment-7397577550). Other approved non-generated binaries (including editable `.blend` sources) retain the Git LFS requirement; do not introduce them while the current binary guard is active without reviewed asset-policy changes. Confidential documents, personal data and uncleared jewellery remain excluded. Synthetic gameplay screenshots may be published through the screenshot-only CI artifact gate. No expansion of publication rights is implied.
7. **No new paid services or accounts** without Paul's yes.
8. **Done means shown.**
   - Every PR lists what changed, the commands run and their results, and what is not done.
   - UI PRs include screenshots at 390 px and at desktop width.
   - Test output goes in the PR, not in `docs/`.

## Ownership
Mark's GPT agent does the **one-time move** from `playground-app` (ORGANIZE-PROMPT Step 2) into the layout below, and writes `HANDOFF.md`: "Move done at <sha>". **From then on Mark's Claude owns this repo.** Until then, Mark's Claude changes nothing here except `docs/STATUS.md`, `docs/BLOCKERS.md` and `docs/design/move-inventory.md`.

## Layout (from playground-app `docs/prompts/ORGANIZE-PROMPT.md`)
- `community/lemuria.card.json`: Lemuria's community card.
- `app/`: Vite, React, TS and three/R3F. Inside `src/`:
  - `worlds/`, `game/`, `builder/`, `avatar-pack/` and `theme/`;
  - `plugs/`: `playground-auth.ts`, `community-card.ts` and `missions.ts`, the only links to Playground;
  - `shared/`: generic code copied from playground-app. Each file is headed "copied from playground-app@<sha>".
- `assets/`:
  - `source/`: `.blend` and raw files (LFS);
  - `export/`: generated runtime GLBs and textures (ignored output; approved reproducible source-generation exception; other approved binaries use LFS);
  - `LICENSES.md`: the source and licence of every asset.
- `docs/`: `STATUS.md`, `BLOCKERS.md`, `MOVE-LOG.md`, and `design/` for game design, world specs, the Sanctuary kit and Black Mountain phases.
- `HANDOFF.md`: notes between lanes, newest first.

Keep no other status reports and no evidence dumps.
