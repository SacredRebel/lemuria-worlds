# L84 native view checks

Review only. Black Mountain remains a proposal, unsurveyed, not georeferenced, acquired or entitled. No placement or collision data changed. Grand Portal Sanctuary needs its own approved identity and placement. Never substitute the Grand Temple. The two cultural holds remain.

| Camera | Before | After | Before touch | After touch |
|---|---|---|---|---|
| Temple of Resonance | [Desktop](rich-temple-before.png) | [Desktop](rich-temple-after.png) | [390 px](light-temple-before.png) | [390 px](light-temple-after.png) |
| Signature Estate great room | [Desktop](rich-estate-before.png) | [Desktop](rich-estate-after.png) | [390 px](light-estate-before.png) | [390 px](light-estate-after.png) |
| Village farm stand | [Desktop](rich-village-before.png) | [Desktop](rich-village-after.png) | [390 px](light-village-before.png) | [390 px](light-village-after.png) |

## Reproduction

The baseline is f28a752. The candidate incorporates e05e2bc and the camera LOD policy and tests from 18ee309. The physical branch e9b836a and movement branch have separate changes. Review the estate material names and collision handling with those authors before integration.

From app, install the CI tools, run npm run assets and start Vite on 127.0.0.1 port 5184. Run node scripts/l84-check.mjs baseline with the baseline source and the same script, then node scripts/l84-check.mjs after with this revision. Keep both sets of test-results and run node scripts/l84-report.mjs. CHROME selects the Chromium executable. The script uses the localhost film hook, fixed eye, focus, field of view and hour. PROFILE and VIEW select individual reruns. Full scene counters include all passes.

[Frame data](frames.json) records the cameras, draw calls, triangle counts, allocated texture counts and five synchronous tick submission times in ms. settleMs measures time from shot selection through terrain settling and network idle. It excludes initial navigation and first draw. The camera clock is stopped. These short CPU samples can include waiting on the graphics queue. They cannot establish playable frame stability, GPU time or texture memory in bytes.

The desktop and emulated touch runs use Chromium SwiftShader. The baseline requested some far people models and the masterworks list before they were generated. Both revisions request optional estate light files which the current baker excludes. Their fallback is active. Surface arrays and room bakes were reused from the baseline. Rebuild them for a release check. Different streaming states and background build load confound timing comparisons. No speedup or hardware acceptance is inferred.

## Export comparison

| Output | Before | After |
|---|---:|---:|
| Village, all six GLBs | 2,012,948 bytes | 1,605,372 bytes |
| Farm stand near | 2,556 triangles, 9 draws | 2,796 triangles, 9 draws |
| Visitor Centre near | 4,032 triangles, 11 draws | 4,512 triangles, 11 draws |
| Signature Estate near | 8,071,552 bytes, 98 draws | 8,077,424 bytes, 104 draws |
| Temple near | 5,298,376 bytes, 152,966 triangles | 5,528,964 bytes, 151,414 triangles |

Village colour changes from 16 to 4 bytes per vertex. The maximum rounding error is 0.5/255 per linear channel. Positions, normals and UVs retain their precision. The estate separates glaze, porous clay, oxide, leather, dark steel and planks. Brushing remains a scalar roughness approximation. Removing the hidden walk mesh exposes the fireplace and shelves without changing the walk test. The 12 sacred models use the Spatial hashes in temple-district.mjs. The far exports are identical across the source revisions.

## References

The five requested Instagram links could not be independently read. The Spatial L83-02 README summarizes four captions secondhand. No private prompts, unseen video details or third-party assets are attributed to these reels. Water uses the Schlick normal-incidence term for an air interface with index 1.333. Reversed smoothstep edges were reordered in the edited shaders. See [GLSL smoothstep](https://docs.gl/sl4/smoothstep), [Three.js material model](https://threejs.org/docs/pages/MeshStandardMaterial.html) and [glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).

## Checks for integration

From app, run npm run check:l84 and node scripts/l84-exports.mjs with the generated models present. The latter checks all 12 serialized collider sets and records [31 model digests](exports.json). The first [desktop shadow trial](all-casters.json) submitted 1,941,205 triangles and 782 draws across the scene. The final rule submits only sandstone, plaster and roofstone from the near sacred models as shadow casters. For the grand temple that limits each shadow pass to 13,088 potential triangles. Furniture, bronze, glass, plants and carved limestone remain visible and can receive shadows.

The run used the generated assets built in stages. The first combined generation stopped at a stale estate revision. Reimporting it now rebuilds the clean room template and gave byte-identical output to importing from a fresh template. The production file check passed. The 90 targeted Vitest checks covered Lyra, Sky Sea, temple LOD, instrument proximity, seating, the approach walk, the renderer, estate navigation, tide doors and village exports. Those checks do not establish a live two-person journey.

| Native camera | Draws before → after | Submitted triangles before → after |
|---|---:|---:|
| Desktop temple | 642 → 662 | 1,214,213 → 1,233,415 |
| Desktop estate | 259 → 268 | 1,086,024 → 1,069,800 |
| Desktop village | 782 → 751 | 2,132,707 → 2,077,528 |
| Touch temple | 244 → 239 | 343,575 → 320,100 |
| Touch estate | 85 → 89 | 387,593 → 378,821 |
| Touch village | 158 → 155 | 326,833 → 319,287 |
