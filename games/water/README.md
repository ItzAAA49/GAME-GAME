# Water

Water is a Japanese browser game prototype about stopping a water pour close to the rim of a vessel.

## Phase 1 — playable foundation

- A centered faucet and vessel share one fixed vertical pouring axis.
- Blind mode first reveals the actual glass vessel for a short memorization countdown, then hides the whole vessel interior as a silhouette.
- In blind mode, the water surface and contained particles are not rendered. The visible stream is confined to the vessel opening; no false splash is shown around the rim.
- Practice mode keeps the glass and water surface visible.
- Pointer / mouse / touch long-press and Space emit water particles. Releasing stops new emission while droplets already in flight continue moving.
- Water uses a fixed 1/120-second step with a lightweight particle solver and spatial-hash neighbor collisions.
- Vessel-wall and bottom collisions keep contained droplets in the glass. Overflow is detected only after the measured particle capacity is exceeded or a drop misses the opening.
- Finish pauses new emission, lets the remaining droplets settle briefly, and then measures the surface.
- Switching away from the tab pauses an active attempt.

## Controls

- Hold the large 注ぐ button, mouse button, or Space to pour.
- Release to stop emitting new droplets.
- Press FINISH or Enter to stop pouring and measure after the settling interval.
- Use タイトルへ to return.
- If the tab is hidden during play, return and press プレイに戻る.

## Current scope and known limitations

This is a phase-one prototype. It currently uses one glass tumbler vessel (520 ml) and a lightweight 2D particle approximation. It is not a full SPH fluid solver and has not yet passed real-device Chromebook frame-rate validation. The full 342-vessel collection, accounts, cloud rankings, daily events, and multiplayer are future development phases and are not represented as completed features.

The specified game design calls for a high-quality fixed-step particle solver, surface tension, wave motion, robust spill measurement, and performance testing on low-power devices. The current build is a foundation for that work, not a final physics acceptance build.

## Hosting

This folder is deployed as a Render Static Site from the `water` branch of `ItzAAA49/GAME-GAME`. It is isolated under `games/water` and does not modify the repository's `main` branch.
