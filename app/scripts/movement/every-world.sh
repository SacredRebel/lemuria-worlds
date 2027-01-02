# every-world.sh <world> <check|film|cost> : one world of the table in docs/MOVEMENT.md, walked through on a PC and on a phone.
#   check: three ways of moving, walk, sprint, jump, crouch, two activities, a reload; fails when something is not right
#   film:  the shared movement and the world's own first walk side by side, PC and phone
#   cost:  a frame before (DIST_BEFORE, the game as it was) and after
# It needs dist (npm run build), playwright and, for the map, MAP=<black-mountain-spatial>.
W=$1; DO=$2; export WORLD=$W DO SCRIPT=scripts/movement/every-world.scene.js EVERY=12 CROP= LIMIT=2300; bad=0
case $W in
sanctuary) at="/sanctuary";; sanctuary-village) at="/sanctuary/village";; living-earth) at="/worlds/living-earth";; skysea) at="/worlds/skysea"; export ACTS=meditate,formal_bow;;
celestial) at="/worlds/celestial-kingdom"; export PUT="__game.body.put({x:-29,y:0,z:223},2.88);__game.S.yaw=2.88"; export ACTS=meditate,formal_bow;; star-calendar) at="/worlds/star-calendar";;
lyra) at="/worlds/lyra";; infinite-dream) at="/worlds/infinite-dream"; export ACTS=meditate,formal_bow;; gallery) at="/worlds?world=living-gardens";;
masterworks) at="/worlds/masterworks?space=water-garden"; export BEHIND=1;; sacred) at="/worlds/sacred?building=octave-hearth-house"; export BEHIND=2;; residences) at="/worlds/residences/residence-01-oak-court"; export BEHIND=2;;
village) at="/worlds/village?building=farm-stand"; export BEHIND=2;; estates) at="/worlds/estates?estate=aqua-sanctuary"; export BEHIND=2;; resort) at="/worlds/resort?building=arrival-house"; export BEHIND=2;; drawn) at="/worlds/drawn?building=l-arrival-visitor"; export BEHIND=2;;
future-earth) at="/worlds/future-earth?region=europe";; black-mountain) at="/twin/?walk=1"; : "${MAP:?the map}"; export MAP;;
*) echo "no such world: $W"; exit 2;; esac
# The map and Lyra draw slowest of all without a graphics card: they get longer.
case $W in black-mountain|lyra) export LIMIT=4000;; esac
[ "$W" = black-mountain ] || unset MAP
# The first walk of these worlds knew no jump (one only showed the move and stayed on the ground): there is none to look for.
case $W in sanctuary-village|gallery|masterworks|sacred|residences|village|estates|resort|drawn|future-earth) export NOJUMP=1;; esac
run(){ timeout $((LIMIT + 100)) node scripts/movement/film.mjs "$@" 2>&1 | tee "test-results/movement/$1.log"; }
mkdir -p test-results/movement
case $DO in
check) SIZE=800x500 CELL=200 COLS=12 run "$W-pc" "$at"; THUMB=1 SIZE= CELL=130 COLS=16 WAYS=normal,made ACTS=meditate run "$W-phone" "$at"
  for s in pc phone; do grep -q "WORLD OK" "test-results/movement/$W-$s.log" || bad=1; done;;
film) export EVERY=4 KEEP=1 CELL=60
  for s in pc phone; do [ $s = phone ] && export THUMB=1 SIZE= || export SIZE=720x480; WAY=normal run "$W-$s-chosen" "$at" & WAY=made run "$W-$s-free" "$at" & wait; rm -f test-results/movement/$W-$s-chosen.jpg test-results/movement/$W-$s-free.jpg; LABELS="Shared movement,As it was made" python3 scripts/movement/pair.py "$W-$s" "" || bad=1; done;;
cost) export SIZE=640x400 EVERY=100000; for n in 1 2 3; do BUILD=before DIST=$DIST_BEFORE MAP=${MAP_BEFORE:-$MAP} run "$W-before-$n" "$at"; BUILD=after run "$W-after-$n" "$at"; done; grep -h " COST " test-results/movement/$W-*.log;;
esac
for j in test-results/movement/*.jpg; do [ -f "$j" ] && echo "PICTURE $(basename "$j") $(base64 -w0 "$j")"; done; exit $bad
