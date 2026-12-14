# Content Spark · Walk the Timeline Railway

The site opens on the original railway overview. Choose **Explore** on the right to enter at eye level. No AI service, account, manual asset download, or API key is needed to walk the station or use the local sample brief, history, scheduling and export controls. Explore does not require a network service once its assets are loaded.

## Run the source

Use Node.js 20 or newer and npm. From the folder containing package.json:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To run the production build:

```sh
npm run build
npm run preview
```

Deploy the contents of dist/ at the root of a static host with an index.html fallback for browser routing. Opening index.html directly from a file browser does not serve ES modules or route fallbacks. This app is not a publishing service. Optional AI features depend on configuration. Values referenced with the VITE_ prefix are visible to the client: never use private keys in a public Vite bundle.

## Walk

- Hold W from the spawn point to board Draft. Use WASD, Shift to run, mouse drag to look, or arrow keys and Page Up/Down. V changes the camera. E inspects the highlighted object, or opens a workspace if no object is highlighted. Q shows the station guide, and R returns to Platform 1.
- Phone: use the left stick and drag with a second finger anywhere on the view. Tap the camera control to switch between the conductor and first person.
- Walk between the four carriages through their central gangways. Cross at either end, enter the tower, visit the other two workrooms or inspect the ticket hall. The map can move you immediately to any room. Each coach gives an optional punch on your ticket. Progress and your current position are scoped to this browser tab.
- Select **Back to walk** to return from a workspace. Select **Overview** to return to the original mode.

## Inspect a workstation

Face a workstation and tap its eye marker or press E. Cycle between objects with the arrows; use Escape or Return to walk to restore the original viewpoint. Only **Open workspace** applies the selected preset. The seven benches contain 19 objects: idea cards, typewriter controls, scheduling props, parcel formats, poster boards, file drawers, and signal levers. Choosing a preset does not generate, publish, export, or save anything automatically.

## Saved content

Export, Depot, and Signal Tower validate local collections independently. If a list is unreadable, opening the page does not rewrite it. Editing a damaged collection saves the recovered entries separately in this browser under `spark:recovered:v1:<collection>`. When file downloads or clipboard use are unavailable, Export exposes selectable text instead. Reload this workspace is manual, never automatic.

## Implementation and checks

The files in src/explore build the station in code. Two optional sets of rigged conductor and botanical GLBs ship locally with the project; their notices are in public/rail. Spatial batches share one procedural material atlas. Camera-frustum and distance checks skip batches, and detail tiers reserve seat fittings, platform grooves, workshop mechanisms and other small parts for closer views. A single static light map pass, adaptive render scale, idle throttling, reduced-motion support and hidden-tab suspension limit rendering cost. In tight spaces the third-person camera shortens against walls. A depth-buffered software renderer keeps the same controls and world on browsers without WebGL2, with reduced shading and resolution.

```sh
node checks/walk.mjs
node checks/rail.mjs
node checks/doors.mjs
node checks/instruments.mjs
node checks/records.mjs
```

The check builds the scene data without a browser, validates all starting points and verifies both the front-door route and the inter-carriage gangways. Manual/browser acceptance: test /, /explore, both camera modes, all seven workspaces and return paths, the map ticket, a small phone layout, and WebGL2-disabled mode. Real hardware performance depends on the device.

## Railway art pipeline

- Explore requests the 2048 × 2048 amber irradiance atlas without waiting for it before drawing. The train, station and workshops use a shared sign/material atlas and spatial batches. The GPU adds enamel glints and reflective metal. First-person mode does not need a conductor download. Changing to a trailing view streams the animated, navy-suited Rocketbox model; only one material resolution is selected. The optional plant asset is shared across 14 placements and loads when viewed at close range.
- The lamp profile is a continuous surface in src/explore/craft.js. The offline 768 × 384 master has 589,824 triangles. Smaller surfaces are evaluated only on capable devices in the camera frustum. The master is not sent to clients. It does not represent the total budget or the triangle count of every prop.
- Light/shadow bake: after editing static geometry, use a local C++17 compiler with OpenMP, Node and ImageMagick. The shipped atlas was made with 24 hemisphere samples per texel using a BVH. The script also emits the lamp master (Float32 positions and Uint32 indices) outside public/. Update the generated atlas and src/explore/bake-id.js together.

```sh
sh tools/bake/build.sh /tmp/railway-bake 24
node checks/walk.mjs
node checks/rail.mjs
npm run build
```

Optional, offline CPU-renderer QA: install @napi-rs/canvas 0.1.80 separately and supply its node_modules directory through NODE_PATH. From the app root run `STILL_DIR=/tmp/rail-stills node tools/bake/still.mjs -1 1 6 7 9 10 11 12`. This directly exercises the software renderer, not the production browser interface or GPU shaders.

On the software fallback only, movement starts at up to 118,000 pixels. After four slow frames the ceiling falls to 69,000 pixels. When movement ends the scene returns to its resting budget of up to 390,000 pixels. WebGL remains independent of those motion ceilings.

## Platform 1 • mechanical doors

Face any of the four coaches from the platform. Press E or use the on-screen door control to open or close the pair from a distance. Walking up opens them automatically, even when sprinting. The control is suppressed until you are clear of the opening; inside a coach E prioritizes the nearby object and the separate Open button still opens its workspace. Leaving closes the pair. Reduced-motion mode changes state without an animated slide.

The original, local geometry includes cut-through arched lights, rubber seals, recessed pull plates, turned brass grips, fluted kick panels and fanlights. Eight moving leaves share four castings with independent transforms. Close-up hardware is distance-gated. A lighter moving silhouette keeps real cutouts and compresses the tiny fixtures into the four remaining strips of the existing enamel sheet. The WebGL shader evaluates light from the fixed amber coach lamps on each sliding panel. The existing static bake is unchanged.

Run `node checks/doors.mjs` for state and LOD regression checks and `node checks/walk.mjs` for the world routes. Offline still numbers 13–18 cover Draft closed, moving, portrait, Schedule, threshold and phone-in-motion. Stills are CPU renderer proofs, not hardware performance claims.
