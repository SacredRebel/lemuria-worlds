# duet-release-3: animals, powers, then the monastery

Branch `duet/S-release-3`, from release 2 (`duet/S-release-2` a0fecf46, map aa7f91b). Nothing here is published, and release 2 stays as it is.
It holds both sets of moves, so only a free copy of it may ever reach main (as release 2).

| Part | From | State |
|---|---|---|
| Powers, first half | `arch/powers` 7fbdef9 | Joined. `/sanctuary?place=soil`: dig, heap, plant, water, lift and set down a stone, undo, give back. Tried on PC and at phone size |
| Animals, first half | `arch/animals` 518c6bc | Joined, but **no animal can be seen**: it is the kit alone (kinds, day, herd, trust, bodies), and neither game loads it |
| The mountain monastery | `arch/monastery` 0a8bacd | Later. Not in the menu before Paul has seen it |

## Still to build before one sees an animal

Built on `arch/animals-2` in both repos, not joined yet: see `docs/tasks/done/animals.md`.
1. The kit's files copied to the map, with a fingerprint and the test that compares the copies.
2. `twin/world/creatures.mjs` in the map, the list `twin/data/animals.json`, and the 17 bodies, which lie on `duet/M4-animals` (`twin/assets/animals/`).
3. A look at their feet, paces and frame time: nobody has seen one of them move in the game. `docs/tasks/done/animals.md` has the details.

## Small things seen
- "Set down" is a little wide for its button in the garden's bar.
- The carried stone is hidden by the body when seen from straight behind.
