# Lemuria physical detail standard — L79-01
Version 1.0 · Founder-directed production language · Applies to new work and additive passes on current assets. This is an art-direction and engineering contract, not release acceptance, construction documentation, medical evidence or site approval.

## Source and ownership
Preserve original design IDs, provenance, silhouette, approved material palette, transforms, collision, walk mesh, doors, seat/portal anchors, existing menu, gameplay, authentication and save contracts. No parallel renderer, automatic deployment, public private-source uploads or new service. Paul retains integration authority; coordinate one active lane/PR. Use recorded/proposed/fictional/unplaced tags; White Buffalo remains distinct and held. Dimensions below are virtual production targets, never surveyed or engineered construction dimensions.
- Worlds baseline cbe6fa82500685bbbad7f4c130da996db8c0cc83; W12 integrated, Dream/Lyra retain identities (docs/tasks/done/W12.md). L70–L78 rendering, avatar, landscape and campaign work is ongoing, not replaced.
- Existing render library: app/src/worlds/living-earth/render/{library,wear,ground,profiles,rooms,cascades,foliage}.ts and surface-maps.mjs; shared texture arrays, directional grain, weathering, glass, shadows, contact and stored room light. Reuse before adding new shaders.
- Existing temple: app/scripts/assets/resonance/campus.mjs and resonance-temple-generator.mjs. Preserve L71-01 masterwork; do not conflate it with the missing L71 archives or White Buffalo.
- Spatial baseline 1811c890a2b060c198f429af7a62e6778b28fab0: production/bmtk/materials.py, stages/qa_materials.py, archgen/blender, L61 material schedules and L72-06 textures. Reconcile source-owner materials; not all original binaries recovered.
- Tools-skills 45a2d95ed45a9efeb469b165dedd9a770047be2d: workflows/photorealistic-worlds-and-environments.md, world-building-3d-assets-and-characters.md. Existing Blender/Three/glTF pipeline preferred; no install, hosted image model or engine migration required.
- Coordination #33: L74-05 #8080352657; L78-01 #8094142902; L78-08 #8094291629; L78-09 #8094333406; L78-07B #8094539733 (PR39 reconciled; avoid overlapping native gameplay edits). Graphics owner reviews any changes to shared render library.

## Required production record (20 fields)
Every asset or environment has a stable ID and the companion JSON schema. Record units and evidence; state "not applicable" with reason instead of guessing.
1. Physical dimensions in metres, proportions, tolerance and scale reference.
2. Construction: layers, assembly sequence, fastening, joints, support; mark speculative.
3. Primary/secondary materials: named PBR channels, origin/license and physical role.
4. Microstructure: grain direction, fiber/pore frequency, physical relief amplitude.
5. Edge treatment: bevel radius/chamfer depth and whether geometry or normal.
6. Roughness [0,1] in linear data, measured or explicitly art-directed.
7. Reflection: dielectric vs metallic, probe/planar behavior, Fresnel and limits.
8. Transmission/SSS: thickness and IOR when used; otherwise explicit absence.
9. Imperfections: measured scale/distribution, no random noisy grime everywhere.
10. Weathering: exposure, orientation, water paths, UV, use; no fake structural damage.
11. Contact: floor/adjacent seams, support, collision, no floating or penetration except documented tolerance.
12. Lighting: actual source size/position, environment, exposure, tone mapping.
13. Shadows: cast/receive, contact, softness and bias; compare fixed light.
14. Weight/deformation: intended mass vs simulated mass, stiffness, compression, rest pose.
15. Interaction: reach, affordance, animation, audio, collision and state transitions.
16. Environmental movement: wind/water/cloth/plant amplitude, frequency and static fallback.
17. Viewing distance in metres; nearest expected player distance and transition bands.
18. Optics: FOV or focal length and sensor, camera transform, exposure and capture resolution.
19. Texture density: physical tile size, pixels/metre at each LOD, channel color space and mip behavior.
20. Runtime budgets: triangles, draw calls, memory, shader samples, frame-time p50/p95, streaming, device class.

## Three scales and measurable execution
- MACRO (typically 4–100+ m, asset-specific): silhouettes, roof pitch, building hierarchy, actual terrain-relative placement, readable entrances and circulation. Author mesh and scene layout; compare silhouettes, bounds, paths. Do not relocate existing buildings without authority.
- MESO (typically 0.7–8 m): structural joints, flashing, tile overlap, frames/reveals, upholstery seams, carvings and hardware. Use geometry when silhouette, shadow or contact changes; use normal/height for small relief. Maintain architectural and gameplay clearances.
- MICRO (typically 0.2–2 m): pores, grains, fibers, scratches, small roughness variations. Use existing shared material maps at real-world scale. Albedo is sRGB; metallic/roughness/normal/height/AO data linear; no baked directional shadow in albedo. Fade detail with mip/distance; never require individual fiber geometry. For translucent assets document thickness and fallback.
- Every priority asset gets all three records, not necessarily new geometry at all distances. Missing layers must be marked pending, not passed. A cinematic still is not a runtime asset.

