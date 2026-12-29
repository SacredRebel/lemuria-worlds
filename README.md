# Lemuria Worlds

**This is the game.** Everything a player meets is made here: the entrance, the menu, the characters, the ways of moving, the keepers and
portals, and every world:
- the Lemurian Sanctuary, the home of the game, with a door to each of the others;
- Living Earth, Skysea, Lyra and The Infinite Dream;
- the Seven Worlds, Masterworks, the Sacred Collection, the Residences and Future Earth;
- Black Mountain, as a **proposal** that is not surveyed and not acquired.

Members reach them from the Lemuria dashboard and sign in with their Playground account.

## Two repositories, one game
| Repository | What it holds |
|---|---|
| `lemuria-worlds` (this one) | the game: entrance, menu, characters, movement, keepers, portals, all worlds |
| [`black-mountain-spatial`](https://github.com/SacredRebel/black-mountain-spatial) | only the land, the buildings and the map of Black Mountain |

- The menu (`app/src/menu`, with the one list of worlds in `worlds.mjs`) and the movement kit (`app/src/movement`) are written here. The map
  has copies, made by `app/scripts/menu-fingerprint.mjs` and `app/scripts/movement/fingerprint.mjs` and never edited there. Tests in both
  repositories fail when they differ.
- The map stands under this site's address too: `/black-mountain/twin/` (`vercel.json`). So both share what a player chose.

## Run it on your computer
Node 22 and Python 3 are needed. Put both repositories beside each other, then:

```
cd app
npm ci
python -m pip install numpy==2.2.6 pillow==11.3.0
npm run assets
npm run build
npm run preview
```

It opens at http://localhost:4173, with the map at http://localhost:4173/black-mountain/twin/. `npm test` runs the small tests;
`npx playwright install chromium` fetches the browser for the checks in `app/scripts/*-check.mjs`.

`AGENTS.md` has the rules every contributor and agent follows, `docs/STATUS.md` says where things stand. Part of the Playground ecosystem:
`SacredRebel/playground-app` → `docs/ECOSYSTEM.md`.
