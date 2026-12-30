# Lemuria visual production standard

Use the [material](PBR_MATERIAL_STANDARD.md) and [placement](PROCEDURAL_SCATTERING_STANDARD.md) specifications.
For each applicable row capture a matched comparison in the running game. Record the build, device, camera, time, seed and feature switch. Reject a change that adds cost without its stated improvement. Explain exclusions in review. These are acceptance gates, not reported results.

| Technique | Observable check |
|---|---|
| Procedural Scattering | No synthetic stems in exclusion fixtures or displaced authored plants |
| PBR Textures | Zero missing referenced channels, seams or directional shadows in base colour |
| Procedural Geometry | Repeated parts match source count and dimensions within 1 cm at full detail |
| Photogrammetry | Each scan has rights, hash and scale reference. Compare a metre sample against reference within 2% |
| Physically Based Rendering | Rotate sun through 90 degrees. Highlights track the new direction, metals have no diffuse pigment |
| Volumetric Clouds | More than one depth sample per ray on High. Dense cover transmits less sun than clear sky |
| Volumetric Lighting | Block a window and compare interior beam luminance. It must fall |
| Global Illumination | Occluded rooms receive less sky than outside and nonzero daytime bounce |
| Atmospheric Scattering | Horizon reddens toward sunset. No negative or nonfinite radiance over a full day |
| GPU Instancing | One draw per visible repeated geometry/material batch per pass |
| Hierarchical LOD | Far geometry reduces triangle count and shifts no building entrance |
| Mesh Optimization | Fewer vertices or draws without a silhouette error above two pixels at target distance |
| Terrain Splat Mapping | Weights sum to one within 0.001 across tile edges |
| Triplanar Mapping | Vertical rock grain within 10% of horizontal texel scale |
| Texture Atlasing | No neighbouring layer colour at the smallest mip |
| Virtual Texturing where supported | Track resident pages against declared budget. Zero unresolved visible pages after settling |
| Microgeometry | Close relief survives rotating light, no shimmer on a slow retreat |
| Displacement Mapping | Zero gaps at shared boundaries. Water displacement under 8 cm at the lake |
| Ambient Occlusion | Darker joints without darkening open reference patch by over 5% |
| Contact Shadows | No visible gap above planted feet in a ten-step sequence |
| Subsurface Scattering | Backlight increases leaf transmission compared with opaque control |
| Physically Based Water | Greater grazing reflection and decreasing red transmission with depth. No shoreline edits |
| Biome-Aware Generation | Zero cross-world species leaks over three reference seeds |
| Dynamic Weather | Dry and wet passes use identical geography and coherent sky, surface and foliage response |
| Spatial Audio | Pan reverses after 180 degree turn. Muting stops every emitter |
| World Streaming | No entry into unloaded tiles. Resident tile count returns to budget after round trip |
| Deterministic Generation | Identical sorted transforms after reload for same input and quality |
| Modular Architecture | Disabling an effect preserves saves, colliders and existing routes |
| Environmental Storytelling | Restore a plot, reconnect, identify the changed patch visually. Zero unverified real-world claims |

Require 60 FPS at 1920×1080 on named desktop hardware and steady 30 FPS on named fallback hardware. Report median and p95 frame time, draw calls, peak memory, bytes, join latency and time to control. Software rendering is diagnostic. Require mandatory multiplayer, progression and asset gates and independent review before release.
