# How the Black Mountain map would join

A proposal on one page. The map is another repository and was not touched. Black Mountain Ranch itself stays a proposal: not surveyed, not acquired, not entitled, and nobody is invited onto the real land by any of this.

**What the map needs**
1. **The same sign-in and the same world.** The map enters with Playground's `lemuria_live_v1`, as the game does, and gets its own `conn`. An account is in one place at a time, so walking from the game to the map is the "second device" case: the first page is told, calmly. A door between the two hands over the world's id, never a token.
2. **The same line.** Copy `app/src/multiplayer/live/` (without menus) and `app/src/multiplayer/shared/` by script, as the menu and the movement kit are copied already, each file headed with its commit. They need no React except `RemotePlayers.tsx`; the map draws people with its own renderer from `client.tracks` and `client.moving`.
3. **A place of its own**, `map`. In the room a place is only a word. People on the map and people in Living Earth see each other's names and places, not their bodies.
4. **Later, the same ground.** Living Earth and the map stand on one frame: `map x = earth x + 5032.5`, `map y = 3092.5 - earth z` (`M6-land.md` on Duet's plan branch). If both send `earth` with Living Earth's metres, a person on the map and one in the game stand in the same meadow. Heights differ by up to 0.75 m, so each side puts others on its own ground, as the game does now.
5. **Changed land** travels as `land:earth:<x>:<z>` pieces. What is stored is how much was taken away, so a hole is as deep in both.

**What the room needs:** the map's web address in `ORIGINS`. Nothing else.

**In which order:** names and places first (points 1 to 3), one afternoon with two people, then the shared ground.

**What stays apart:** the map's labels (proposal, not surveyed), its own pictures, and its private documents. None of them passes through the room.
