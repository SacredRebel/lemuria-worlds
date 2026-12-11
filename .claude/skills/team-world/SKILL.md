---
name: team-world
description: "Create a Lemuria world, Black Mountain territory or building family end to end with the world team: world-builder, level-designer, art-director, technical-artist and QA. Use for 'make a new world/area/village/building family'."
argument-hint: "[area or family name]"
---
<!-- Adapted from Claude Code Game Studios `team-level` (MIT, (c) 2026 Donchitos); see .claude/THIRD-PARTY.md -->
# Team World

Build a new world area for Lemuria Worlds in the Game Studios level-team order. Each phase leaves a file in the repository, not only a conversation.

1. **Place (world-builder).** Read `AGENTS.md`, `docs/design/asset-canon.md` and, for Black Mountain, the twin's `program.geojson`, `structures.geojson` and `scenarios.json` (read only). Write the narrative context and place sections of `docs/design/<area>/level-design.md`, with a source for every number.
2. **Layout (level-designer).** Complete the level design document: ASCII plan, critical path, rooms, doors, stairs, points of interest, non-combat encounters, pacing, audio and visual direction, technical notes. Every building fits its twin envelope.
3. **Look (art-director).** Write `docs/design/<area>/art-bible.md` and the asset spec table (id, envelope, storeys, rooms, materials, budget).
4. **Build (technical-artist).** Put the concepts as data in a generator that reuses the residence kit. Add it to `build-all.mjs`. Check that existing outputs stay byte-identical. Run the audit.
5. **Prove (qa-tester).** Unit tests, browser acceptance with a contact sheet, and CI evidence.
6. **Review (art-director + level-designer).** Read the CI contact sheet, fix what does not read, and push again.
7. **Hand off.** Add a `HANDOFF.md` entry (newest first) covering what changed, the runs and their results, and what is not done. List owner-dependent items exactly.

Stay in the lane: one open PR, and a new branch per family when a PR is already open. Black Mountain stays a proposal, territory G stays gated, assets stay original, and no pictures are added outside Quanta. Ask the owner before anything irreversible or anything that changes canon.
