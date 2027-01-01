# One continuous game

What a new player goes through today, where it breaks, and a proposal for what opens which world. Read in the code of both
repositories (lemuria-worlds 8da6ed0, black-mountain-spatial 5164024), not yet looked at on a screen. The choice at the end is made and built.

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
- **The map knew nothing of the doors,** so one visit to the ranch went round all keepers. It goes by them now.
- **After the first world nobody said what comes next.** Elowen does now.
- **"Go back to where you were"** set one down at the arrival of Black Mountain. Now it is where one stood.

## Where it still confuses

1. **Three doors open a page of cards,** not a place: Masterworks, Sacred Collection, Residences.
2. **Four places are called Sanctuary:** the city, the courtyard, the first Sanctuary, and the first of the Seven Worlds.
3. The start says "Lemuria Worlds" here and "Lemuria, Black Mountain" there. The seven notes on the map never light up, also for
   someone who has found them.

## Chosen: free, with a guide

Paul chose this on 1 January 2027, over three rings of worlds and over one fixed road. It is built on `duet/S-one-game`.

- **No rings and no waiting.** Every keeper can be asked from the first minute. Their small wishes are as before, and so is "Open it for
  me, please".
- **Elowen names one good next door** each time a player comes home, and it stands at the top of the screen for 75 seconds. Her order:
  Living Earth, Black Mountain, Skysea, Seven Worlds, Residences, Masterworks, Sacred Collection, Lyra, The Infinite Dream. She never
  names a door that is open already, and with all of them open she says nothing. It is an idea only: the player goes wherever they like.
- **The Black Mountain map follows the same doors.** A closed world there says "Its keeper waits in the Sanctuary", and "Walk me there"
  leads to that keeper. Walking into the arch of a closed world asks the same. On its own old address the map cannot know the doors, and
  there everything stays open.
- **Nothing closes.** Old saves, earlier players, direct links and houses entered from the map keep or open their door.

Both games read one file for this, `menu/doors.mjs`, copied with the menu. Elowen's words are in `worlds/city/welcome.ts`.
