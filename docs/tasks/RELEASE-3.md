# duet-release-3: animals, powers, then the monastery

Branch `duet/S-release-3` in both repositories, from release 2 (`duet/S-release-2` a0fecf46, map aa7f91b). Nothing here is published, and release 2 stays as it is.
It holds both sets of moves, so only a free copy of it may ever reach main (as release 2).

| Part | From | State |
|---|---|---|
| Powers, first half | `arch/powers` e29f84f | Joined. `/sanctuary?place=soil`: dig, heap, plant, water, lift and set down a stone, undo, give back. Tried on PC and at phone size |
| Animals | `arch/animals-2` 00dc691 (Worlds), 579f707 (map) | Joined in both. 69 on a computer, 44 on a phone, on the Black Mountain map only. Switch: `on` in `twin/data/animals.json` of the map, now on; `?animals=off` for one look. Not live before the architect has mended the colours of fox and deer |
| The mountain monastery | `arch/monastery` 0a8bacd | Later. Not in the menu before Paul has seen it |

## Animals, looked at on 1 January
In the browser, computer and phone size: hens with their house, cows, sheep, pigs, horses, donkeys, ducks, deer. Feet measured against the ground: at most 2 cm off, ducks on the water. None stood in a wall. The fingerprint tests that were red on Windows are green here (map: 304 pass).
Not checked: a real phone, two players together, a run beside a fleeing deer, fox and bear from near by.
Colours: donkeys look mauve and the horses very orange, besides the pink deer.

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

With a menu that keeps a spot free (`--actions-d`, `--actions-gap`, `--actions-right`, `--actions-bottom` in `menu.css`, as `arch/phone-menu` does) the bar goes there by itself on a phone: one row of circles, what fits best next to the thumb, "More" at the left end, its rest in a second row above. That makes four circles, three actions and "More", where the spot names three. Tried with these four values, upright and sideways.

A player who has moved the thumb buttons into these places covers them: the bar does not look where those stand.
