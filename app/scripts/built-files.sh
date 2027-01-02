#!/bin/sh
# Files that production needs and that the build makes or fetches (run from app/ after npm run assets, by vercel-build.sh and by
# every test run on GitHub). Without them a page would get the HTML shell in place of a model, so the build says which one is missing.
set -u
missing=0
need() { test -s "../assets/export/$1" || { echo "MISSING ../assets/export/$1"; missing=1; }; }
need assets/avatars/lemurian-linen-feminine.glb
need assets/avatars/lemurian-linen-masculine.glb
# The game kits (brief 161): mocap clips, animals and sounds are built from pinned, hash-checked CC0/free sources by
# build-all.mjs above and are not in git. Without them the walker, villagers and sound 404 in production, so fail instead.
need assets/motion/masculine-kick.glb
need assets/motion/feminine-block.glb
# The movement library: the first steps of a man and a woman, and one move of each source.
for f in core-m.moves core-f.moves moves.json m-sit.move climb-ladder.move animals/horse-walk.glb; do need "assets/moves/$f"; done
# Lemuria's people: the villagers and ten of the bodies anyone can wear.
for who in wren hazel iris coral willow alder rowan jasper reed sol; do need "assets/people/$who.glb"; need "assets/people/$who-far.glb"; done
# The six teachers who walk the Sanctuary (committed, not built).
for who in jesus buddha krishna laotzu moses mary; do need "assets/teachers/$who.glb"; need "assets/teachers/$who-far.glb"; done
need assets/life/cow.glb
# The Sanctuary city: its surfaces and leaves, and the eagle that waits at one of its doors.
for f in stone stone-relief paving paving-relief grass grass-relief bark bark-relief leaves leaves-small clouds; do need "worlds/city/$f.webp"; done
need assets/beasts/eagle.glb
need assets/sound/steps-grass.ogg
# The colours of the two stock people: served from here, so that a visitor does not depend on GitHub.
need assets/avatars/masks/aarav-body.png
# Their bodies, packed for a quick start on a phone.
need assets/avatars/aarav.glbz
need assets/avatars/ananya.glbz
# The Black Mountain map loads this estate from production (L65): without it the twin gets a 404 with no CORS header.
need worlds/estates/estate-oak-sanctuary-lod1.glb
# The masterworks page needs its models; they are fetched at a pinned commit, not committed here.
need worlds/masterworks/temple-of-sound.glb
need worlds/masterworks/temple-of-resonance.glb
need worlds/masterworks/temple-of-resonance-lod1.glb
need surfaces/relief-1024-a.ktx2
need surfaces/relief-1024-b.ktx2
# The game menu's pictures and the village paving come from the map's repository at a pinned commit.
need menu/start.webp
# Lyra's city, from the same repository (lyra.json).
need menu/lyra.webp
need menu/infinite-dream.webp
need worlds/lyra/city.glb
need worlds/lyra/manifest.json
need worlds/earth-kit/paving/stone.webp
# Stored room light: Living Earth asks for it for every walk-in building it places. The estates are not placed there and have none.
need worlds/residences/residence-01-oak-court.light
need worlds/resort/resort-retreat-lodge.light
# The Celestial Kingdom and The Lost Star Calendar: finished models, committed here. Without these the build would leave the worlds out.
need worlds/celestial/materials.glb
need worlds/star-calendar/collision.glb
# The Temple of Resonance on the land (import-resonance.mjs).
need worlds/resonance/grand-temple.glb
need worlds/resonance/grand-temple-lod1.glb
# The Temple of Resonance campus is fetched at a pinned commit; Living Earth places it.
need worlds/resonance/l72-06-earth-chamber.glb
need worlds/resonance/l72-06-earth-chamber.light
test "$missing" = 0 && echo 'Every file that production needs is there'
