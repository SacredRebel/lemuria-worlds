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
# Stop here, with its name, when a file that production needs is missing. The tests on GitHub run the same list.
sh scripts/built-files.sh
npm run build
