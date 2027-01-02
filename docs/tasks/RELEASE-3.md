# duet-release-3: animals, powers, then the monastery

Branch `duet/S-release-3`, from release 2 (`duet/S-release-2` a0fecf46, map aa7f91b). Nothing here is published, and release 2 stays as it is.
It holds both sets of moves, so only a free copy of it may ever reach main (as release 2).

| Part | From | State |
|---|---|---|
| Powers, first half | `arch/powers` e29f84f | Joined. `/sanctuary?place=soil`: dig, heap, plant, water, lift and set down a stone, undo, give back. Tried on PC and at phone size |
| Animals, first half | `arch/animals` 518c6bc | Joined, but **no animal can be seen**: it is the kit alone (kinds, day, herd, trust, bodies), and neither game loads it |
| The mountain monastery | `arch/monastery` 0a8bacd | Later. Not in the menu before Paul has seen it |

## Still to build before one sees an animal

Built on `arch/animals-2` in both repos, not joined yet: see `docs/tasks/done/animals.md`.
1. The kit's files copied to the map, with a fingerprint and the test that compares the copies.
2. `twin/world/creatures.mjs` in the map, the list `twin/data/animals.json`, and the 17 bodies, which lie on `duet/M4-animals` (`twin/assets/animals/`).
3. A look at their feet, paces and frame time: nobody has seen one of them move in the game. `docs/tasks/done/animals.md` has the details.

## Small things seen
- The carried stone is hidden by the body when seen from straight behind.

## The place decides which actions are on the screen (Paul, 1 January)
One sees digging and watering only where one does them, other things somewhere else, and nothing where there is nothing to do.
- **One shared way:** `app/src/place-acts/` (`place-acts.mjs` without a framework, so the map can use the same file; `PlaceActs.tsx` hangs it into `GameShell.tsx` once; `place-acts.css`). It replaces `GardenBar.tsx`.
- **A new spot or world** only names its list: `place: () => ({id, name, line, acts: [{id, icon, word, fits, more, on, sure, run}], glow}) or null` in what it hands to `useWorldSide`. `fits` says how well it suits this very step, 0 means not now. Example: `app/src/worlds/city/places.ts`.
- **Today:** the practice bed in the garden (Dig, Heap, Tree, Water, Stone; Undo and Restore behind More), the roof of the round house (Breathe, Meditate), the Crystal Temple (Meditate). The other worlds name no spot yet, so nothing shows there.
- **Rules:** at most three buttons on a phone and four on a computer, then "More". What fits comes first (a stone in reach, a dry tree, bare earth), and changes places only after 0.45 s. The bar stays 0.9 s after one leaves. Its one line is said the first time only. With a stone in the arms only "Set down" stands there; at the edge of the garden the stone goes back by itself. Number keys follow the buttons from left to right. Nothing shows under the menu, in a talk, or while one dances or breathes.

**Where it stands, for the new sideways layout of `arch/phone-menu`** (only `place-acts.css` decides this; `menu.css` and `thumbs.mjs` are untouched). A button is 54 by 50 px, the gap 6.
| Screen | Place |
|---|---|
| Upright phone, 780 px high or more | One column at the right edge (8 px in), from 288 px down, at most 228 px high: under Map, Bag, View and Rest, over the gold button. "More" opens to its left |
| Upright phone, lower | The same corner, two beside two |
| Sideways phone and computer | One row in the middle of the lower edge (18 px up), between the thumbs; "More" goes on to the right |

A player who has moved the thumb buttons into these places covers them: the bar does not look where those stand.
