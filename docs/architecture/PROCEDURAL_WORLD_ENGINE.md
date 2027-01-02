# Native environment integration

The Vite React application uses Three.js, React Three Fiber for Living Earth and the existing Three scenes for Skysea and Lyra. Walkers use fixed slices, terrain heights and collision proxies. The kit also uses navigation meshes. The game targets desktop and mobile browsers and has a separate XR profile. Vercel serves app/dist with Spatial rewrites. No deployment changes.

The asset build generates GLBs and KTX2 arrays, imports pinned Spatial deliveries and bakes room light. Keep editable sources and Blender work under existing asset policy. Preserve placement IDs and the proposal boundary. Local coordinates come from build-living-earth.mjs. No claim of surveyed acreage or acquired land.

- scatter.ts expands rotated pads once per tile, including their broad-phase radius. Authored gardens retain their own placement path.
- spacing.ts indexes footprint bounds. A narrow circle test preserves the original acceptance order for coral and Lyra posts. Avoid deriving gameplay positions from view distance.
- nature/succession.ts reads quantised crop, weed, growth and soil state. Farm batches the visual understory with existing species. Growth never creates new gameplay items. Plot updates still use the existing personal or shared paths. Playground owns verified actions.
- Daylight estimates one local direct-light multiplier from the broad cloud layer. This is not a per-pixel cloud shadow map. Water uses the original depth attribute and shared clock. Displacement does not change ground contact, fish, wading or authoritative state.
- On loopback only, append ?film=1&off=swell,cloud-shade,succession to /worlds/living-earth or pass --off to render-check.mjs. Low detail omits physical sky. Revert the environment commit to restore all prior visuals and spacing. The consolidation commit can be reviewed independently. No schema changes.

## Build and reproduce

From app/ with Node 22+, Python with numpy and Pillow and network access for pinned sources, run

```sh
npm ci
npm install --no-save vitest@2.1.9 playwright@1.51.1
npx playwright install chromium
npm run assets
npm run typecheck
npm test -- --minWorkers=1 --maxWorkers=1
npm run build
node scripts/spacing-benchmark.mjs
node scripts/render-check.mjs --shots water --detail rich --size 1280x720
```

Fetch the L84 base d0dc54f for the benchmark. Use the same render command with --dist and --out pointing to a separate baseline build and evidence folder. Follow .github/workflows/live.yml for disposable auth, the pinned Playground migration checkout and scripts/live/skysea-live-check.mjs. Never run fixtures against production.

The lockfile resolves Three 0.176.0, React 18.3.1, Fiber 8.18.0, Vite 5.4.10 and Supabase JS 2.49.5. Keep the lockfile when installing browser test tools. For Chromium on the system, set LEMURIA_CHROMIUM to its executable path. Run node scripts/check-pond.mjs to verify WebGL2 linkage of the four pond variants. The film report lists same-origin HTTP errors and transfer sizes for the current page. A timed sample covers twelve draws and the p95 is the maximum of that short window.
