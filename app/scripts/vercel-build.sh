#!/bin/sh
# Vercel build for Lemuria Worlds (run from app/ by vercel.json).
# The linen avatars are required: the avatar studio and every world load them, so a deployment
# without them is broken. Fail the build rather than skipping them (the previous command fell
# back silently and production served the HTML shell at /assets/avatars/*.glb).
# build-avatars.mjs runs Python in isolated mode (-I), which ignores user site-packages, so
# `pip install --user` was never visible to it. Use a private virtual environment instead.
set -eu
venv="$PWD/.cache/avatar-python"
if python3 -m venv "$venv"; then
  "$venv/bin/python" -m pip install --quiet --disable-pip-version-check numpy==2.2.6 pillow==11.3.0
else
  # Fallback for images without ensurepip: Vercel's build image provides uv.
  uv venv "$venv"
  uv pip install --quiet --python "$venv/bin/python" numpy==2.2.6 pillow==11.3.0
fi
PYTHON="$venv/bin/python" npm run assets
test -s ../assets/export/assets/avatars/lemurian-linen-feminine.glb
test -s ../assets/export/assets/avatars/lemurian-linen-masculine.glb
# The game kits (brief 161): mocap clips, animals and sounds are built from pinned, hash-checked CC0/free sources by
# build-all.mjs above and are not in git. Without them the walker, villagers and sound 404 in production, so fail instead.
test -s ../assets/export/assets/motion/masculine-kick.glb
test -s ../assets/export/assets/motion/feminine-block.glb
# Lemuria's people: the villagers and ten of the bodies anyone can wear.
for who in wren hazel iris coral willow alder rowan jasper reed sol; do test -s "../assets/export/assets/people/$who.glb"; test -s "../assets/export/assets/people/$who-far.glb"; done
test -s ../assets/export/assets/life/cow.glb
test -s ../assets/export/assets/sound/steps-grass.ogg
# The Black Mountain map loads this estate from production (L65): without it the twin gets a 404 with no CORS header.
test -s ../assets/export/worlds/estates/estate-oak-sanctuary-lod1.glb
# The masterworks page needs its models; they are fetched at a pinned commit, not committed here.
test -s ../assets/export/worlds/masterworks/temple-of-sound.glb
test -s ../assets/export/surfaces/relief-1024-a.ktx2
test -s ../assets/export/surfaces/relief-1024-b.ktx2
test -s ../assets/export/worlds/estates/estate-oak-sanctuary.light
npm run build
