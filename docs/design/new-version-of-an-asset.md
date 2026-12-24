# A new version of a building, put in place

For whoever brings Mark's next models in (up to 8K, new names allowed). His file is never edited. Everything around it stays: id, page, card, rooms, spot, labels.

## Which way it arrives

| It comes as | Do this |
|---|---|
| A new version of his own branch here (generators, sources) | Merge the branch, `npm run assets`, then "Check" below. The file names stay, so nothing else changes. |
| A finished `.glb` in black-mountain-spatial | The three steps below. |

## Three steps

1. **Put it on the list.** The file may have any name; the building is found by file name, catalogue number (L63-SG-02) or the words of its name together with its size. When that is not certain, the command says so and asks for `--for <id>`.

   ```
   cd app
   node scripts/assets/swap.mjs <file.glb> --commit <sha> --path <path in black-mountain-spatial>
   ```

   `--look` only measures. If he sends a light copy too: `--far <file> --far-path <path>`. If not, it is made here, two draws, under 6,000 triangles, in the mean colours of his pictures.
2. **Build.** `npm run assets`, then `node scripts/structures.mjs <a black-mountain-spatial checkout>`. Sizes, hashes, the light copy, the room light and the lists are written by these two. Nothing is typed by hand.
3. **On the map** (black-mountain-spatial): nothing for a building that Lemuria Worlds serves, because the address stays. `node scripts/l71/new_version.mjs <file.glb>` renews the picture in Places, and the size on the card if it grew.

## Check

- `npm test` and `npm run lint`.
- `node scripts/drawn-check.mjs --sacred` (or `--estates`, `--resort`, nothing for the drawn ones), or `residence-check.mjs`: every room once, in and out at the same door. Needed above all when the new file brings no rooms of its own and is walked by the old ones.
- `node scripts/parity-check.mjs <placements.json of the map> --check`.
- One look at Low on a phone width and one at High.

## What takes care of itself

- **Size of pictures.** Each device reads them no larger than it can show: 1024 on a phone, 2048 on a headset or a small computer, 4096 elsewhere (`src/game/pictures.ts`, on the map `twin/arrivals.mjs`). The file keeps its 8K; `?pictures=8192` shows it, for stills.
- **His own surfaces win.** The stone, wood and plaster of the light work only go on parts without a picture of their own.
- **Near and far.** The full model is only sent for close by; the map chooses by size on the screen and a budget of triangles, not by a fixed number.
- **Early concept drawings** on the map step aside when a finished model stands on their site, also under another name.

## Back again

Take the entry off `assets/deliveries.v1.json` and run the two build commands. The building made here returns.
