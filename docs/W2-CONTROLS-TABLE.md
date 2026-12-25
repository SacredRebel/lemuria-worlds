# W2: how every world walks today, and the plan

Read from the code at e9c9ee8 (22 Dec 2026). Speeds in metres a second, distances in metres. "Forward" says what W does.

## Done on 24 December 2026

Forward goes where the view looks and only the player turns the view, in every world. Measured in Edge (`npm run check:walk`, `check:stop`, `check:ride`):

| Place | Walk / run | After letting go: walk / run | Camera |
|---|---|---|---|
| Living Earth | 4.4 / 7.4 | 0.24 / 0.37 m | as before; horse walk 1.6, trot 4.4, gallop 9.5 |
| Courtyard | 2.2 / 4.6 | 0.05 / 0.3 m | 4.3 back |
| Sanctuary village | 2.2 / 4.6 | 0.05 / 0.3 m | 4 back, your eyes, from above |
| Seven Worlds | 2.2 / 4.6 | 0.04 / 0.25 m | 13.8 or 5.9 back, around the world |
| Future Earth, alone | 2.2 / 4.6 | 0.05 / 0.26 m | 4.3 back |
| Builder walk | 2.2 / 4.6 | 0.08 / 0.33 m | 5.5 back, or from above |

Keys: W A S D or arrows, Shift runs, E uses, C changes the view, drag to look. A tap is one 1 m step. Online rooms keep their steps. What follows is how it was before, and the plan.

## Today

| Place | Forward | Walk / normal / run | Jump | Camera: back, height, side, field of view | Touch | Gamepad | Use |
|---|---|---|---|---|---|---|---|
| Living Earth, outdoors | where the camera looks | 2.2 / 4.4 / 7.4, crouch 1.6 | 6.1 up, gravity 18 (about 1 m; higher if held) | 4.2, 1.58, 0.45, 62; four views | stick, drag to look, buttons, rim runs | full, sprint R2 or L3 | E, "E Compost" |
| Living Earth, indoors | where the camera looks | capped at 4.6 | yes | first person by default, same heading | same | same | E |
| Courtyard (Start Game) | where the camera looks | 2.2 / - / 4.6; a tap is one 1 m step | none | 4.3 (5 on a tall phone), 1.5, 0.42, 52 | four arrows, drag to look | steps on the left stick, no look; A uses | E, no key shown in the button |
| Sanctuary village, as it opens | always north | 2.2 / - / 4.6 | none | fixed, 4.5 to the side, 2.5 to 8 back, 5.8 up, 55 | four arrows, Run | none | buttons only |
| Sanctuary village, "Explore controls" on | where the camera looks | 2.2 / - / 4.6, crouch 0.45 of walk | hop, 0.45 m | 4, eye 2.9, 0, 55; first person | two sticks | move, look, L3 run, A hop | none: E and Q turn the view |
| Residences | always north, though the camera moves round | 2.2 / - / 4.6 | none | picks its own angle by room, up to 10.5 back, 2.4 to 9.6 up, 50 | four arrows | none | none |
| Future Earth | always north | 1 m steps, about 4 a second | none | drag to orbit, 2.6 to 25 | four arrows | steps, A uses | E in the Sanctuary scene only; a button elsewhere |
| Seven Worlds | always north, though the camera stands 35 degrees to the side | 0.5 m steps at the speed the keyboard repeats | none | fixed, 7 and 10, 8 up; near 2.8 and 4.8 | buttons | 1 m steps, A uses | "Interact (E)" |
| Skysea on foot | where the camera looks | 3.3 / - / 6.4 | 5 up, gravity 15 (0.8 m) | first person, 1.62, 64 (74 tall) | floating stick, drag to look, Rest Call Leap Run | full, X uses | "E Ride the stag" |
| Skysea riding | the stag turns toward the view | 4.4, gallop 12.8 | leap 6.6 | 7.4 (4.4 to 13), 2.35, 0.75 | same | same | same |
| Builder walk | always north | 1 m steps, arrow keys only | none | orbit from above, 16, 23, 26, 50 | four buttons | none | none |
| *Black Mountain map* | where the camera looks | 1.6 / 3.6 / 7, crouch 0.8 | 4.9, gravity 15 (0.8 m), double jump | 4.3 (4.8 tall), 1.52, 0.42, 55 | floating stick, drag to look | X crouches, right shoulder uses | E |

## Where the view turns by itself

- Courtyard: 0.65 s into a walk the camera swings round behind the player.
- Residences: the camera changes angle by room, up to 180 degrees.
- Skysea: getting on the stag snaps the view to where the stag faces; while riding, the view follows the stag after 1.6 s without looking.
- Living Earth: "Go to" on the map faces the chosen place. Its doors do not turn the view.

## Keys that clash

- View is V in Living Earth and Skysea, C in the blueprint and on the map. C crouches in Living Earth.
- E turns the view in the Sanctuary village.
- Start opens the journal in Living Earth. The blueprint says map or menu.
- In a shared world Y, N and B belong to chat and voice, and hide Living Earth's guide, note and dance keys.

## One set of numbers

Living Earth's, as they are: 2.2 slow, 4.4 normal, 7.4 run, at most 4.6 inside walls; jump 6.1 with gravity 18; camera 4.2 back, 1.58 up, 0.45 to the side, field of view 62. Kept different on the map: 1.6 / 3.6 / 7, jump 0.8 m, field of view 55. The camera distance is already the same to 10 cm.

## One key table

W A S D and arrows move, Shift runs, Space jumps, E uses, C changes the view, M map, Esc menu. In Living Earth crouch moves from C to Z (as on the map; a tap of Ctrl still works) and slow walk moves from Z to V. A player's own saved keys stay. Comma and full stop turn the view, for people who cannot use a mouse. Gamepad: A jump, X use, Y view, L3 run, Start menu, Select journal.

## Plan, in this order

| # | Place | What changes | What stays |
|---|---|---|---|
| 1 | Living Earth | its numbers and keys move into one shared file it reads from; the key changes above | speeds, camera, everything Mark built |
| 2 | Courtyard | the camera no longer swings by itself; speeds, jump, stick and gamepad look from the shared file | a tap is still one step; free camera button |
| 3 | Sanctuary village | opens with the "Explore controls" walk; E uses | the old fixed view, as a choice on C; ZQSD layout |
| 4 | Residences | a camera behind the player, forward goes where it looks | the cutaway camera, as a choice on C; the guide |
| 5 | Seven Worlds | walks smoothly with the Sanctuary's walker, which already reads the same world files | orbit view, near and far view |
| 6 | Future Earth | the courtyard's walker when alone | online rooms keep their 1 m steps, because the server checks them; only their direction follows the camera |
| 7 | Builder walk | the same walker over the draft | the view from above, on C |
| 8 | Skysea | C also changes the view (V still works); Start and prompt already match | rider, stag, speeds, jump, riding camera, abilities, Q R P |

One prompt part, `E  Open door`, is used by all. The control check is written with step 1 and each place joins it when its step is done.
