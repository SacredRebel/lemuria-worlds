# VR, AR and hands: what works where

How the 3D reaches a headset or a phone's camera, what each device can and cannot do, and how to test on a real one.
Sources were read on 23 December 2026. **Nothing below has been run on a real headset or phone.** The checks use a scripted WebXR runtime in desktop Chromium (`app/scripts/xr-emulator.js`).

## What there is

| Where | VR | AR | Hands |
|---|---|---|---|
| Living Earth, `/worlds/living-earth` | Walk the land and into houses at real size; teleport, snap or smooth turn, optional smooth walking, seated height, vignette. Point at a building for its card | – | Drawn; pinch selects and teleports, pinch and pull sideways turns |
| Land on a table, `/worlds/tabletop` | A model at hand height | On a found surface; pick up a building, two hands or fingers to resize and turn, gold handle to move | Same |
| Sanctuary, Seven Worlds, World Builder draft | Walk and teleport | Model on a surface (not Seven Worlds) | Same as Living Earth |
| Masterworks | Walk | – | Not drawn, and no pinch turn yet: it has its own stage |

One session manager (`shared/spatial/WorldXR.tsx`) serves them all. One unit is one metre; VR uses `local-floor`, so the eye is where the player's eye is.

**Every essential thing works without XR.** The table's list, facts and links work without 3D as well.

## Devices

| Device | Path | Limits | Evidence |
|---|---|---|---|
| Meta Quest 3 / 3S, Quest Browser | VR and see-through AR; hands; controllers | The only browser with a choice of refresh rate and fixed foveation | Browser data [1][2], platform matrix [4] |
| Apple Vision Pro, Safari | VR only. The table opens in VR there | No `immersive-ar`. Input list is empty until a pinch (`transient-pointer`). Hands need a second permission. No controllers | [4] |
| Android XR (Galaxy XR), Chrome | VR, AR, hands | Rate and foveation are left to the device | [3][4][5] |
| Android phone, Chrome with ARCore | AR with touch | No VR | [4] |
| iPhone, iPad | No WebXR in Safari. A still model opens in Apple's viewer (USDZ, made on the device) | No picking or moving parts; buildings are plain blocks | [4] |
| PC headset, Chrome or Edge | VR through the computer's OpenXR runtime | Rate is set in the headset's own software | [4] |

1. MDN browser data, `XRSession.updateTargetFrameRate`: Quest Browser only.
2. MDN browser data, `XRWebGLLayer.fixedFoveation`: Quest Browser only.
3. MDN browser data, `XRHand`: Quest Browser, Chrome 131 and later, Samsung Browser. It does not list Safari; source 4 says visionOS Safari has it. A real device must settle this.
4. threejsresources.com WebXR support matrix, which cites the vendors' own pages.
5. developer.android.com/develop/xr/web.

A web page never talks to OpenXR itself; the browser does. Native visionOS or OpenXR apps are not part of this repository.

## Speed

- Render scale is 0.8 for the open land in a headset and 1 elsewhere. It never goes above the device's own size, so nothing here renders 8K.
- Refresh rate: up to 90 Hz, or 72 Hz for the open land, and only from the device's own list.
- Foveation starts at full. After a steady while it is eased once. If more than 8% of refreshes are missed it goes back to full, then the refresh rate steps down, never under 72.
- Detail: near houses in full and far ones as light models (Living Earth); at most 26 light models on the table.
- **These thresholds are choices, not measurements.** They need a real device.

## Other people

Travellers near you have their body and, in a headset, a name that is drawn in the scene (page text does not show there). Your place, facing and speed are sent as on a screen. Head and hand movements are **not** sent, so others see you walk, not wave your real hand. Online play itself is still switched off (see `live.md`).

## Testing on a real device

1. Open the site on the device. Start with `/worlds/tabletop`, then `/worlds/living-earth` and **Enter VR**.
2. Stay in for at least two minutes. Move, turn, pick something up.
3. Leave, open **What this session measured**, and copy the report. It says itself whether the browser's own WebXR was used; a scripted run cannot pass for a headset. It stays on the device until someone pastes it.
4. Check by eye:

| Check | Pass |
|---|---|
| Size | A door is about 2 m high; the floor is at your feet |
| Frame rate | At least 72 a second, under 5% missed |
| Hands or controllers | They sit where your real ones are |
| Turn | One pull or flick, one turn, about your own head |
| Surface (AR) | The table stays put when you walk round it |
| Comfort | Ten minutes without unease, seated and standing |
| Vision Pro | Look and pinch selects what you looked at |

Pictures the app keeps out: camera images, room meshes, anchors and depth are never requested (`xr-session.ts`).
