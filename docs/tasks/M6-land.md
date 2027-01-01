# M6: the same hole in both views, and land that changes

Part B: what was checked, and how it will be built. Nothing here is built yet.

**Since 29 December:** the shared kit is connected to the Black Mountain map and the Sanctuary garden first. Living Earth waits, and with it the test in the game that a hole is the same in both. The sums for it are done and stand below, so it can be joined any day.

## 1. How the two sets of coordinates belong together
Living Earth and the Black Mountain map stand on the same frame. Living Earth only counts from another point (the Farm Stand, map building `b029`) and turns the north axis round.

| | Map | Living Earth |
|---|---|---|
| Counts from | south-west corner of the land pack | the Farm Stand, map 5032.5, 3092.5 |
| Axes | x east, y north, z metres above sea | x east, z **south**, y up |
| Height | metres above sea | metres above 388.41 |

```
map x = earth x + 5032.5        earth x = map x − 5032.5
map y = 3092.5 − earth z        earth z = 3092.5 − map y
```

No turn, no scale. `build-living-earth.mjs` makes Living Earth this way from the map's own files, so these numbers are not measured, they are the rule itself. They belong in one small file that both repositories share.

### Ten points
| Place | Living Earth x, z | Map x, y | And back | Height in Living Earth | Height on the map | Difference |
|---|---|---|---|---|---|---|
| Farm Stand | 0, 6 | 5032.5, 3086.5 | same | 388.12 | 388.08 | −0.04 |
| Garden | 26, −46 | 5058.5, 3138.5 | same | 387.20 | 387.01 | −0.19 |
| Commons | 28, 16 | 5060.5, 3076.5 | same | 388.36 | 388.29 | −0.07 |
| The bank that slid | 46, −66 | 5078.5, 3158.5 | same | 387.31 | 387.05 | −0.26 |
| The creek's elbow | 88, −44 | 5120.5, 3136.5 | same | 389.00 | 388.70 | −0.30 |
| By the Movement Hall | −127, −146.5 | 4905.5, 3239 | same | 383.50 | 383.39 | −0.11 |
| Hillside terrace | 612, −66 | 5644.5, 3158.5 | same | 394.06 | 394.15 | +0.09 |
| Barn yard | −985, 62 | 4047.5, 3030.5 | same | 370.84 | 370.61 | −0.23 |
| The Lake | −797, 1031 | 4235.5, 2061.5 | same | 517.75 | 518.51 | +0.75 |
| Teaching meadow | −1577.5, 609.5 | 3455, 2483 | same | 367.57 | 368.19 | +0.62 |

A trial of the change layer dug a hole at each of the ten, saved, loaded, and asked for 200 points round each from both sides: every answer was the same.

### Why the heights differ
The places agree, the shape under them does not quite. Living Earth's heights come from the older 5 m grid in `analysis/grids`, which lies about 6.5 m too far west and 3 m too far north. The map corrected this for its own ground (`docs/l63-living-earth-engine.md` there names it "the 6 m shift"). Checked again here: round the village, moving the old grid by that much brings the usual difference from 47 cm down to 4 cm.

- **For digging it does not matter.** We save how much was taken away, never the height itself. So a hole is as deep in both, at the same place.
- **What one may notice:** near a creek the same hole can be a few steps closer to the water in one of the two.
- **It can be put right** by building Living Earth's heights from the corrected ground. That moves the ground under every house, bed and quest place by up to a metre on slopes, so it is a task of its own with its own look at every place, and Paul's word first.

## 2. The change layer
One small shared kit without pictures, `app/src/land/`, copied to the map by script like the menu and the movement kit.

- **What it holds:** heights added to the land, on a 25 cm grid in the map's metres, in pieces of 8 × 8 m. Steps of 2 cm. Deepest 2.4 m, highest 2 m.
- **Beside each height a surface:** as it was, bare earth, trodden path, filled, planted. With the day it was made, so grass can come back.
- **Never touches the original.** `ground = recorded land + pads under buildings + changes`.
- **On the map** one line is added to `underfoot()`, in the Sanctuary to the floor of its garden. Later in Living Earth the same line goes into `Ground.height()`, after the pads. All 104 places that ask Living Earth for a height then know about the hole: feet, hooves, trees, shadows, fallen things.
- **In good time for Mark's branches:** `worlds/L78-01-masterplan` and `worlds/L79-02-landscape-craft` split this very function into `height()` (with bridge decks) and `land()`. The line belongs into `land()` there. It is one line, so the meeting is small, but whoever merges second has to look at it.

