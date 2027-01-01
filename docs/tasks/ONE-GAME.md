# One continuous game

What a new player goes through today, where it breaks, and a proposal for what opens which world. Read in the code of both
repositories (lemuria-worlds 8da6ed0, black-mountain-spatial 5164024), not yet looked at on a screen. Nothing new is locked by this page.

## Today

1. **Start.** "Lemuria Worlds", with the city behind it. Begin leads into the Sanctuary. Nobody has to choose a character first.
2. **Sanctuary.** Elowen greets the player and walks with them to Mira, who keeps the first door.
3. **Ten doors, ten keepers.** Each keeper asks for one small thing and then opens the door for good. Any door, in any order:

| Door | Keeper's wish | First thing to do behind it |
|---|---|---|
| Living Earth | plant and water a seed | the first chapter with the neighbours |
| Black Mountain | ride once round the city | walk up to a building to find it |
| Skysea | fly through three rings | answer the first call |
| Lyra | four slow movements | the first of seven keys |
| The Infinite Dream | four breaths by the pool | the first of seven realms |
| Seven Worlds | find seven signs | look at the field station |
| Masterworks | bring three stones | choose a place from a page |
| Sacred Collection | walk the flower | choose a house from a page |
| Residences | light six lanterns | choose a home from a page |
| Future Earth | nothing, it is open | the globe, as it is |

4. The Celestial Kingdom and The Lost Star Calendar have no door in the city. They are open to everyone, in the menu and at their gates
   in Living Earth.
5. Whoever has been in a world, by a link, a gate or an old save, finds its door open. That stays.

## Where it broke, mended on this branch

- **Ways back.** Lyra, the Celestial Kingdom and the Star Calendar sent everyone to Living Earth, also those who came through the
  Sanctuary, and so opened Living Earth behind Mira's back. Skysea sent them to the start screen. Now one goes back the way one came.
- **No common way home.** Every world now has the same line under Map, Travel: "Back to the Sanctuary".
- **Black Mountain's door closed again** for whoever had come there by a link, as soon as another world was the last one visited. It
  stays open now.
- **Nobody greeted those who came by Black Mountain** or by a link. Elowen now greets everybody once, whichever way they came.
- **Two words differed in the menus:** the best quality is called "Full" on both sides, and the map no longer says "Signed in as
  Visitor" to somebody who is signed in. Read in the code, every other button leads somewhere and stands in the same place on both sides.
- **"Go back to where you were"** set one down at the arrival of Black Mountain. Now it is where one stood.

## Where it still confuses

1. **The map knows nothing of the doors.** In Lemuria Worlds a closed world says "Its keeper waits in the Sanctuary". On Black Mountain
   the same world says "Walk through" and opens, so one visit to the ranch goes round all keepers.
2. **After the first world nobody says what comes next.** Elowen only speaks again when she is asked.
3. **Three doors open a page of cards,** not a place: Masterworks, Sacred Collection, Residences.
4. **Four places are called Sanctuary:** the city, the courtyard, the first Sanctuary, and the first of the Seven Worlds.
5. The start says "Lemuria Worlds" here and "Lemuria, Black Mountain" there. The seven notes on the map never light up, also for
   someone who has found them.

## Proposal: what opens which world

The keepers and their wishes stay as they are. New is only when a keeper is ready to ask. Three ways to do it:

- **A. Free, with a guide.** Every door can be opened from the first minute, as today. Elowen names the next one each time one comes home.
- **B. Three rings.** A ring opens after the first thing to do in two worlds of the ring before it.
  - First: Living Earth, Black Mountain, Future Earth.
  - Second: Skysea, Seven Worlds, Residences, Masterworks, Sacred Collection.
  - Third: Lyra, The Infinite Dream, and the two gates in Living Earth (Celestial Kingdom, Star Calendar).
- **C. One road.** One world after the other, in a fixed order.

Suggested: **B**. It gives the feeling of unlocking, puts the ranch at the front, and one stuck world never stops a player, since two of
several are enough. Future Earth has no task, so the first ring asks for Living Earth and Black Mountain. It also keeps the heaviest
fantasy worlds for players who can already ride, fly and climb.

With any of the three:

- **The map follows the same doors:** a closed world there says that its keeper waits, and leads to that keeper.
- **Elowen names the next door** whenever one comes home.
- **Nothing closes:** old saves, earlier players and direct links keep what they have. "Open it for me, please" stays.
- **Nothing is sold,** and progress stays on the device and in the existing saves.

## To decide

1. A, B or C, and which worlds stand in which ring.
2. May the map follow the same doors?

Size: A is small. B is the record of first things done (most worlds keep it already), the keepers' "not yet" line, and the same rule on
the map. C is as B, with more waiting for the player.
