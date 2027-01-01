#!/bin/sh
# Builds every model, texture, sky, collision mesh and navigation mesh of The Lost Star Calendar.
# sh build.sh WORKDIR     needs: python3.13 with requirements.txt, node 22, `npm ci` or `npm install` in tools/ and in app/. About 10 min on 4 cores.
set -e
H=$(cd "$(dirname "$0")" && pwd); W=$(mkdir -p "$1" && cd "$1" && pwd); PY=${PY:-python3}; APP=$H/../../../app/src/worlds/star-calendar/data; OUT=$H/../../export/worlds/star-calendar
export TEX=$W/ph/tex CARVE=$W/carve FLTEX=$W/fltex CAVE=$W/cave.npz; DATA=$W/data; mkdir -p "$DATA" "$OUT"
cd "$H"
$PY fetch.py "$W"
$PY carve.py "$CARVE" "$TEX"; $PY leafcards.py "$W/ph/mod" "$FLTEX"
$PY worldplan.py "$DATA" "$W/plan.png"; $PY scatter.py "$DATA"
$PY build.py "$OUT" 1; $PY build.py "$OUT" 0
$PY placements.py "$OUT/anchors.json" "$DATA/placements.json"
$PY plants.py "$W/ph/mod" "$OUT/plants.glb"; $PY people.py "$W/rbf" "$OUT/people"
$PY skies.py "$W/ph/hdri" "$OUT/sky"; $PY textures.py "$TEX" "$CARVE" "$FLTEX" "$OUT/tex"
cp "$DATA/scatter.bin" "$OUT/"; cp "$DATA/plan.json" "$DATA/scatter.json" "$DATA/placements.json" "$OUT/anchors.json" "$APP/"
node tools/navmesh.mjs "$OUT" "$DATA"; node tools/ways.mjs "$OUT" "$DATA" "$APP/ways.json"
node compress.mjs "$OUT"
echo "built $OUT"
