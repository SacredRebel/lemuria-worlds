# M6: the 78 powers and their movements

The plan for part A. The same list as data is beside this file, [M6-powers.json](M6-powers.json): it becomes `app/src/powers/powers.mjs` when the building starts. Every movement named here was checked by script against the 194 of `arch/M3-all`: all exist. They were matched by what they are, **not yet watched on a body with an effect**. That happens on `/avatar?powers`, and this list is corrected there.

The library's names are the starting menu. The names here are ours, and every power has something peaceful to do. Nothing is aimed at a person or an animal.

## How a power is put together
| Part | Where it comes from |
|---|---|
| **Look** | 8 elements: fire, water, earth, air, lightning, ice, plant, light. Each one is a colour ramp, one small moving texture drawn by code, one kind of particle, one sound family |
| **Shape** | 6: throw, ring, ride, ground (shape the ground), tether, touch. Each one is a piece of geometry with a beginning, a middle and an end |
| **Body** | one movement of the 194, held at its fullest moment while you aim, and finished when you let go |
| **Rules** | reach, how long, rest, what it can touch, how it is learned |

The 78 use 41 of the 48 possible pairs of look and shape. A new power is one line of data.

**Hold, aim, let go**, the same everywhere: hold the button (mouse, thumb, controller) and the body goes to the ready pose; look where you want it; let go. Things that last (carrying a stone, a ball of water) last while you hold. Four favourites lie round the thumb, the rest is in the satchel.

**Energy** is one quiet glow round hands and feet. Numbers exist only inside the rules file. A breath pattern (13 of them) refills it fastest, sitting still slowly, walking hardly at all. When it is low the glow goes out and the power ends softly: a carried stone sinks to the ground, a walker on water is let down where they can swim or stand.

**One file decides**, `rules.mjs`, pure and tested: is it learned, is there enough energy, is it in reach and in sight, has it rested, is the thing free, may this be done here (world, place, setting). It gets a plain request and gives a plain answer with a reason, so a server can ask the same file later. It never looks at the clock or at chance by itself: both are given to it.

**At most three effects at once**, the nearest in full, others as a simple glow. No full screen light passes. "Fewer flashes" and calm mode use the slow version of each look: no flicker, no shake, half the particles.

## The 16 that are finished first

| Power | In the list | Body | First place where it is really used |
|---|---|---|---|
| Fire: light | Kindle | `magic_1h_forward` | Lamps on the path at Black Mountain, forge at the Makers’ Barn, the dragon egg |
| Water: move | Lift water | `tai-wild-horse` | Watering the tree you planted, filling a pond |
| Earth: raise and dig | Raise and dig | `magic_1h_upward` | The changeable ground, everywhere it is allowed |
| Air: great leap | Wind ride, Mill and seed, Great leap | `ninja-land`, `plant-row`, `ninja-land` | The windmill and the seed field; between the isles of the Aerie |
| Ice: bridge | Ice bridge | `tai-single-whip` | Skysea, from reef to reef |
| Plant: grow | Grow | `qi-heaven-earth` | Living Earth’s garden; the lily hills |
| Water walk | Water walk | `tai-opening` | The lake at Black Mountain; beside the stag |
| Levitation | Levitation | `meditate` | The Sanctuary’s practice place; the monastery |
| Telekinesis | Telekinesis | `magic_idle` | The stone beside your tree; the fallen crystals in Arcturus |
| Shared lifting | Shared lifting | `qi-hold-sky` | The barn’s beams; Lyra’s quarry |
| Thought speech | Thought speech | `thankful` | Animals, the old oak, the mushrooms of the Dream |
| Waypoint journey | Waypoint journey | `summon_spell` | Shrines in every world |
| Short blink | Short blink | `ninja-vanish` | The palace without doors in the Dream |
| Spirit walk | Spirit walk | `meditate` | Before a puzzle, to look ahead; the Dream’s temple |
| Spirit sight | Spirit sight | `qi-wise-owl` | Carvings and paths in every world |
| Healing flow | Healing flow | `magic_heal` | The quiet spring; Esh’s crater |

"Earth: raise and dig" has two bodies: with a shovel in the hands it is `dig` (and `dig-slow` for the deep part), with bare hands `magic_1h_upward`.

## All 78
Reach in metres, then how long it lasts and how long it rests, in seconds. These are first values, to be tuned by hand on the page. ◆ one of the 16. Body: **bold** fits, *slanted* comes near, struck through means a stand-in until there is a movement of its own.

