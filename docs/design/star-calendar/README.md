# The Lost Star Calendar (L75-02)

An invented ancient city in a tropical forest, built to be walked, and one adventure for one or two travellers. **Status: working prototype. Since L78-04 on the route `/worlds/star-calendar`, behind a gate in Living Earth, whenever its models are in the build ([MULTIVERSE.md](../MULTIVERSE.md)). Not deployed.**

The people, place names, story and carvings are made up. The numbers in the puzzles and the facts in the field notes are real and sourced: see [RESEARCH.md](RESEARCH.md).

## The world

600 m across, 18 places in one continuous space. Every threshold, stair and corridor is walked, never loaded.

| Asked for | Where it is |
|---|---|
| Arrival gateway | Gate of First Light |
| Stepped pyramid | Stair of the Nine Skies, with a room on top |
| Royal city | the royal court beside the great plaza |
| Observatory, astronomical chambers | Star Round, with two turning rings in its chamber |
| Calendar courtyard | Calendar Courtyard: three levers, two wheels |
| Temples of the Sun, Moon, Jaguar, Stars | one each, all with something to work out |
| Cenote sanctuary, caves | Still Water Cenote and the passages from the jaguar's mouth |
| Hidden underground civilization | City Under the City, found through the caves |
| Waterfall temples | three falls, a shrine behind the water |
| Gardens | Forest Garden |
| Bridges and paths | River Causeway and white roads between all places |
| Mountain sanctuaries | Mountain Sanctuary |
| Marketplace, libraries | Market of Many Roads, House of Folded Books |
| Portal to Lemuria | the ring in the great plaza; opens at the end |

## The adventure

Sixteen missions, in order, seven star-book pages, eighteen field notes, ten characters (five living scholars, five invented guardians), eight personal deeds.

- **Two travellers.** Five missions have two places to hold at the same moment. A hold lasts nine seconds after you let go, so one person can also run between them. Within 1.5 s counts as "together", a deed of its own.
- **Shared and personal.** Solved puzzles, pages, open doors and found notes belong to everybody in the room. Deeds belong to the player who did them, on that device.
- **Awards nothing.** No XP, token or real-world claim.
- The hour follows the story: morning, day, gold, night.

## Code

| File in `app/src/worlds/star-calendar/` | What it does |
|---|---|
| `missions.ts` | All rules, pure and tested. Nothing else decides whether a puzzle is solved |
| `records.ts`, `people.ts` | Field notes with sources; characters and their lines |
| `company.ts` | Who else is here: tabs of one browser, or the optional relay |
| `world.ts`, `quality.ts` | Loading, materials, light, plants, water; four picture settings |
| `body.ts`, `folk.ts`, `sound.ts`, `hud.ts` | Walking, characters, synthesised sound, screen |
| `game.ts` | Joins them. `startStarCalendar(host, options)` |
| `StarCalendar.tsx` | React door, made like Skysea's |
| `data/*.json` | Places, movable pieces and routes, written by the generators |

Everything a message or a save brings in is checked first (`readMessage`, `readShared`, `readMine`). Joining two saves gives the same result in either order.

## Build and try it

Nothing binary is in this repository.

```sh
sh assets/source/star-calendar/build.sh /tmp/star      # models into assets/export/worlds/star-calendar
cd app && npm ci && npm run build:star-calendar        # one page into dist-star-calendar
cp -r ../assets/export/worlds/star-calendar dist-star-calendar/assets
npx vite preview --outDir dist-star-calendar
```

Two travellers: open the page in two windows. Two computers: `HOST=0.0.0.0 npm run relay:star-calendar`, then add `?relay=ws://<that computer>:8787` to both addresses. The relay is for a home network or a test. It has no accounts and no encryption.

`assets/source/star-calendar/fetch.py` downloads the pinned sources and refuses a file whose checksum differs.

### Checks

`npx vitest run tests/star-calendar.test.ts`. With the built page, from `assets/source/star-calendar/tools` after `npm install`: `WORK=/tmp/star PLAY=.../dist-star-calendar node bot.mjs` plays the whole story on real collision, `coop.mjs` plays with two windows and with two browsers over the relay, `ui.mjs phone|desk` works the screen. `stairs.mjs` walks the three hidden stairs. `node faces.mjs OUT WAYS` finds walls that face away from the player.

## Putting it in the app (2 to 4 done in L78-04; 1 needs a decision)

1. Generate the models in CI (`build.sh` needs `bpy`, about 10 minutes) or host the package. About 100 MB in all; a visitor loads part of it, by picture setting.
2. `game/dashboard/places.ts`: `{id:'star-calendar',path:'/worlds/star-calendar',label:'The Lost Star Calendar',Icon:Star,size:'full',ownWorld:true}`.
3. `game/world-rest.ts`: add `star-calendar` to `HELD_WORLDS`, and its lazy import beside Skysea's.
4. Lemuria side: a door that leads there. This side already calls `onLeave('lemuria')`.

**The "L75 Multiverse Engine" was not found** in the repositories this lane can read, so there was no interface to build against. The door follows the pattern Skysea uses here, and `tools/manifest.mjs` writes plain JSON (missions, characters, notes, quality, portal, checksums) for any engine to read. Those schemas are this world's own proposal.

## Not known yet

- Speed on a real graphics card, a phone or a headset. It was only ever drawn in software.
- VR: not built.
- How the sound feels: levels were measured, nobody has listened.
- No Maya reader has seen the text. One should before this is public.
