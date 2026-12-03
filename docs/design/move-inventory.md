# Move inventory: playground-app → lemuria-worlds (input for the one-time move)

**Status: draft inventory, 3 December 2026.**

This is an input for Mark's GPT agent, which does the one-time move (ORGANIZE-PROMPT Step 2). The authoritative list will be `MOVE-LIST.md` on the `archive/lemuria-worlds` branch, which the Platform lane creates during Step 1 of the consolidation brief. Until that branch exists, nothing is moved: the copies on the stacked PRs may not be the newest versions.

This draft exists so the move can start the moment the archive branch lands. It was built from an import graph, not by hand:
- **Source:** `review/lemuria-unified-private-beta` @ `a485d6b` (PR #58, the newest unified candidate).
- **Method:** esbuild metafile.
- **Lemuria entry points:** `WorldPortal`, `ActivityStudio`, `Worlds` (Future Earth and Black Mountain routes), `SanctuaryJourney` and `SevenWorlds`.
- **Platform entry points:** the 35 other pages.

## 1. Routes that move
| Route on playground-app | Entry | Note |
|---|---|---|
| `/worlds/lemurian-sanctuary` | `components/spatial/SanctuaryJourney.tsx` | 3D sanctuary, campaign and gatherings |
| `/worlds/gallery` | `components/spatial/SevenWorlds.tsx` | Seven worlds gallery and Lemuria AR |
| `/world-portal` | `pages/WorldPortal.tsx` | World Portal game screen |
| `/activity-studio` | `pages/ActivityStudio.tsx` | Regeneration learning activities |
| `/worlds/future-earth`, `/worlds/black-mountain` | `pages/Worlds.tsx` | Future Earth explorer; Black Mountain as a **proposal** |
| `/build-future-earth` | `BuildFutureEarth` export inside `pages/WorldBuilder.tsx` | Split it out. The World Builder itself stays in Playground as a tool. |
| `/regenerate` (only on PR #62) | `pages/RegenerativeBridge.tsx` | See section 4 |

## 2. Files used only by Lemuria (56): move as they are
- **`src/pages`:** ActivityStudio, WorldPortal, Worlds.
- **`src/components/spatial`:**
  - ActivityPlayer, CooperativeWorld, FutureEarthExplorer, GameArrival, GameObjective, GardenPlots, GlobalWorldWalk;
  - LemuriaSanctuary, RegenerationStations, RegionLandscape, RichWorldModel;
  - SanctuaryAssetScene, SanctuaryCampaign, SanctuaryCourtyard, SanctuaryJourney, SanctuaryQuickLook;
  - SevenWorlds, SpatialPilotPanel, TerrainImportPanel;
  - WorldAtmosphere, WorldCanvasBoundary, WorldCompositionExport, WorldCraft, WorldDiscovery, WorldNavigationMap, WorldSocialPanel.
- **`src/hooks`:** useAuthorizedWorld, useCooperativeWorld, useSocialWorld, useWorldGamepad.
- **`src/lib/playground`:**
  - cooperative-world, gallery-camera, gallery-route, game-start, garden-challenge, masterplan-links, play-entry;
  - sanctuary-campaign, sanctuary-gathering, sanctuary-movement, sanctuary-tabletop;
  - seven-world-network, seven-worlds, social-world, spatial-read, terrain-grid, world-activities, world-detail.
- **`src/data`:** seven-worlds.v1.json, world-detail.v1.json.
- **`docs/masterplan`:** spatial-concept-graph.v1.json, spatial-web-pilot.v1.json.
- **`public/worlds`** (about 12 MB of GLBs and manifests): lemurian-sanctuary, sanctuary-kit, seven-worlds, detail. These go into Git LFS.
- **`public/assets`:** `avatars/lemuria` and `lemuria` (Lemurian outfits and jewellery, with their `LICENSE.md` and manifest).
- **Tests:** every `tests/*.test.ts` that imports only the files above, for example seven-worlds, sanctuary-*, gallery-*, game-start, garden-challenge, cooperative-world, play-entry, world-activities, world-detail, seven-world-network and spatial-read.

## 3. Files Lemuria uses that Playground also uses (49): do not move
Each one resolves in one of four ways. The **Platform lane** confirms each in its MOVE-LIST.

| Shared file(s) | Resolution in lemuria-worlds |
|---|---|
| `components/ui/*`, `lib/utils.ts`, `ThemeContext`, `ThemeToggle` | Own copy of the shadcn primitives. Lemuria keeps its own look. |
| `PageHeader`, `UniversalHeader`, `MenuDrawer`, `SectionNav`, `RegenerationJourney`, `lib/playground/navigation.ts` | Write a Lemuria-only header with a "Back to Playground" link. Do not copy the platform navigation. |
| `IdentityContext`, `profile-bootstrap`, `client.ts`, `runtime-config.ts`, `flags.ts` | Replace with the **Sign in with Playground** plug client. This repo needs only the public `VITE_` URL and anon key of Playground's project; Paul sets them in Vercel. |
| `useVerifiedProgress`, `ranks`, `field-missions`, missions links | Read through the **missions and contribution** plug. Never duplicate ledger or review logic. |
| `AvatarContext`, `HumanAvatarContext`, `HumanModel`, `Character`, `higher-self`, `avatar-*`, `stock-*`, `useHigherSelf` | The base avatar comes from the Playground passport. Lemuria adds only outfits and jewellery on top. |
| `world-builder`, `world-templates`, `world-asset` | Use the World Builder as a Playground tool. The Black Mountain and Future Earth *templates* move here. |
| `bmr-masterplan.v1.json`, `future-earth-world.v1.json`, `community-planning`, `concept-journey`, `global-world`, `sanctuary`, `useNodes` | Move here and remove from the platform core. Playground keeps only Lemuria's community card. |
| `WorldXR`, `SanctuaryXRStage`, `sanctuary-xr`, `spatial-controls`, `EvolutionPanel` | Parked on `archive/realtime-xr` per the brief. They return after the platform works live. |

## 4. PR #62 (regenerative bridge) split
The branch `feat/regenerative-bridge` @ `4a25472` stays on playground-app for cherry-picking.

**Lemuria worlds lane takes:**
- `regeneration-activities.ts` (restoration, building and community-design activities);
- `bmr-twin.ts` and `BmrTwinPanel.tsx`;
- the seven-world `worldPaths` table;
- the `/regenerate` page;
- the `SevenWorlds ?world=` deep link;
- their tests.

**Platform lane takes** (asked for in playground-app `HANDOFF.md`):
- the generic mission pipeline, `pipeline()`, preparation checks and field packet for all 200 missions (split out of `regenerative-bridge.ts`);
- `land-permissions.ts`;
- `layout-merge.ts` and the `SharedWorldWorkspace` merge-on-conflict;
- `community-systems.ts` and `CommunityDesignReview` (a World Builder tool);
- their tests.