### Elements: 8 with 5 uses each
| Power | Look, shape | Body | What it does | Reach, lasts, rests | Learned |
|---|---|---|---|---|---|
| Ember throw | fire, throw | **`fireball`** | A small ember flies in a curve and wakes a lamp or a fire bowl that is too far to reach | 14, 1, 1 | Fire mountain: light the seven bowls on the way up |
| Warm ring | fire, ring | **`tai-white-crane`** | Warmth stands round you: rain dries, snow melts, shy animals lie down in it | 4, 12, 6 | Fire mountain: shelter a flame through the rain |
| Ember leap | fire, ride | *`jump-spin-kick`* | One hop on a puff of warm air, twice as high as a jump | 6, 1, 3 | Fire mountain: the broken stairs |
| ◆ Kindle | fire, touch | **`magic_1h_forward`** | Lights lamps, forges and hearths, and warms the dragon egg | 5, 2, 1 | First element: light the way for a village at dusk |
| Feed the wind | fire, tether | **`tai-push-hands`** | Your warmth rides on a friend's wind, and balloons and kites rise | 10, 6, 6 | With a friend: raise the lantern kites |
| Water ribbon | water, throw | **`tai-cloud-hands`** | A ribbon of water runs out and back: rings a far bell, turns a wheel, washes a carving clean | 10, 1.5, 1 | Floating rivers: wake the water wheel |
| Bubble | water, ring | **`qi-hold-sky`** | A bubble round you: walk along the bottom of a pool and stay dry | 2, 15, 8 | Floating rivers: the path under the lake |
| Ride a wave | water, ride | **`yoga-warrior-two`** | A low wave carries you along a river or a shore | 40, 10, 8 | Floating rivers: home before the sun |
| ◆ Lift water | water, tether | **`tai-wild-horse`** | Lift a ball of water, carry it, pour it: fill a pool, water beds and trees, help in the bucket line | 9, 20, 1 | First element: the dry bed behind the spring |
| Change the water | water, touch | **`magic_2h_beam`** | What a friend holds as water becomes mist or ice, as you both wish | 8, 4, 4 | With a friend: the mist garden |
| Stone toss | earth, throw | *`karate-step-punch`* | A loose stone hops up and flies to a target, or into a gap that needs filling | 14, 1, 1 | Root world: skip a stone across the still pond |
| Raise a wall | earth, ground | *`gym-deadlift`* | A low wall grows: a windbreak for seedlings, a bench, a dam for a stream of your own | 6, 3, 4 | Root world: shelter the seedlings |
| Rolling slab | earth, ride | *`kungfu-horse`* | A flat stone slides downhill with you standing on it | 60, 12, 8 | Root world: the long meadow slope |
| ◆ Raise and dig | earth, ground | **`magic_1h_upward`** | A step, a pier, a hole, a path. With the shovel the move is dig, with bare hands this one | 7, 2, 1 | First element: a step for someone who cannot climb |
| Ramp for a friend | earth, ground | *`push`* | You push, the ground leans up, and a friend, a cart or a goat walks over | 8, 20, 6 | With a friend: the cart that is stuck |
| Gust | air, throw | **`tai-brush-knee`** | A push of wind: opens a shutter, sends a paper boat or a sail along, blows leaves off a sign | 12, 1, 1 | Storm islands: send the boat home |
| Whirl | air, ring | **`whirl`** | Leaves, dust and rain turn round you and stay out | 4, 8, 6 | Storm islands: cross the dust court dry |
| ◆ Wind ride | air, ride | **`ninja-land`** or `jumpAir` | A far leap that the wind carries, with a soft landing | 18, 2, 3 | First element: a hat on a roof |
| ◆ Mill and seed | air, throw | **`plant-row`** | Turns windmills and carries a handful of seed across a whole field | 25, 4, 2 | First element: a mill that has stopped |
| Lift a friend | air, tether | **`summon_spell`** | A friend rises gently to a ledge and steps off | 6, 3, 5 | With a friend: the high orchard |
| Chain spark | lightning, throw | *`karate-knife-hand`* | A spark jumps from post to post and rings them in order | 12, 1, 2 | Storm islands: the singing posts |
| Quiet field | lightning, ring | **`qi-bright-eyes`** | Hair and grass stand up; small metal things come to you | 5, 6, 6 | Storm islands: the lost needles |
| Spark step | lightning, ride | *`ninja-vanish`* | A bright straight step along a line of metal or wet stone | 9, 0.5, 3 | Storm islands: from mast to mast |
| Wake a machine | lightning, touch | **`magic_2h_blast`** | Old lifts, lamps and music boxes start once more | 3, 8, 4 | Storm islands: the heart of the storm |
| Spark through water | lightning, tether | **`magic_spell_casting`** | A line of water carries your spark to a far lamp. Nobody stands in it: the power waits until the water is free | 12, 3, 5 | With a friend: the lamp across the river |
| Snow toss | ice, throw | **`throw-ball`** | Soft snowballs for targets, and for friends who laugh | 14, 1, 0.5 | Floating rivers: the winter court |
| Snow house | ice, ring | **`qi-standing-tree`** | A small round house of snow, for a night outside or a tired animal | 3, 60, 20 | Floating rivers: shelter for the otter |
| Frost slide | ice, ride | *`hip_hop_slide`* or `slide` | Frost runs ahead of your feet and you slide on it | 40, 8, 6 | Floating rivers: the frozen bend |
| ◆ Ice bridge | ice, ground | **`tai-single-whip`** | A path of ice grows before your open hand and melts behind you | 16, 25, 5 | Second element: across to the reef |
| Keep the shape | ice, touch | **`magic_idle`** | Water that a friend holds in a shape stays in that shape | 8, 40, 6 | With a friend: a stair of water |
| Vine reach | plant, throw | **`fishing-cast`** | A vine flies out, winds round something and draws it near | 10, 2, 2 | Root world: the basket on the far bank |
| Hedge | plant, ring | **`magic_1h_sweep`** | A round hedge with flowers and no thorns: a quiet room, or a fold for lost lambs | 4, 90, 12 | Root world: a fold for the night |
| Vine swing | plant, ride | **`swing-rope`** | A vine hangs down where you look, and you swing | 12, 4, 2 | Root world: from tree to tree |
| ◆ Grow | plant, ground | **`qi-heaven-earth`** | Vines to climb, flowers, a young tree growing in slow motion | 8, 6, 2 | First element: the seed that would not wake |
| Grow together | plant, tether | **`farm-watering`** | One waters, one calls, and the plant grows twice as far | 8, 8, 4 | With a friend: the leaf bridge |
| Bright moment | light, throw | *`magic_2h_blast`* | One soft burst that wakes light-seeds and sleeping mirrors. In calm mode a slow glow | 10, 1, 4 | Lantern valley: wake the mirrors |
| Circle of light | light, ring | **`casting_spell`** | A drawn circle in which nothing is dark and lost things find the way | 5, 20, 8 | Lantern valley: a place to wait |
| Ride a beam | light, ride | ~~`dive`~~ or `flying-forward` | You go along a beam from mirror to mirror | 30, 3, 6 | Lantern valley: the last tower |
| Bring to light | light, ring | *`qi-draw-bow`* | Light spreads from your hands, and old writing answers it | 12, 6, 3 | Lantern valley: the wall that says nothing |
| Lantern path | light, touch | **`farm-plantseed`** | You set small lights on the ground, one by one, and somebody follows them home | 30, 120, 4 | With a friend: the way home |

