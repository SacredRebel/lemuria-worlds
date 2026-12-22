# Skysea

An invented dream world at `/worlds/skysea`: the sea that covered Lemuria went up and became the sky. The player walks and rides a white stag through coral forests while whales pass overhead, and finds twelve things. No fighting, no quests, no map, no rewards. Code: `app/src/worlds/skysea/`.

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

## Controls
| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Move, look | WASD or arrows, mouse | Left side, right side | Sticks |
| Run or gallop, leap | Shift, Space | Run, Leap | Right trigger, A |
| Use, mount, get off | E | The button that appears | X |
| Call the stag, rest | Q, R | Call, Rest | D-pad up, View |
| Change view, menu | V, P | menu button | Y, Menu |

## Build and check
- `npm run build:skysea` writes the whole game as one HTML file in `app/dist-skysea/` (ignored by git).
- `npm run check:skysea` plays it from Start to the ending without ever being moved to a place, then checks 390 px and phone landscape with touch.
- `app/tests/skysea.test.ts` covers the plan, tide, ground, ramp, gait and save.
- Progress is kept on the device only (`lemuria:skysea:v1`). It is not joined to the Playground account.

The prompts it was made from are in [PROMPTS.md](PROMPTS.md).
