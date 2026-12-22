# Skysea

An invented dream world at `/worlds/skysea`: the sea that covered Lemuria went up and became the sky. The player walks and rides a white stag through coral forests while whales pass overhead, finds twelve things and answers eight calls, alone or with others. No fighting, no map, no rewards. Code: `app/src/worlds/skysea/`.

It shows no real place, person, nation or ceremony, and is not Black Mountain.

## The three ideas, and the pick
| Idea | Sky | Main colour | Place you remember | Secret |
|---|---|---|---|---|
| **Skysea** (picked) | The sea itself, with a pearl for a sun | Coral red under deep teal | A tower built to listen to whales | A gate that opens only at high tide |
| Emberwake | Black glass with slow green embers | Ash violet | A volcano grown over with bells | It is asleep, and hears you |
| The Long Noon | White, with two suns that never set | Salt pink | A staircase of mirrors | Your shadow walks somewhere else |

Skysea won because one sentence explains it, and everything in it can follow from that sentence.

## Plan
- **Colours:** coral `#e2506a`, sea `#0f5563`, sand `#e6c99a`.
- **Land:** a round island 572 m across that ends in mist.
- **Places:** the Listening Spire (150 m north), the Ribs (east), the Still Pool (west), the Hollow Shell (north-west), the Tide Gate (south-east).
- **You ride** a white stag. He comes when called.
- **Tide:** one cycle is 8 minutes. The pearl stands overhead for under a minute; only then is the Tide Gate open. Resting moves time 19 times faster.
- **Ending:** 20 seconds, after the twelfth find.

## Calls
Missions are named calls. Each has two to four steps and can be answered alone or with anyone who is there. They are play: no XP, points or tokens, and no link to Playground's missions.

| Call | What it asks | With others |
|---|---|---|
| Light the way home | Carry a flame to five bowls without galloping, then stand in the Spire | Everyone can carry a flame |
| Answer the bell | Ring it, keep still under the Ribs, sound two chimes, climb the Spire | One on each chime (alone, leave the stag on one) |
| Sow the sea meadow | Gather four pods, plant them, let the pool settle | Split the pods |
| The long gallop | Eight rings in 100 seconds, then let the stag drink | Any rider takes the next ring |
| The lost herd | Lead three strays home slowly | Each lead one |
| What the tide left | Three pieces, set inside the Tide Gate. Opens after three other calls | Split the pieces |
| A lamp in the Shell | Carry a flame down the dark curl, then keep still at its end | Everyone can carry a flame |
| Every light at once | Five great bowls across the island, then look from the Spire. Opens after six other calls | Share out the bowls |

**From Lemuria and back.** Eight tide doors stand around the village in Living Earth, one for each call. Walking near one says what is asked, and who in your shared world is already in there. Entering goes straight into the call; leaving puts you back at the same door. The Journal lists all eight, and today's small tasks, with "Show the way", and the Map can take you to them. Positions and rules: `app/src/worlds/skysea/tide-doors.ts`.

**Today.** Three small tasks a day (`days.ts`), the same for everyone on the same date, and a fourth, riding beside another traveller, while someone is here. No streaks, and missing a day costs nothing.

**Together.** Three ways to have company, all the same to the game (`company.ts`):
- *Alone.* Every call can be finished alone.
- *Two tabs* of one browser: menu → Share with another tab. Nothing leaves the browser.
- *A shared world* (Lemuria Live): everyone in it who comes through a door, up to 24, with the same chat and voice. This is closed until Lemuria Live is opened ([live.md](../live.md)).

Steps done are sent as the tail of the place name (`skysea:bell:3`: the call, and a bit for each task). Joining two players' bits is all the sharing there is, so order, delay and repeats do not matter, and the server needs no change. The server trusts it no more than any other place name, which is one reason calls give nothing.

In a shared world the stag gallops at 9.5 m/s instead of 12.8, because the server pulls back anyone faster than 10. The nearest seven travellers are drawn.

## Controls
| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Move, look | WASD or arrows, mouse | Left side, right side | Sticks |
| Run or gallop, leap | Shift, Space | Run, Leap | Right trigger, A |
| Use, mount, get off | E | The button that appears | X |
| Call the stag, rest | Q, R | Call, Rest | D-pad up, View |
| Change view, menu | V, P | menu button | Y, Menu |
| After a call: back to Lemuria, next call | Enter, N | The buttons that appear | – |

## Build and check
- `npm run build:skysea` writes the whole game as one HTML file in `app/dist-skysea/` (ignored by git).
- `npm run check:skysea` plays it from Start to the ending without ever being moved to a place, then checks 390 px and phone landscape with touch.
- `npm run check:skysea-calls` (after `npm run build`) walks to a door in Living Earth, answers all eight calls with key presses, comes back out, shares a call between two tabs, and checks 390 px.
- `node scripts/live/skysea-live-check.mjs` does it with two signed-in people on the disposable backend.
- `app/tests/skysea-calls.test.ts` covers the calls, what is shared, the doors and the messages. `app/tests/skysea.test.ts` covers the plan, tide, ground, ramp, gait and save.
- Progress is kept on the device only (`lemuria:skysea:v1`). It is not joined to the Playground account.

The prompts it was made from are in [PROMPTS.md](PROMPTS.md).