### Energy arts: 12
| Power | Look, shape | Body | What it does | Reach, lasts, rests | Learned |
|---|---|---|---|---|---|
| ◆ Water walk | water, ride | **`tai-opening`** or `walk` | Hands sink, the water holds, and you walk or run over it as long as your breath lasts | self, 20, 6 | Move: cross the lake before the bell |
| Wall run | air, ride | **`wall-run`** | Up or along a wall for a few steps, on any wall that is marked for climbing | 8, 1.5, 2 | Bamboo village: the long wall |
| ◆ Great leap | air, ride | **`ninja-land`** | From branch to branch and roof to roof | 12, 1.5, 2 | Move: the leaning pines |
| Quick step | air, ride | *`ninja-roll`* | A very short dash, never through a wall | 4, 0.4, 2 | Bamboo village: the closing doors |
| Leaf self | plant, touch | **`ninja-vanish`** | Where you stood there is only a heap of leaves, and you are three steps away. For hide and seek | 3, 1, 20 | Bamboo village: hide from the children |
| Mirror friends | light, ring | **`magic_spell_casting`** | Two or three light copies do what you do: they stand on plates, carry an end, dance along | 5, 20, 15 | Bamboo village: four bells, one ringer |
| Ball of light | light, tether | **`tai-wild-horse`** | You turn light between your palms until it is a ball, and carry it into the dark | 2, 30, 6 | Lantern valley: down the well |
| Charged hand | lightning, touch | *`push`* | You gather a charge and lay your hand on what needs it | 1.5, 6, 6 | Storm islands: the old gate |
| Folded away | light, touch | **`pick-graceful`** | A thing is folded into a paper leaf and taken along. Three leaves, no more | 2, 0, 2 | Bamboo village: the letter |
| Call a friend | light, touch | **`two_hand_wave`** | Your animal comes from a real direction, one at a time | self, 0, 10 | Earned by trust (animals, prompt 176) |
| Feel what lives | plant, ring | **`kneel`** | A hand on the ground: animals, water and roots show as a direction, not as a place | 40, 8, 8 | Root world: where the spring went |
| Second breath | fire, ring | **`breath-fire`** | For a while everything is easier; afterwards you want to sit down. No shaking picture | self, 20, 60 | Mountain monastery: the thousand steps |