### Measured with the trial
| | |
|---|---|
| One stroke, with the heap and the sliding earth | 0.14 ms on average, 0.6 ms at worst |
| One hole saved | about 140 letters |
| A square of 24 × 24 m dug all over | 14 KB |
| A million questions about land that nobody touched | 5 ms more |
| Hole after 12 strokes | 1.1 m deep |
| Way out of it | 39°, and people can walk up 45° |

These are numbers for the sums only, without drawing. The picture is measured when it is built.

### What a stroke does
1. The shovel takes a bowl of about half a metre, 18 cm deep at most.
2. The same amount of earth lies on the heap beside it, never in front of your feet.
3. Loose earth slides until the walls hold. On the side where you stand it stays gentle, so **there is always a way out**. A test walks out of every hole that can be dug, in every order.
4. The dark, damp earth colour, crumbs that fly, the sound, the grass gone. After three game days the first green, after seven the meadow.

### How it is drawn
- Living Earth already leaves out 5 m squares and draws them finer where a building stands. A changed square is drawn at 25 cm by the same way: at most 800 triangles a square, and a stroke renews one to four of them.
- The map leaves out its own 2 m squares under the change and lays the fine piece into the gap.
- Only within 60 m of the player. Further away a hole cannot be seen, the ordinary land stays.
- The fine piece hangs a short skirt into the ground at its rim, so no line of light shows.

### Water, trees, paths
- **Water:** a hole beside a pond or a stream, or in the rain, fills slowly up to its lowest rim. Lifted water fills it at once. Filled deeper than 40 cm it is a pond: ducks may find it.
- **A tree:** dig, set it in, fill, water. It then has five sizes over seven days and is never drawn between two sizes while you look. Shade from the third, a nest from the fifth. Dry for three days it hangs its leaves and waits; it does not die.
- **Path finder:** a changed piece is taken out of the walkable mesh where it is steeper than 45° or deeper than 60 cm, and animals and people go round. The mesh is renewed for that place only, not while somebody is on it.

### Where not, and how many
Under and 2 m round buildings, on main paths, 6 m round portals and doors, in the bed of the stream, 5 m round quest places, seats and animals' homes. A little wooden sign with a friendly line stands up there for a moment ("Roots of the old oak. Try a few steps further."). No error, no red.

- 48 changed pieces in one land, at most 6 side by side; then the oldest untouched one offers to become meadow again. Planted trees are never offered.
- The last 40 strokes can be undone. "Give the land back" restores the place where you stand, after one question.

### Where it is saved
Living Earth's save has a hard limit of 24 KB and is nearly the whole journey, so land changes get their own record: one entry for each piece, `lemuria-land-v1:<who>:<land>:<piece>`, with the last good copy kept. Under the shared address the map reads the same entries. The map's own old address keeps its own; the report will say so.

### The crystal cave
A height cannot make a roof. The cave at Black Mountain is one closed room of its own, 16 × 16 × 8 m at 50 cm: 16,000 numbers, walls drawn as one smooth skin, digging renews an eighth of it. You go in through a mouth in the hillside, like into a house, so the land itself needs no hole. Place: a steep bank in the wooded part, away from every parcel line, building and mapped water; chosen on screen. Second cave only after this one has been measured on Paul's PC.

## 3. Living Earth and the map: one land or two? (half a page for Paul)
| | Living Earth | Black Mountain map |
|---|---|---|
| Land | 5 m grid, older position | laser-measured, 2 m near you, corrected, and the mountains around |
| Trees | planted by rule | where the real ones stood in 2018 |
| Buildings | more than 40 to walk into, with rooms and furniture | all 199 of the proposal, four stages, drawings, parcels, facts |
| People and story | 14 villagers, eight neighbours, 41 quests, 25 missions, garden, making, giving | none |
| Weather, seasons, animals of the day | yes | sun and light only |
| Moving | movement kit, horse | movement kit, horse, cycle, flying view, routes |
| Loading | more | faster to the first picture |

**My advice: one land, the map's, with Living Earth's life on it.** The map has the better ground; Living Earth has everything that makes one stay. People, stories, garden and weather do not depend on the ground: they ask for a height at a place, and the places are the same.

Three steps, each one useful by itself, and one can stop after any of them:
1. **Now, in M5 and M6:** the stories, the people and the changed land live on the map, from the same files and the same progress. Living Earth stays as it is.
2. **Then:** Living Earth stands on the map's corrected heights. The two look alike underfoot.
3. **Last:** one door instead of two. The map's facts, stages and drawings become a view inside the land ("show me the proposal"), Living Earth's name stays for the life on it.

What speaks against doing it quickly: the map is one long file without a build step and Living Earth is React, so step 3 is a large rebuild. And the map must stay sharp and honest as a proposal, which a game around it can blur. Nothing is merged or removed before Paul answers.