## Virtual material targets (starting ranges, approve per original asset)
| Surface | Meso geometry | Micro and PBR | Runtime |
|---|---|---|---|
| Limestone / travertine | 2–5 mm chamfer; 4–10 mm joints; blocks follow original coursing | pores 0.5–4 mm, roughness 0.55–0.85, dielectric | existing ashlar layer; shared batches |
| Lime plaster / rammed earth | 3–8 mm corner radius, 50–150 mm lift courses where appropriate | aggregate 0.3–3 mm, roughness 0.75–0.95 | plaster library; no added draw per course |
| Cedar / oak | visible grain direction; 2–4 mm edge easing, 2–5 mm board joints | pores 0.1–1 mm, roughness 0.35–0.75 depending finish | timber/boards atlas; align long grain |
| Roof tile | 250–450 mm length, 60–100 mm overlap as concept target; verify original tile type | 0.5–2 mm pitting, roughness 0.65–0.9 | near geometry, far tiled normal; retain pitch and drainage |
| Glazing | 6–12 mm pane as visual target, actual frame/reveal geometry | dielectric Fresnel, IOR ~1.5 if supported, roughness 0.04–0.18 | existing glassLook; fallback, not full ray-traced transmission |
| Wool / linen | seam and edge, 3–6 mm piping/recess, contact shape | thread scale 0.3–1.5 mm target; roughness 0.8–1; no metal | cloth maps; current tile pattern coarser than individual fibers; document limitation |
| Bronze / copper instrument | wall thickness, rounded lip and mounting joints from existing design | roughness 0.3–0.65, metalness near 1 only for bare metal; oxidized regions dielectric | existing metal or bronze shader; don't alter acoustic/quest logic |
| Native vegetation / soil | branching, canopy height, rooted trunks, slope/water relation | leaf veining, bark fissures, soil 0.5–10 mm grains; species and rights verified | instance, LOD, wind/reduced motion; preserve terrain and route |
| Water | shoreline depth and contact, no float edges | Fresnel, ripple wavelength/flow; roughness 0.03–0.2, transmission approximate | existing reflection quality tiers; no new per-pool renderer |
| Human / celestial avatar | preserve body rig, foot contact, joint flex, cloth cut | pores/skin tone variation, nonmetal, roughness 0.35–0.65 as target; SSS only if supported | existing motion kit, no new engine or identity change |
| Portal | preserve opening size and collision; layered rim structure | emissive non-clipping core, controlled reflected light; no unavoidable flicker | existing portal shader/LOD, reduced-motion fallback |

## Profiles and performance
Current Living Earth profile source: mobile/XR maps off; desktop 512, ultra 1024, cinematic 2048 (hero maps optional); DPR caps 1/1/1.25/2/4 respectively. Masterworks uses its own existing 512 cloth library on capable devices. Do not pretend all profiles apply globally or force cinematic during play. Proposal for owner review: modern desktop 60 fps target (p95 <= 20 ms), mobile 30 fps target (p95 <= 40 ms) on declared hardware, physical XR separately at device refresh. Measure 60 seconds of same route, cold/warm load, resolution, GPU, CPU, memory, p50/p95 and actual draws/triangles. Candidate per-object budgets in schema; reject unexpected draw calls or loss of mobile fallback. If p95 regresses >5% at matched quality, investigate before approval; not an official M01–M12 threshold.

## Build and evidence protocol
1. Pin exact repo/asset source and baseline hashes. Keep old geometry, transforms, collision and interaction for regression. Change one asset family in additive branch; no unauthorized merge or deploy.
2. Author actual mesh/material changes using existing generator; use current Quanta rule for pictures and existing exception for baked GLB PBR maps. Never commit binary duplicates. Record licenses.
3. Validate schema, finite normals/vertices, dimensions, bounds, indices, triangle counts, no new draw groups, collision/anchor parity; run original generator/build and native runtime regression.
4. A/B capture same exact camera pose, FOV, resolution, DPR, hour, season, exposure, render profile and scene state; use unedited output. Include close/medium/far views and device traces; record SHA256, compare image and performance, label software vs physical. Capture locally/private unless existing evidence approval allows public artifacts.
5. Acceptance: source checks, asset build, actual before/after runtime comparison, human review, interaction/phone tests and Paul signoff. No passing gate on mock or generated concept only.

## First applied asset
See resonance-meditation-cushion.json; actual existing generator now builds a closed rounded seat profile with recessed seam. No scene relocation, new material name, texture, light, draw group or gameplay code. Existing cloth array reused; dynamic weight/deformation and fine-fiber pass remain unimplemented. Run `node --test scripts/assets/resonance/cushion-detail.test.mjs` and `node scripts/physical-detail-check.mjs` from app; after native assets/build, add `--browser` for matched runtime shots. Candidate is not accepted until actual outputs and performance reviewed.
