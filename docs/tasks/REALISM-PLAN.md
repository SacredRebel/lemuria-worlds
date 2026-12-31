# How the Sanctuary gets a more real picture

Station 3 of the one list ("Make it look real"), worked out from Paul's own library `SacredRebel/Tools-skills` at `604fb1a`. The target stays Mark's starting picture. Only the city changes. Lyra, Skysea, The Infinite Dream and the Masterworks keep their look; nothing here reaches them.

![Mark's picture, the arrival before, the arrival now](done/realism/6-target-before-after.webp)

*Left the target, in the middle the arrival as it was, right the arrival with the first three points. PC size, High.*

## What looked most fake

1. **There was no air.** The mountains stood there as strong and grey as the wall ten steps away. In the target every hill further back is bluer and paler.
2. **The light came from behind the eye.** Everything was lit evenly from the front, so nothing had a dark side. In the target the sun stands behind the tree: the leaves glow, the near path lies in shade, and light and dark take turns.
3. **Black clothes were a hole.** No fold, no form, only an outline.

After these three the next one that one sees is the hills behind the city: one bush, one size, one green, a thousand times.

## The list, by how much one sees for what it costs

Cost is on **Low**, as a share of the time for one picture. "Measured" was measured (numbers in [done/REALISM.md](done/REALISM.md)), the others are expected and get measured when they are built. All of station 3 together may cost 10 percent.

| | What | Where in the city | In the game today | Cost on Low | From |
|---|---|---|---|---|---|
| 1 | **Light from behind, warm sun, cool shade, one sun for everything.** Leaves glow, things have a dark side | the whole city | **built now** (`city/light.ts`) | measured with 2 | `lighting-and-colour-rules`, `lookdev-numbers-for-agents`; Hargreaves, "Yellow light and blue shadows"; scottstts `lighting-and-gi` (sky light is a small part of the sun's, 10 to 20 percent, not a third) |
| 2 | **Air between near and far.** Blue first, then pale, thick in the valley and thin at the peaks, warm towards the sun, and at the horizon the very colour of the sky | everything further than about 25 m | **built now**; before: a little even fog | measured with 1 | `sky-water-and-weather`, `why-it-looks-fake`; scottstts `atmosphere-aerial-perspective` and `terrain-and-landscapes` |
| 3 | **Folds in dark clothes.** The fibres of dark cloth catch sky from above and floor light from below | everybody in the city | **built now** (`city/cloth.ts`) | measured | `realistic-characters-and-motion`; scottstts `subject lighting` (no even glow: the light must come from somewhere) |
| 4 | **A softer edge of light on people**, from the sun and the sky, next to nothing from below | people and the ridden horse | **softened now** (`avatar-pack/rim.ts`) | measured | Paul's note on the first one; handoff `2026-12-28-realism-guide` |
| 5 | **Hills that are a wood and not a pattern.** Three sizes, darker and bluer greens in groups, gaps, single tall trees, and no bush of the same size on every ledge of the cliffs | the hills round the city, the cliffs of the falls | one leaf card repeated | 0 to 1 percent, the same number of cards | `terrain-vegetation-and-scatter` (large colour patches hide a repeat); scottstts `procedural-vegetation` |
| 6 | **Dark where things meet the ground.** A soft darker edge at the foot of walls, columns, pots and trunks, stored in the points | temples, steps, benches, pots, trees | shadows of the sun only | nearly 0, worked out while building | `lighting-shadows-tone-mapping`, `why-it-looks-fake` (things float); scottstts `terrain`, "ground contact" |
| 7 | **Light shafts through the old tree.** Five to eight soft cards that stand in the direction of the sun and breathe slowly | the arrival, the arch | none | 1 percent; Low gets three | `cherry-blossom-valley-ladder` word 8, `sky-water-and-weather` (cheap way) |
| 8 | **Stone that was used.** Paler worn middles on steps and paving, moss in the shade and at the foot, damp and dark round pool, creek and falls | paving, steps, pool wall, creek stones | moss between the paving stones | 1 percent, from the mask the ground already has | `scale-detail-and-wear`, `realism-words-and-device-rules` (wetness, edge wear) |
| 9 | **Petals and leaves in the air**, few and only near the player, on the same wind as the trees | arrival, orchard, gardens | none | under 1 percent, one draw; Low half as many, calm mode nearly none | `samurai-ride-twelve-words` word 6 |
| 10 | **Things that come late.** Hair, scarves, robes' hems, banners, mane and tail follow a little after | everybody near, market cloths, the horse | cloths sway, robes follow the legs | under 1 percent, sums on the processor for the nearest few | andrewtdiz anime pilot `springs.ts` (MIT); `characters-cloth-and-camera-feel`, `game-cloth-without-clipping` |
| 11 | **Ground with small things.** Fallen leaves under the trees, pebbles at the path's edge, grass that leans over the border | paths, creek, under trees | tufts of grass and flowers | 1 to 2 percent; Low a third of them | `terrain-vegetation-and-scatter`, `scale-detail-and-wear` |
| 12 | **Gold and water that show the sky.** One small picture of our own sky, made once, for everything that shines | rings of the crystal, gold trims, eyes | gold shines by itself; water works its sky out | under 1 percent | `free-materials-and-light-sources`; scottstts `lighting-and-gi` (the sun left out of that picture, or there are two) |
| 13 | **Riding feels fast.** The view opens a little with speed, dust at the hooves, wind and hooves louder | the horse in the city and Living Earth | the camera follows, no dust | under 1 percent | `motion-camera-sound-feel`, `game-feel-juice-numbers` |
| 14 | **Weather from one place.** Sun, wind, cloud, rain and wetness as one record that everything reads. Rain wets the stones and they dry again | the city, on Living Earth's `air.ts` | Living Earth has it, the city has its own sun | 0 in fair weather, up to 5 in rain, less on Low | `sky-water-and-weather`; AllWeatherJS (MIT) for the order in which a storm comes |
| 15 | **Better stone, plaster and earth pictures**, made by our own script, checked for seams, with the fine relief made from the same heights | walls, paving, paths | made pictures, one size each | 0, the same number of pictures | cbevss `procedural-texture-generation` (MIT) |
| 16 | **Movement that has weight.** Knees give on landing, leaning into turns, hands that touch what they use | everybody | walking and stopping are done; hands reach for tools | near 0 | `character-movement-fifteen-words`, `realistic-characters-and-motion` |

## Order of building

1 to 4 now, each one alone, with its own switch. Then, once stations 1, 2 and 2b are in `duet/game`: 5, 6, 7, 9, 10, 13, then 8, 11, 12, 14, 15, 16. One at a time: switch, before and after from the same spots, cost on Low and High. What one does not see, or what is too dear, goes out again.

## Switches

`?air=off`, `?cloth=off` and `?rim=off` in the address show the Sanctuary without that part. `node scripts/city-look-check.mjs --part air --out <folder>` takes the pictures and the times.

## Left out, and why

| What | Why |
|---|---|
| Everything that needs WebGPU: the scottstts sky, water, clouds and grass programs, the "AAA lighting pipeline" | many phones and older computers cannot draw it, and Paul ruled it out. Its rules of thumb are used, its code is not |
| Light worked out in the picture while playing (reflections off the screen, bounced light, shading in corners as an extra pass) | extra passes over the whole picture. A phone pays most for exactly that. 6 and 12 store it once instead |
| Clouds one can fly through, calculated oceans | far over 10 percent; the painted clouds are good enough from the ground |
| Glow over the whole picture (bloom), blur by movement, blur of the distance | a second full picture each; blur also makes some people ill. Together with haze it becomes a grey veil |
| Photographs of skies | a photographed sun would not stand where ours stands: two suns |
| Scanned stone and plants from the web | downloads and licences; 15 makes our own |
| Making the shade brighter until everything can be seen | that is what made the picture flat |
| Kits as a whole (AllWeatherJS, anime pilot and the rest) | nothing new is installed. What is used is one idea at a time, written small in our own way, with its name beside it |

## Suggestions for Mark, not done

His worlds stay as he made them. If he likes: haze that takes the colour of his own sky at the horizon (2) and dark clothes with folds (3) are each one function he can call.
