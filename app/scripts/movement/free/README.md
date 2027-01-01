# How the free set was made

The moves in `assets/source/moves-free-2026-12-29` are finished files. These scripts made them and are kept so that a move can be made again or a new one added. Nothing here runs in the build, the tests or the game.

The idea: take a free recording, or poses set by hand, and let NVIDIA's MotionBricks fill in the movement between two poses. It runs on an ordinary processor, about eight generations a second, without a paid service.

`LAB` is a folder on the computer that does the work. In it:

- `soma_fp32.onnx`, `motionbricks/` and `somaskel.npz`: the model, the code and the skeleton of [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) (code Apache 2.0, model NVIDIA Open Model Agreement). The sample motions that come with it are for evaluation only and were never used.
- `cmu/`: Carnegie Mellon's recordings as BVH, from [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap).
- `rocketbox/`: the two bodies the pictures are drawn with.

Steps:

1. `python3 mb.py serve 8931` answers requests for movements (numpy, scipy, onnxruntime).
2. `node cmu.mjs list part parts` cuts every walking and running cycle out of the recordings, `rank.mjs` sorts them by a table of numbers (step, pace, lean, arms, knees). Only those numbers came from the chosen moves, never their poses.
3. `sprint.mjs` leads a cycle through the model to another speed and posture.
4. `calm.mjs` finds the places where the model joined two pieces (the whole body jumps a little within one picture) and spreads the jump over the pictures around it. `smooth.mjs` evens out a stretch, `knee.mjs` lifts the swinging knee.
5. `node make.mjs` makes walk, run, sprint, jumps and climbs, `node acts.mjs` the activities. `look.mjs` draws rows of pictures.
6. `node hands.mjs`, once, after the climbs are made: brings the resting hands onto the edge, because our people are built a little differently from the skeleton the model works with.
7. `node ground.mjs`, once, after the activities are made: the same for the cartwheel, whose hands went into the floor.
8. `node arms.mjs`, once, after step 5: the elbows, wrists and fingers of the walk, run, sprint, jumps and the two free ways of walking. The model knows no fingers; `hand.json` holds the closed hand of Microsoft Rocketbox's own jog (MIT).
