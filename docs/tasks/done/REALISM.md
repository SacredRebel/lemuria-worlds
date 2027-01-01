# A more real picture, one word at a time

After `handoffs/2026-12-28-realism-guide.md` in `SacredRebel/Tools-skills`. Branch `duet/realism-rim-light`, on top of `duet/M2-sanctuary` at `be6f169`. Nothing is merged and nothing is published.

| Word | State |
|---|---|
| 1. Rim light | built, for Paul to judge |
| 2. Leaves that glow with the sun behind them | not begun: Paul sees the first one before |
| 3. Drifting petals and leaves | not begun |
| 4. Banners, mane and tail that lag | not begun |
| 5. Riding feel | not begun |

## 1. Rim light

**What one sees.** People and the horse one rides get a bright edge along hair, shoulders, back and legs, most where the sun stands behind them. Land, houses and trees are as they were.

**How.** `app/src/avatar-pack/rim.ts` adds an edge term to the standard material: the scene's own sun with its shadow, lamps, the light of the sky, and half of the sun coming back from the bright land all round. So it is warm in the evening and gone in the dark, and no world has to set anything. It costs no texture, no light and no extra pass.

**Who has it.** The player, everybody made by `dressPerson` (the city's keepers, villagers, neighbours, other players), the city's robes, the stock bodies with dyed clothes, any other person a player brings, and the ridden horse. Not the eyes, and less on loose cards of hair. Mark's worlds (Lyra, Skysea, The Infinite Dream) do not use these materials; a test keeps it so.

**A new figure** made of standard materials joins with one call: `rimAll(object)`. For a material with a patch of its own: `rim(material)` after that patch.

**Off.** `?rim=off` in the address, to compare. For good: both numbers of `RIM` in `rim.ts` to 0, or revert the one commit. Then nothing is patched at all.

**Frame times.** On a computer without a graphics card, so they are long and only before against after counts. Median of 18 frames in turn; single frames differ by more than the edge costs.

| View | Size | Quality | Before | After | Pair by pair |
|---|---|---|---|---|---|
| Living Earth, evening, beside the horse | PC | Low | 593 ms | 616 ms | +3.1 % |
| Sanctuary, the arrival | PC | Low | 2614 ms | 2594 ms | +0.7 % |
| Sanctuary, against the sun | PC | Low | 1423 ms | 1537 ms | +4.2 % |
| Living Earth, evening, beside the horse | phone | Low | 362 ms | 367 ms | +0.6 % |
| Sanctuary, the arrival | phone | Low | 573 ms | 567 ms | +3.2 % |
| Sanctuary, against the sun | phone | Low | 466 ms | 484 ms | +0.7 % |
| Living Earth, evening, beside the horse | PC | High | 6238 ms | 6376 ms | +2.9 % |
| Sanctuary, the arrival | PC | High | 3186 ms | 3287 ms | +3.6 % |
| Sanctuary, against the sun | PC | High | 1830 ms | 1670 ms | -4.4 % |

High at phone size was not finished.

**Pictures.**

![The horse in the evening](realism/1-horse-evening-PC.webp)

![The Sanctuary against the sun](realism/2-sanctuary-sun-PC.webp)

![The arrival](realism/3-sanctuary-arrival-PC-High.webp)

![Phone size, the horse](realism/4-phone-size-Low-horse.webp)

![Phone size, the Sanctuary](realism/5-phone-size-Low-sanctuary.webp)

**Tests.** Typecheck clean; before the change 1337 tests passed, now 1343 with the six of `tests/rim.test.ts`.

**Again:** `npm run build`, then `node scripts/rim-check.mjs --out <folder>` (`CHROMIUM_PATH` for a browser of your own).

**Not tried:** a real phone, a computer with a graphics card, a headset, two players.
