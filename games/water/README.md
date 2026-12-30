# Water

Water is a Japanese browser game prototype about stopping a water pour at the edge of a hidden vessel.

## Phase 1 preview
- Long-press / pointer / Space to pour; release stops new drops.
- Already-emitted particles continue falling.
- Water is rendered as moving droplets with gravity and vessel-wall collision.
- Blind and visible practice modes.
- Finish settles the scene briefly and measures the surface.
- A spill ends the attempt.

## Controls
- Hold the large 注ぐ button, mouse button, or Space to pour.
- Release to stop emitting new droplets.
- Press FINISH or Enter to measure.
- Use タイトルへ to return.

## Current scope and known limitations
This is the deployed phase-one browser prototype. It currently uses a single tumbler vessel and a lightweight particle approximation. It does **not** yet include the full 342-vessel collection, full SPH fluid solver, persistent accounts, online ranking, daily events, or multiplayer. Those are later development phases and are not represented as completed features.

The full project specification requests a fixed-step particle solver, surface tension, water-surface waves, robust collision and spill handling, and performance validation on low-power Chromebooks. The first browser prototype is a foundation for that work, not a final physics acceptance build.

## Hosting
This folder is deployed as a Render Static Site from the `water` branch of `ItzAAA49/GAME-GAME`. It is isolated under `games/water` and does not modify the repository's `main` branch.
