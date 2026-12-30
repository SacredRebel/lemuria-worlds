# Environment tools

No new runtime packages. Keep the app lockfile and asset manifest pins. See [rights and review commits](THIRD_PARTY_LICENSES.md). The five projects were checked out separately and imported using Godot 4.7.2 stable ed1daf0bf. Reproduce with a fresh checkout at each SHA, run godot --headless --import from its project directory (bin3d for Rapier), examine stderr even on exit zero. Sandboxed socket creation also failed. An import does not exercise a GPU scene.

| Project | Boundary and result | Decision |
|---|---|---|
| GodotOceanWaves | Godot 4.3 Forward+, RenderingDevice compute, Stockham FFT and displacement. Null device during SPIR-V creation | No WebGL2 compute path. Use two analytic gravity waves on the existing pond grid |
| SunshineClouds2 | 4.6 Forward+, compositor and GPU sampling. Import ended without a confirmed rendering test | Keep Daylight's existing depth integration. Approximate cloud shade from the same coarse noise and wind |
| Waterways | Godot editor river plugin and flow textures, terrain addon for demo. Plugin script parse failure | Preserve surveyed-source drainage lines as drainage. No unverified river geometry |
| Spatial Gardener | Godot 4.4 project and editor controls. Logger conflicts with a native class | Use existing Three instances and native metre-based exclusion index |
| Godot Rapier | Rust GDExtension. Missing Linux editor library in bin3d. Asymmetric collision limitations | Keep current fixed-step contacts, navmesh and server validation. Recheck projected steps against solids |

None is a drop-in browser module. Neither engine migration nor bundling another engine was tested or approved. No comparable external frame-time results. Direct integration remains closed pending an equivalent runnable target and asset rights review. Implementations in this branch use original project code and general mathematical methods.