### Spirit and mind: 16
| Power | Look, shape | Body | What it does | Reach, lasts, rests | Learned |
|---|---|---|---|---|---|
| ◆ Levitation | air, ride | *`meditate`* or `levitate-idle` | You breathe calmly and float a hand above the ground, and drift where you look | self, 30, 5 | Mountain monastery: the quiet hall |
| Flight | air, ride | ~~`dive`~~ or `flying-forward` | Free flight, by yourself. The last thing one learns | self, 60, 10 | The end of the path: all eight stages |
| ◆ Telekinesis | light, tether | **`magic_idle`** or `spell-simple-idle` | Look at a loose thing, hold, lift, turn, carry, put down. A pebble flies, a block comes slowly | 12, 30, 0.5 | Mind: the stone circle |
| ◆ Shared lifting | earth, tether | **`qi-hold-sky`** | Too heavy for one: friends, animals or village people stand round it and it rises | 12, 40, 3 | With friends: the fallen lintel |
| ◆ Thought speech | light, tether | ~~`thankful`~~ or `listen` | Hear an animal, a tree or a crystal. Later also friends | 10, 12, 3 | Mind: sit with the old tree |
| Circle of thoughts | light, ring | **`breath-belly`** | All who sit in the ring see the same picture for a moment | 5, 30, 20 | With friends: the evening ring |
| ◆ Waypoint journey | light, ring | **`summon_spell`** | From a shrine that you have woken to another one, also between worlds | 3, 4, 10 | Travel: wake three shrines |
| Come to me | light, tether | ~~`two_hand_wave`~~ | A friend who says yes stands beside you. Today: your animal, or a village person who agreed | self, 4, 30 | Travel: one yes |
| ◆ Short blink | light, ride | **`ninja-vanish`** or `ninjajump-land` | A few metres, only to where you can see and stand | 8, 0.3, 2 | Travel: the rooms without doors |
| Gate making | light, ring | **`qi-draw-bow`** | You draw the air apart and a door of light stands there for a while | 4, 60, 60 | Lyra: the seventh key. Elsewhere: two who hold it together |
| ◆ Spirit walk | light, ride | **`meditate`** | Your body stays sitting; you look ahead as light and pass through closed doors, but touch nothing | 60, 40, 15 | Spirit: the hall of echoes |
| ◆ Spirit sight | light, ring | **`qi-wise-owl`** | Hidden signs, paths and beings become visible for a while | 25, 15, 5 | Spirit: the lantern that burns by day |
| Shared dream | light, tether | **`yoga-corpse`** or `sleeping` | You lie down beside a friend and see their place | 2, 60, 60 | Infinite Dream: an invitation |
| A minute ago | light, ring | *`tai-closing`* | What you did in the last moments happens again beside you, and helps | 10, 20, 20 | Hall of echoes: the two levers |
| ◆ Healing flow | water, touch | **`magic_heal`** | A dried spring, a wilted tree, a tired animal: slowly it comes back | 4, 8, 4 | Care: the spring that stopped |
| Shape | plant, ring | **`whirl`** | For a minute you are a deer, a fox or a bird that you have befriended | self, 60, 20 | Friendship: the animal must know you |

### Combinations: 10, they happen by themselves when two powers meet
| Power | Look, shape | Body | What it does | Reach, lasts, rests | Learned |
|---|---|---|---|---|---|
| Steam | water, ring | **`tai-push-hands`** | A warm cloud: opens a stuck door, hides a surprise, carries a kite | 6, 10, 0 | Happens by itself |
| Mud | earth, ground | *`farm-plantseed`* | Soft ground for bricks and pots, and pigs that are very happy | 4, 30, 0 | Happens by itself |
| Glowing stone | fire, ground | *`mining`* | A stone glows slowly and keeps a place warm all night | 4, 60, 0 | Happens by itself |
| Sun wind | fire, ring | **`whirl`** | Warm wind that lifts balloons and dries the harvest | 10, 10, 0 | Happens by itself |
| Rain song | lightning, ring | **`summon_spell`** | A small cloud, a low roll of thunder, and rain on the fields | 15, 30, 0 | Happens by itself |
| Sand veil | air, ring | **`magic_1h_sweep`** | Dust turns in the light and shows where a draught comes from: a hidden passage | 10, 10, 0 | Happens by itself |
| Glass bridge | light, ground | **`tai-single-whip`** | Sand melts into clear glass that carries you and stays | 12, 300, 0 | Happens by itself |
| Snowfall | ice, ring | **`qi-hold-sky`** | Snow falls, and every landing on it is soft | 12, 40, 0 | Happens by itself |
| Living wall | plant, ground | *`gym-deadlift`* | A wall that grows leaves and closes its own gaps | 6, 300, 0 | Happens by itself |
| Prism | light, throw | **`magic_2h_beam`** | One beam becomes seven, and each finds its own crystal | 20, 15, 0 | Happens by itself |

