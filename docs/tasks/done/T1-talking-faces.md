# T1: talking faces

Branch `duet/T1-talking-faces`, cut from `duet/M2-sanctuary` 4df51e1. Not merged, not published. The task: steps 1 and 2 of `handoffs/2026-12-28-face-animation.md` in SacredRebel/Tools-skills.

## What is there

- **Mouths.** The eight people of The Listening Land move their mouths with the line on the screen, in every talk, for a gift and on the last evening, and stop when it ends. Hands go with the words and rest with them. What stands in brackets, "(They mean it.)", is not spoken. The keepers of the city already did this; they now use the same code.
- **Feelings.** Six: happy, worried, surprised, thoughtful, stern, sad. 142 of the 159 lines of the story have one, and so have the ten keepers and the guide. A line without one is said with the friendly face of before. No word of any text was changed.
- **Limits.** Nothing is worked out beyond the distance at which the detailed face is drawn (13 m, 8 m on Low and on a phone). With little motion chosen the mouth opens less and the brows rest.

## Where

| What | File |
|---|---|
| The six feelings, and one line being said (`Saying`) | `app/src/avatar-pack/moods.ts` |
| The way onto the face: `feeling`, a map of ARKit shape names, eased | `app/src/avatar-pack/body-layer.ts` |
| Which story line feels how | `app/src/worlds/living-earth/tale/feelings.ts` |
| Which keeper's line feels how | `app/src/worlds/city/feelings.ts` |
| From the words on the screen to the person who says them | `app/src/worlds/living-earth/tale/voice.ts` |

To give a new line a feeling, add its name to one of the six lists in `tale/feelings.ts`, or its place in the keeper's row in `city/feelings.ts`. To give a person of another world a talking face: `new Saying()`, `start(text, mood)` with each line, and hand `mouth`, `feeling` and `warmth` of `tick(dt)` to `PersonBody.update`.

The strengths in the handoff were starting values. They were hardly to be seen on these faces, so they were set anew by looking at the people close up. `mouthPress` lifts the corners of these mouths and is no use for worry.

## How it was checked

- `tests/faces.test.ts`: the mouth stops with the words, brackets are silent, nothing beyond close range, calm is calmer, a feeling comes in a third of a second and leaves nothing behind, every named line exists.
- `node scripts/faces-film.mjs earth|city` films a talk frame by frame and prints when the mouth moved and which shapes were up; `COST=90` times it, `DIST=` takes another build.
- Time for a picture, Living Earth on the light setting at phone size (390x844) while Oriel talks, six faces near by, the same spot, on a computer without a graphics card, before and after in turn: 241 and 235 ms before, 240 and 240 ms after, of these 8 ms the game itself both times. This is a simulated phone; it says that nothing got slower, not how fast a phone is.

## Not done

- Listening (a nod, a raised brow) waits until Paul has seen this.
- The villagers of Living Earth move their mouths as before and have no feelings.
- No sound: the mouth follows the letters at an easy pace, so there is no voice to be in time with.
- A real phone was not tried.
