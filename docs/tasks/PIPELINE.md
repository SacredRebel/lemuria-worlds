# The one page

State: 1 January 2027, 1:20 PM in Los Angeles. Everybody who works on the game starts here. The older stations with their details: [done/STATIONS-2026-12-31.md](done/STATIONS-2026-12-31.md).

## Where everything stands

Order: what comes first stands first. "Joins" says who brings the part into `duet/S-release-2`.

| | Part | State | Branch, start | Builds | Joins |
|---|---|---|---|---|---|
| 1 | **Release 1**: the Sanctuary as home city, one way of moving, one menu, both fantasy worlds | on `main`: lemuria-worlds e3fc3c2, map 4375be0. Way back: `duet/before-M2` | [RELEASE-1.md](RELEASE-1.md) | done | the architect |
| 2 | **Release 2**: every move in every world, one continuous game | joined, quick tests green, not played yet | `duet/S-release-2`, both repositories, [RELEASE-2.md](RELEASE-2.md) | Duet | Duet |
| 3 | Hands and arms when running | repair pushed, waits for its hand-over | `duet/S2c-moves` 2b35f5e | Duet, movement | Duet |
| 4 | The test of release 2, by angle: one list, `done/RELEASE-2-TEST.md` | given out | `arch/release-2-test`, from 5efac76, map ee2a05f | the architect | Duet repairs |
| 5 | Two more doors and keepers in the city, faces that listen | given out | `arch/people`, from `duet/S-one-game` b2b5b82 | the architect | Duet, after 4 |
| 6 | Animals, first on the Black Mountain map | started, 518c6bc | `arch/animals`, from `duet/M4-animals` 32c8621 (map 838816f) | the architect | Duet, after 5 |
| 7 | The first powers, and land that changes | given out | `arch/powers`, from `duet/game` 50de175 | the architect | Duet, after 6 |
| 8 | The Mountain monastery, a new world | given out | `arch/monastery`, from `duet/S-release-2` 5efac76 | the architect | Duet, after 7 |
| 9 | Mark's newest work | joined on top, quick tests green. A draft: out of every release until Paul says yes | `duet/S-release-2-mark` b599197 | done | Duet, on Paul's yes |
| 10 | Multiplayer | with Mark's agent. Online play stays closed on the live sites | `worlds/multiplayer` | Mark's agent | Duet, last |
| | The realistic look, and worlds that live | **on hold** (Paul, 31 December) | `duet/realism-sanctuary` | | |
| | The character creator, shared rooms for the two fantasy worlds | later | | | |

**What happens next**
1. 3 and 4 come in. Duet repairs everything on the list at once.
2. One full run on GitHub, one retest of what was red.
3. Duet makes a copy with the free movements only. Paul is asked. Only that copy goes to `main`, as one commit, lemuria-worlds before the map.
4. 5 to 8 come in as they are ready. Which release they go out with is settled once release 2 is tested.

**Never merge a `duet/` or `arch/` branch into `main`.** They hold movement files that may not be passed on (see the last section).

**Two lists of worlds, and no third.** `assets/world-registry.v1.json` leads on which worlds exist, and no world may ever vanish from it. `app/src/menu/worlds.mjs`
says what the menu shows and how. `tests/world-registry.test.ts` holds them together: every world of the menu stands in the registry, every world
marked live has an address that works. A new world gets its line in both, in the same commit.

## How we work

- One line of work: `duet/S-release-2`, in lemuria-worlds and in black-mountain-spatial, until release 2 is out. Each part has its own branch and comes in when it is handed over.
- Build first, test once: while building only the quick tests without a browser and the build, every commit with `[skip ci]`. Then one test from several sides, one list of faults, one repair, one retest of what was red.
- Commit and push after every finished piece. No push to `main`, no force-push, no push to Mark's branches. At most one open pull request.
- One folder, one agent. Where two parts need the same file, the change stays small and is named in the part's page.
- `rooms/`, `app/src/multiplayer/`, `app/scripts/live/` and `.github/workflows/live.yml` belong to `worlds/multiplayer`. Nobody else changes them.
- Shared decisions (powers, land, animals, satchel, trades) each have one pure rule file: state, wish, who, where, time and chance go in; the new state or a refusal with its reason comes out. See `docs/design/shared-things.md` and `app/src/multiplayer/shared/contract.ts` on `worlds/multiplayer`.
- From the library `SacredRebel/Tools-skills` take the technique, write it small, name the source. Nothing is installed. The exception is `playbooks/demos/npc-senses`: our own code, copy it with its test. three stays at 0.176.
- Kits that both games share are changed here and copied over: from `app/`, `node scripts/menu-fingerprint.mjs <map>` and `node scripts/movement/fingerprint.mjs <map>`.

Always: nothing that is there today goes away. Old saves keep working. Nothing floats, sinks or slides; judge at eye level. A part may cost at most 10 percent of the frame time. Calm mode and fewer flashes hold for everything new. Black Mountain Ranch is a proposal and not owned. No secrets, e-mails or private links in the public repositories. Mark's worlds keep their look. No new animals or people in Living Earth and Future Earth for now.

## Only Paul decides

Publishing (his yes of 1 January covers release 1 only, never Mark's drafts). Which set of movements goes live. Jumping that feels different. Online rooms, voice, payments, tokens, the database. New packages, any download over 50 MB. Which of Mark's two temples and estates stays. One land out of Living Earth and the map.

## Where the practice moves come from

| Moves | Source | Licence |
|---|---|---|
| Karate, kata, sword, flips, cartwheel, ninja roll, several gym and climbing moves | Carnegie Mellon University, mocap.cs.cmu.edu | free for any use, with its credit line |
| Tai chi, qigong, yoga, breathing, ninja sneaking, most gym exercises | posed in code (`scripts/movement/martial-poses.mjs`, `scripts/gym`, `movement/breath.mjs`) | our own |
| Gym equipment | poly.pizza, fetched by the build and checked by hash | CC0 and CC BY 3.0, authors in `assets/LICENSES.md` |

**Easy to leave out:** the Ubisoft and Mixamo files are the names in `APART` of `src/movement/real.mjs`, `real/`, `ways/laf-b|rb|sa|mx-*` in `assets/source/moves-2026-12-28`. `STANDARD = 'free'` in `real.mjs` makes the game play without them; `docs/MOVES-SOURCES.md` says how the files leave the repository. A release goes to `main` as one squashed commit, so that `main` never holds what was taken out.
