---
name: lemuria-visual-language
description: "Say how a Lemuria asset looks in numbers, build it with what the game already has, and prove it. Use before making or changing any building, furniture, plant, water, character, material, light or camera in this repository."
---
# Lemuria visual language

Words such as "realistic" describe nothing. A joint that is 8 mm wide and 14 mm deep does. This skill turns a wish into numbers, finds the code that already does it, and asks for proof from the game itself.

## 1. Get the brief for the kind of asset
```
cd app && node scripts/visual-dictionary.mjs --for furniture
```
Kinds: architecture, furniture, landscape, character, instrument, water, portal, prop. Each entry gives the meaning, what the model must have, the numbers in use, what a phone gets and how to check it. The data is `docs/art-direction/visual-dictionary.json`; numbers for each material are in `assets/physical-detail.v1.json`.

## 2. Use what is there
- One renderer: `app/src/worlds/living-earth/render/`. Add to its tables. Do not start a second one.
- An entry marked `elsewhere` belongs to somebody else's branch. One marked `not-used` was left out for the reason it gives.
- Give surfaces a name the tables know. A name nobody knows gets plain colour.
- What stands out from a wall by more than a few centimetres is modelled. What is finer comes from the material.

## 3. Take the "before" picture first
Fixed cameras are in `app/scripts/render-check.mjs`. Add one if none shows the asset. Build, then:
```
node scripts/render-check.mjs --dist <old build> --out <dir> --detail rich --shots temple-hall
```

## 4. Check the model, then the game
```
node scripts/visual-dictionary.mjs --asset ../assets/export/<file>.glb   # size, triangles, draws, unknown surfaces
node scripts/render-check.mjs --dist dist --out <dir> --detail rich --shots temple-hall
node scripts/render-check.mjs --dist dist --out <dir> --detail rich --shots temple-hall --off deep   # what one effect costs
```
Look at the pictures. Numbers do not notice a shrub hanging in the air. Seats, doors, instruments and walls for walkers stay where they were.

## 5. Keep the dictionary true
Changed the code or a number? Change its entry too. `tests/visual-dictionary.test.ts` fails when an entry has no numbers, uses an empty word, or names code that is gone. Say what was not measured; a software renderer gives comparisons, never the speed of a real graphics card.
