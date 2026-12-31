# A more real picture, one word at a time

After `handoffs/2026-12-28-realism-guide.md` in `SacredRebel/Tools-skills`. Branch `duet/realism-rim-light`, on top of `duet/M2-sanctuary` at `be6f169`. Nothing is merged and nothing is published.

| Word | State |
|---|---|
| 1. Rim light | kept, and softened as Paul asked: see "The Sanctuary, first three points" |
| Light, sky and haze; folds in dark clothes | built for the Sanctuary, see below |
| 2. Leaves that glow with the sun behind them | the city's leaves do; the sun now stands behind them |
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

## The Sanctuary, first three points

Branch `duet/realism-sanctuary`: `duet/M2-sanctuary` at `b6d6637` with the rim light and this work. The plan it follows: [REALISM-PLAN.md](../REALISM-PLAN.md). Not merged, not published.

**a. Light, sky and haze** (`app/src/worlds/city/light.ts`, used by `look.ts` and `scene.ts`). The sun stands in front of the first view, to the left behind the old tree, as in Mark's picture. It is warmer, the shade is cooler and a little deeper. Haze is worked out from distance and height: nothing within 24 m, blue first, then pale, thick in the valley, thin at the peaks, warm towards the sun; the sky's edge has the same colour. The haze is worked out at the corners of the shapes, not at every point; at every point it cost up to 10 percent on Low. The shade of leaves had a woven pattern on the path; its edge is now weighed smoothly, with one look into the shadow picture less than before. The evening keeps its own colours. Off: `?air=off`.

**b. Folds in dark clothes** (`city/cloth.ts`). The fibres of dark cloth give back a few hundredths of the sky above and the bright floor below, more where a fold turns up. Pale cloth, glass, hair cards and gold are left alone. Only while the city is on the screen. Off: `?cloth=off`.

**c. Softer rim light** (`avatar-pack/rim.ts`). It comes from the sun and the sky; what is turned to the ground gets a twentieth. The white line under the horse's belly, on the chest and along the sleeve is gone. Off: `?rim=off`.

**What it costs.** Same computer without a graphics card, so only before against after counts; differences under about 2 percent are noise.

| Part | View | Size | Quality | Before | After | Pair by pair |
|---|---|---|---|---|---|---|
| Light and haze | arrival | phone | Low | 264 ms | 273 ms | +0.6 % |
| Light and haze | arrival | PC | Low | 1179 ms | 1188 ms | +0.6 % |
| Light and haze | plaza | PC | Low | 859 ms | 820 ms | -1.5 % |
| Light and haze | start picture | PC | High | 2198 ms | 2162 ms | +1.1 % |
| Light and haze | arrival | PC | High | 2284 ms | 2220 ms | -1.6 % |
| Dark clothes | arrival | phone | Low | 307 ms | 305 ms | +1.6 % |
| Dark clothes | arrival | PC | Low | 1161 ms | 1147 ms | -1.7 % |
| Dark clothes | with a keeper | PC | Low | 745 ms | 745 ms | +1.7 % |
| Dark clothes | arrival | PC | High | 2043 ms | 1987 ms | -1.2 % |
| Rim light, whole | arrival | PC | Low | 1139 ms | 1133 ms | +0.8 % |
| Rim light, whole | Living Earth, horse | PC | Low | 434 ms | 439 ms | +2.5 % |
| Rim light, whole | Living Earth, horse | phone | Low | 226 ms | 225 ms | -1.6 % |
| Light, haze and dark clothes together | arrival | phone | High | 324 ms | 338 ms | +4.4 % |

![The arrival, PC, Low](realism/7-arrival-PC-low.webp)

![Towards the hills, PC, Low](realism/8-hills-PC-low.webp)

![Phone size, Low](realism/9-phone-low.webp)

![Dark clothes, without and with, in shade and in sun](realism/10-dark-clothes.webp)

![The rim light as it was, and softer](realism/11-rim-softer.webp)

![Evening](realism/12-evening-PC-low.webp)

**Tests.** Typecheck clean, 1360 tests pass and 1 is skipped (168 files), five of them new in `tests/city-light.test.ts`; no shader or page errors in the browser runs.

**Again:** `npm run build`, then `node scripts/city-look-check.mjs --part air --out <folder>` (or `cloth`, `rim`).

**Not tried:** a real phone, a computer with a graphics card, a headset. The keepers' tasks were not played again; only light and colour changed.
