# Living Earth (L63-07)

`/worlds/living-earth` is one open, walkable landscape on the recorded ground of the Black Mountain **proposal**. It is not surveyed, georeferenced, acquired or entitled, and the game says so on the start card, in play and on the map. Everything is practice on the player's device: no XP, token, wallet, purchase, land access or verified impact.

## What the player does
Start or continue, choose who to walk as, then follow or ignore ten missions in five themes (architecture, ecology, education, creativity, community).

| Area | Rules live in | Notes |
|---|---|---|
| Ground and streaming | `terrain.ts`, `Land.tsx` | 6.25 × 4.67 km at 5 m, 300 tiles; near tiles stream in, a coarse sheet shows the rest. Pads level the ground under buildings |
| Movement | `movement.ts`, `world-walk.ts` | Walk, jog, sprint, crouch, jump (with coyote time and input buffer), slope speed, sliding on steep ground. Indoors it uses the residences' own walk-in contract |
| Camera | `view.ts`, `Play.tsx` | Third person with collision, first person, cinematic walk, flyover, photo camera |
| Input | `input.ts` | Keyboard (keys can be changed), mouse, touch, standard gamepad. Keys 1–7, Escape and pad buttons 1, 4, 5 stay with the game screen |
| Garden | `garden.ts` | Eight beds; water, soil life, mulch, six species. A teaching model, not agronomy advice. Nothing dies while the player is away |
| Sanctuary | `plot.ts` | 14 × 14 m, twelve pieces, grounds, accents, a name. A private design that claims no land |
| Missions | `missions.ts` | Ten, each step proved by something the player did |
| Higher Self | `guide.ts` | Optional written tips, always labelled "AI-written guidance". No model is called and nothing is sent |
| Save | `save.ts` | `lemuria:living-earth:v1:<guest or account>` with the previous copy kept; checked backup files; one tab at a time writes |
| Together | `coop.ts` | Strict message contract over a transport. Today: two tabs of one browser. Online rooms stay behind `online-gate.ts` |

## Truth and privacy
- Buildings are the village family (`village-01` to `03`) on ten recorded spots. Plants are illustrative.
- Drainage lines are lines only: the pack does not record flow, so the game never says there is water in them.
- The area of a ceremonial kind in the pack is left out. No parcel, address, well or coordinate is copied or shown.

## Checks
`tests/living-earth.test.ts` covers the rules. `npm run check:living-earth` plays the built game in seven parts; pass part names to run some of them.

## Next
Online rooms once their security acceptance passes, an account-side save on Playground, sound, and testing on real phones and graphics cards.
