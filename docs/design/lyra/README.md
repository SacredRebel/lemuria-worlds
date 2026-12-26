# Lyra: The Seven Keys of Celestial Origins (L75-10)

A fictional world of its own, at `/worlds/lyra`. A standing gate on the lawn of Living Earth leads in, and the gate of Lemuria in
the capital leads home. **Mark decides its creative and architectural direction. Paul decides when and how it is merged or deployed.**

## What is fact, what is belief, what is ours

- **Astronomy.** Lyra is a real constellation: a pattern of stars at different distances. It is not a galaxy, and no inhabited planet is known there.
- **History.** Egyptians built the pyramids and temples of Egypt. The architecture here borrows documented forms (pylon, cavetto cornice, papyrus column, obelisk). It copies no monument, and its carved signs spell nothing.
- **Modern belief.** Lyrans, Sirians, Arcturians and Pleiadians as visitors come from spiritual circles of the twentieth century. The game borrows the names and makes no claim.
- **Fiction.** The seven worlds, their peoples, the quarrel, the keys and all their technology. Light, resonance and crystals are game mechanics, never medicine or physics.

Twelve tablets in the capital say the same to the player, each marked history, astronomy, belief or story.

## What is there

| Part | State |
|---|---|
| Aurekhet, the capital | One continuous city: gates, avenue, river and bridges, pylons, pyramid with hall and three chambers, palace, temples, library, observatory, academies, workshops, market, homes, arrivals, a city below ground, a sanctuary in the mountain. 85 rooms can be entered |
| The other six worlds | Each a small place of its own with its people and quests. Far less built than the capital |
| Peoples | Ten rigged bodies of seven families, with blinking, speaking and smiling faces; tails and wings with bones. 18 people with names, histories and dialogue |
| Story | 35 quests in 7 chapters, plus 3 beside the road. Each key opens a world; keys also open forms, wings and things for the player's own sanctuary |
| Two Lights | Two people must wake the sun and the moon chamber at the same time. Nobody can do it alone, and no character stands in |
| Sound | Music, bells, voices and air are made in the browser. The echo of a room is worked out from its size |

## How it joins the game

- `app/src/worlds/lyra/`: `plan` (ground, walking), `story` (words, quests), `journey` (rules and save, no drawing), `company` (others), `look`, `realms`, `beings`, `sound`, `film`, `game`, and the React door `Lyra.tsx`.
- **Portal**: `gate.ts` and `worlds/living-earth/LyraGate.tsx`. The gate stands at (-18, 54); a test keeps it clear of buildings, work sites, people and tide doors.
- **Save**: `lemuria:lyra:v1` for a guest, a copy of its own for each account. It is read strictly; a damaged or edited save opens nothing. Since L78-04 finished quests travel with the account ([MULTIVERSE.md](../MULTIVERSE.md)); form, dye and place stay on the device. It awards nothing in Playground.
- **Lemuria Live**: no server change. The place name is `lyra:<world>`, because the server lets people hear each other nearby only where that name is the same. Form, colour and chamber travel as whole turns of the heading (`wireYaw`, `turnsOf`). Chat, voice, mute, block and report are Live's own.
- **Files**: `assets/source/lyra/README.md`. 20.3 MB in all, fetched by `npm run assets` at a pinned commit.
- **Other engines**: the asset branch holds the bodies as plain glTF and the capital as `.blend`. Neither has been opened in Unreal Engine.

## Checks

```
npx vitest run tests/lyra.test.ts           # story, save, every place reachable on foot, company, gates
node scripts/lyra/play-check.mjs            # the whole campaign in a real browser, through its own buttons
node scripts/live/lyra-live-check.mjs       # two accounts: in through the gate, Two Lights together, home, progress kept
node scripts/lyra/film.mjs out 1280 720 24 ultra 0 90      # frames of the film; `out score` for its music
PART=lyra SIZE=390x664 node scripts/new-worlds-check.mjs   # menu, map, keys and thumb, in and out of other worlds
```

## Film and stills

In the asset branch, `docs/master-plan/l75-10/film/`: 90 seconds at 1280×720 with its score, eight stills at 3840×2160 and one at 7680×4320.
The game drew them itself, each at the size it is stored at. It drew them one by one without a graphics card, so they do not show its speed.

## Not done

- Speed on real phones and graphics cards is **not measured**; only a software renderer was available.
- The voices are syllables, not recorded speech. Fur and feathers are sculpted and painted, not strands.
- No global illumination: ambient light is baked for the city, the sun has real-time shadows.
- The story follows one line; the quests outside the capital reuse a small set of actions (talk, touch, bells, rings, fly).
