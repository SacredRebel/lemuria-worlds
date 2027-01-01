# Lemuria Live safety migration (draft, applied nowhere)

File: `20270102010000_lemuria_live_safety.sql`. One transaction, after `lemuria_live` and `lemuria_live_skysea_scene`. Nothing dropped, no row changed, the switch not touched. A second run fails at the first `alter` and changes nothing.

## What each part does
1. **Reach.** `live_people.reach` (`friends` default, `everyone`, `quiet`), set by `prefs`, returned as `home.me.reach`. Same rule as `room.ts` `may`: friends always, others only if the person chose `everyone`. So `quiet` still lets friends call and write (in the room it only narrows "ask to join in"). Checked in `say` direct, `call` and nearby-voice `signal` (both directions, because the link exposes both sides). Party voice, answering, calling back and running calls are unchanged. `sync` is unchanged on purpose: the room stores one voice value per person for all viewers, so hiding it per viewer would break friends' voice.
2. **Used message id.** Nothing is recorded. Same id with the same text, scope and receiver answers `{sent:true, repeat:true}`; anything else `{sent:false, repeat:true}`. **This differs from the contract for the honest retry:** the game's `say` re-sends with the same id after a lost answer, and `sent:false` would show "That traveller is not here now" and hide the player's own line. The room can still use `repeat` to not pass a line on twice.
3. **Reports.** `social_reports` (shared) is written as before. A copy goes to the new `live_report_notes`: up to 10 messages the reporter received from that person (chat of the last 10 minutes), name, world title. Deleting either account sets its id to null and keeps a SHA-256 mark of it. `delete_my_account` needs no change. `live_purge` removes notes and `live:` reports older than 180 days.
4. **Unblock.** New table `live_blocked` holds a random `person` id and the name at the time of blocking. `home.blocked` lists only blocks made in Live that still exist. Unblocking removes the shared `social_blocks` row (so also for the rest of Playground).
5. **Scene.** Skysea as before; `lyra:<realm>…` and `infinite-dream:<realm>…` are cut to world and realm. This also affects the movement speed check: changing look or deed no longer counts as travel.
6. **Limits.** 20 new worlds per account in any 24 hours. `live_purge` deletes worlds closed more than 30 days (with everything in them; keepsakes stay).
7. **Names.** Reserved words also plural, accented, with digit or sign look-alikes. One script per name; Chinese, Japanese and Korean characters count as one. Old names stay.

## Run and not run
Run on PGlite 0.3.16 (Postgres in WASM, already on this PC) with a stub `auth` schema: the real identity, social, game-save and Live migrations, then this one. Passed: guard without base or scene, existing rows kept, switch closed, second run refused, scene test, safety test, `undo.sql`, scene test after undo.
Not run: a real Supabase stack, PostgREST, real roles calling through the API, two sessions at once. Older migrations that need `storage` did not load there; Live does not depend on them. The 25-group program `test-local-lemuria-live.mjs` needs Docker and was only read.

## Open points for the owner, worst first
1. The game at `5164611b` does not yet send `reach` to the database. Until Mark's agent adds it, everyone counts as `friends` there: strangers who chose "everyone" in the game are still refused calls, private messages and nearby voice.
2. `test-local-lemuria-live.mjs` will now fail in its chat, voice and call groups: those accounts are not friends yet. It needs `prefs {reach:'everyone'}` for them near the start.
3. Report notes keep other people's words and name for 180 days, also after account deletion. Say so in the privacy text. Nobody is notified of a report; someone must read `live_report_notes`.
4. `live_purge` must be scheduled (every 5 minutes), or nothing above is ever removed.
5. Blocks made before this migration or elsewhere in Playground are not in the list and cannot be lifted in the game.
6. Unblocking two former friends makes them friends again (the friend row was never removed).
7. Names: look-alikes inside one script (a whole name in Cyrillic that reads like Latin) and rare unlisted alphabets get through. World titles are not checked.

`undo.sql` restores the old functions and keeps the new column and tables, unused.