## Where no movement fits
Four have a stand-in, so nothing is empty:

| Power | What is missing | Until then |
|---|---|---|
| Ride a beam | To lie along a beam and glide | `dive` held flat; the kit has `flying-forward`, which is better but is not one of the 194 |
| Flight | Flying by oneself: rise, glide, bank, brake, stand in the air | `dive` held flat; the kit has `flying-forward`, `glide` and `levitate-idle` |
| Thought speech | One hand at the temple or the ear, the head tilted, listening | `thankful` (hand to the heart); the kit has `listen` without the hand |
| Come to me | Beckoning: come here, with an open hand | `two_hand_wave` |

Seventeen come near. What has to be changed for each, by layering or cutting, not by a new recording:

| Power | Move | What to change |
|---|---|---|
| Ember leap | `jump-spin-kick` | a hop with a turn; the kick has to go |
| Stone toss | `karate-step-punch` | the step fits; an open hand instead of a fist |
| Raise a wall | `gym-deadlift` | the pull upwards fits, the bar is left out |
| Rolling slab | `kungfu-horse` | only the low stance; the arms balance instead of punching |
| Ramp for a friend | `push` | the push is level, the ground comes up in front of it |
| Chain spark | `karate-knife-hand` | the open hand fits; softer |
| Spark step | `ninja-vanish` | only the first half; the landing is the end |
| Frost slide | `hip_hop_slide` | one slide, repeated left and right |
| Bright moment | `magic_2h_blast` | both arms open fast; slower in calm mode |
| Bring to light | `qi-draw-bow` | drawing apart fits; the bow hand opens |
| Quick step | `ninja-roll` | a roll is too much for a door; the first steps of a sprint may be better |
| Charged hand | `push` | one hand instead of two |
| Levitation | `meditate` | sitting is right; for standing and drifting the kit’s `levitate-idle` |
| A minute ago | `tai-closing` | arms sinking and coming together; perhaps played backwards |
| Mud | `farm-plantseed` | kneeling and kneading |
| Glowing stone | `mining` | the arms down, without the pick |
| Living wall | `gym-deadlift` | as Raise a wall |

Two facts for whoever makes new movements: only the four above need one, and a beckoning hand and a listening hand would also serve the villagers, the traders and the animals.

## Movements that carry the path of learning
| Step | Practice from the 194 | First power |
|---|---|---|
| Breathe | the 13 breath patterns | energy itself |
| First element | `qi-hold-sky`, `qi-heaven-earth`, `tai-cloud-hands` | one of the first five: kindle, lift water, raise and dig, mill and seed, grow |
| Move with it | `tai-brush-knee`, `wall-run`, `ninja-land` | wind ride, water walk |
| Protect | `qi-standing-tree`, `tai-white-crane` | one of the rings |
| Combine | `tai-push-hands` with a partner | the first combination |
| Mind | `meditate`, `magic_idle` | telekinesis, then thought speech |
| Travel | `summon_spell`, `ninja-vanish` | waypoint journey, short blink |
| Spirit | `breath-humming`, `meditate` | spirit sight, spirit walk, at the very end flight |

## Tests to write with it
- 78 powers, each with a move that exists in the 194, a known look, a known shape. This runs in both repositories.
- A power that is not learned is refused with a reason, and nothing moves.
- Energy runs out in the middle of a lift: the thing is let go and lands on the ground, not in it.
- A held thing is let go when you leave, open the menu, change the world, or the page is hidden.
- Two hands on one thing: the second is refused, except where it needs several.
- Blink never ends inside a wall, over a drop, in water that has no floor, or behind a closed door.
- In Lyra, the Dream, Skysea and Masterworks a power touches nothing that is not on that world's list of allowed things.
- With the world's one switch off, no power, person or thing of ours is there.

