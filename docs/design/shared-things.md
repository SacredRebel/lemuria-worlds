# Shared things

Register each kind once with the interface in app/src/multiplayer/shared/contract.ts. Import the same pure module in the game, Node tests and room. The game may preview. Only the room commits.

A wish names an existing thing and its last seen revision. Reject unknown fields, kinds, stale revisions and duplicate requests. Resolve the actor from the connection. Supply room position, clock, seeded chance and a distance check that excludes blocked people. Validate both state and wish, then run the rule once. On success validate the result, commit the entire revision before broadcasting, and check visibility for each recipient. On refusal send only the requester a reason. Keep transient holds and consent out of storage. Never restore unfinished trades.

Integration targets for Duet

* Power uses the same rules.mjs with learned abilities and energy from authoritative state. Only self or scenery may be a target.
* Land keys by world and 8 m tile. Validate grid coordinates and a bounded height delta against the land rules.
* Animal state names a rider or nobody. Mount requires proximity and a vacant seat.
* Satchel trade owns both offers in one revision. Changing an offer clears both approvals. Check ownership again on commit.
* Story progress stores completed steps and contributors. Rejoining reads the current step without repeating side effects.
