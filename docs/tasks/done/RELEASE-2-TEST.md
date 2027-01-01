# Release 2: one list of faults (lemuria-worlds 5efac76)

Three angles so far: the way through the game (PC), the phone (390x844 and 844x390, simulated), the menu with keys and a simulated controller.
Sorted by how much it spoils the game: A stops or breaks it, B annoys, C small. Nothing was repaired on this branch. Pictures: `release-2-test/`.

## A. Stops or breaks the game
1. **The city never appears when one of its pictures fails to load.** The painted picture stays, no word, no retry. `pictures()` in `worlds/city/look.ts` waits for ever. Found twice, also in the live release. **Already repaired** in commit 17e2dc81 (branch `arch/two-worlds-live`): please take it over, do not repair it twice.
2. **Celestial, controller: Start opens Mark's own panel and no button closes it.** Only Esc or the mouse helps. Begin the world, press Start. `c-start.jpg`
3. **Celestial title, controller: A does not press "Begin the journey".** With a controller alone nobody gets into this world. Related: after the menu was opened and closed once, Enter no longer starts it either.
4. **"Walk me there" to the horse or the eagle ends inside the animal.** Rook's or Alis's wish, then the marker; the goal is the animal's own middle. `50-horse.jpg`

## B. Annoys
5. **A closed door says nothing.** No line, no keeper's name, no prompt. Walk straight into Skysea's arch. `35-closed-door.jpg`
6. **At Mira's door Elowen stands between camera and player** and fills the picture. Not the known fault 1. `10-at-mira.jpg`
7. **A reload in the middle of a wish loses it** (horse, eagle): goal and marker are gone, the keeper starts over. Only tasks that call `keep` survive.
8. **After a door opens, a reload or return replaces "walk through" with "Elowen's idea: Black Mountain"**, although one has never been through.
9. **Settings, keys: arrow down gets caught on a slider and changes its value** instead of going on; the value is kept. `s-set-camera.jpg`
10. **Settings, controller: A presses no "Open" row and no key row; "Back to standard" cannot be reached.**
11. **Map and Journey, controller: search, kind chips, "Show more", "On the land" and "Model and source" cannot be reached.**
12. **Phone, Living Earth: a villager's speech bubble hangs half off the left edge** and over a name. `F-earth-bubble.jpg`
13. **Phone turned: the words of the gold button run off the screen** ("Next room: Bathroom (acces"). `F-land-gold-cut.jpg`
14. **Phone, "Place the buttons": Jump can be dropped on Menu**, and Menu cannot be tapped any more; the Map button still works. `53-jump-over-menu.jpg`

## C. Small
15. The place name in the corner is old: "The arrival" while standing in the gardens. `near` in `CitySide.tsx` is worked out when the side is built.
16. Coming home, a temple column covers a quarter of the picture (Living Earth's door; seen live at Black Mountain's door as well).
17. "Continue" and every reload begin at the arrival, not where one stood; after coming home the address keeps `?door=`.
18. Phone turned: goal text squeezed into a narrow column, compass mark on top of "SW"; the city map card is cut off below and "Back to the land" lies on it, pins are 19 px.
19. A house whose model fails says "Every room is found" and keeps stick, Jump and Run over the error.
20. Sliders are 30 px high on the phone; filter chips are signs without words.
21. Keys: after Tab has marked a tab button, arrows move the row but Enter presses the tab. Two marks at once.
22. Controller hints "Turn around" and "Turn" show an empty key box. On a fresh settings page the first press down skips a row.
23. Largest text: the description under Neighbours runs under the person, a long Story title into the flower drawing.
24. Character: the floating card lies over the person one is looking at. The welcome bubble stays under the open View choices.
25. Living Earth controls: after taking a new key the mark is lost.

## Worked
Start, arrival, Elowen, Mira's whole wish, into Living Earth and home, Future Earth and back, reload inside a world, browser Back. On the phone: thumb, run, look, jump, talk, every menu page and its scrolling. The menu opens and closes in the Sanctuary, Lyra and Skysea, nobody walks while it is open, no stuck keys, changing keys keeps.

## Not seen
Speed and size against release 1, and the moves: both follow. The full round on GitHub and Mark's look are Duet's. Also not seen: a real phone, a real controller, sound, the map repository, seven of the keepers' wishes, the ten Founders houses inside, Infinite Dream, Masterworks and Star Calendar with a controller. The testers' PC lacked the city's pictures and used plain ones; faults 4, 6 and 8 were reached with test handles and deserve one look on foot.
