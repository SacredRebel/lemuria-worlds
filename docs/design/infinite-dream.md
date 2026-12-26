# The Infinite Dream (L75-03)

A fictional visionary world: a floating hub and seven realms joined by gates. The adventure is *The Seven Keys of the Infinite Dream*. Everything is generated in the browser from code.

| Realm | Key | What you do there |
| --- | --- | --- |
| Enchanted Mushroom Forest | Creativity | wake lamps, record plants, find the hidden village, play a song for two |
| Unicorn Valley | Courage | befriend and ride a unicorn, open rainbow gates, sit in the stone circle |
| Fractal Kingdom | Imagination | turn the great rings, raise your own architecture |
| Visionary Jungle | Compassion | carry light to trees, wake the guardians |
| Crystal Dimension | Harmony | steer light through prisms, play the harp stones, meditate together |
| Fairy-Tale Civilization | Knowledge | cross the tree village, gather the pages of the hidden library |
| Infinite Cosmic Temple | Unity | set six keys, play the last chord; opens with six keys |

`missions.ts` is the one source for all 29 missions. The first journey is every mission except H2, which is optional building in the hub.

## Files

- `dream.ts` loop, realm loading, movement, camera, photographs. `play.ts` mission rules. `ui.ts` interface. `coop.ts` messages between players. `audio.ts` music.
- `core.ts` materials, geometry builder, light baked per vertex, instancing. `fx.ts` portals, water, mandalas, fractals, particles. `post.ts` mist, shading, bloom, tone. `glsl.ts` noise, mandala field, sky.
- `kit.ts` building parts. `creatures.ts` skinned animals and travellers. `realms/` one file per place.

To add a realm, write a `RealmDef` (look, `build`) and list it in `realms/index.ts`. To add a mission, add a line to `missions.ts` whose `spots` names a list of places in the realm.

## Inside Lemuria Worlds

The realms, letters, cards, buttons and pages are the original's (`worlds/L75-03-infinite-dream`, bc21604), and stay so. What the app adds is what a player's hands need:

- `InfiniteDream.tsx` puts the whole dream in a shadow root, so no rule of the app reaches its buttons, letters, sliders or cards. The font is the one thing the page itself has to know.
- `leap.ts` is the jump of Living Earth (rise, hang, land, a short bend of the knees), on foot and on the unicorn. A stop on foot takes less than a tenth of a metre.
- One menu: Tab, Esc and **Menu** open the dream's own pages. `Worlds`, `Sound` and `Controls` stand beside his five, made of his cards, sliders and lines. `Side.own` in `game/new-menu/side.tsx` is how a world with pages of its own says so. The shared menu, in his colours, only draws the portal and the page of shared worlds.
- The place is kept in the same save as the keys (`at`), and used only inside the app.
- The standalone build is the original with a jump, and on a touch screen with the two buttons for it. `Options.menu` is not set there, so the Menu button and the three added pages do not appear.

## Comfort

- Nothing flashes: the music moves the light slowly. `check:dream` measures it as WCAG 2.3.1 describes, at full intensity and full music response, in the hub, the Fractal Kingdom, the temple and a passage. It samples a 16 x 9 grid, so it is a guard and not a certificate.
- Reduced motion follows the system setting: no portal spin or lens movement, slower patterns.
- Settings: visual intensity, music response, dream lens, drifting lights, answering plants, quality, free wandering. **Return to hub** (H) is always on screen.

## Together

Tasks for two work alone: Echo, a computer-led traveller, takes the second part. A second tab of the same browser replaces Echo with a real partner. `coop.ts` takes any `Wire` with `send` and `on`, so a room server can be connected there. None is connected.

## Commands (in `app/`)

```
npm run build:dream                                        one self-contained HTML file in dist-dream/
npm run check:dream                                        plays the journey; checks reach, interface, motion, flashes
node scripts/dream-shot.mjs <folder> mushroom:0,temple:1   quick pictures
node scripts/dream-export.mjs <folder> models,sound        GLB in two levels of detail, 90 s soundscapes
node scripts/dream-export.mjs <folder> stills temple:0:7680   natively drawn stills, up to 8K
```

Models, sound files and stills stay out of git, as the repository rules ask.

## Limits

- Made and tested on software graphics only. Frame rate on real devices is unmeasured. High quality draws about 1 to 7 million triangles a frame, depending on the realm; Low draws far fewer and is the default on phones.
- The style is painterly 3D, not photographs.
- The dense GLBs matter most for creatures, the tree and crystals. The tower and column are the same in both sets.
