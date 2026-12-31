# Play together • progress for Paul

Work in progress. Real sites stay closed. No deployment or hosted SQL.
Start in app with npm ci. The local four-window command is the next checkpoint.

## Checkpoints on worlds/multiplayer

- [x] 0 • Sanctuary b6d6637, campaign multiplayer changes and contracts (commit “Combine Sanctuary bodies with campaign live controls and define room contracts”). Baseline verification continues below.
- [ ] 1 • Four local players
- [ ] 2 • Room and connection
- [ ] 3 • Bodies and movement
- [ ] 4 • Talking and consent
- [ ] 5 • Groups and places
- [ ] 6 • Shared things
- [ ] 7 • Cooperative missions
- [ ] 8 • Persistence
- [ ] 9 • Crowds and squares
- [ ] 10 • Safety
- [ ] 11 • Menu, phone and accessibility
- [ ] 12 • Optional larger voice
- [ ] 13 • Evidence and handover

## Baseline and decisions

The base reports 11 city images and two animal files in the binary check. Leave them alone.
The first local run without generated assets failed in live-multiplayer, library and places.
After generating Living Earth, the combined live suite passes 27 tests. Full checks pending.
Use camera world coordinates for a rig. Hide only the body at the eye, retaining the name.
Keep the pinned Playground revision. Skysea's proposed scene normalization is not assumed.
Outside multiplayer, live tests and design notes, live.yml adds only this branch to push checks.
No world edits. No phone, second home or microphone tested.
