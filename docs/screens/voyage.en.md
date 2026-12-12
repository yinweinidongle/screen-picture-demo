# Voyage · Twelve interactive scenes

[Gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=voyage) · [中文](voyage.md) · [Project guide](../README.en.md)

Start with a single container at the quay, zoom in to inspect a die in a cleanroom or pull back to see a storm from orbit. Each scene has five camera positions and a separate simulation.

![Twelve WebGL scenes captured in Chromium](../media/voyage/overview.webp)

## Walkthrough

| No. | Scene                                                                                 | Try this                                                                                                                                             | Simulation and recording                                                                               |
| --- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 19  | [Tideport](https://yinweinidongle.github.io/screen-picture-demo/tideport.html)        | Scrub the hoist view to the handoff. Follow the carrier, then enable the occupancy overlay in the yard view.                                         | [`voyage.js`](../../src/screens/tideport/voyage.js) · [GIF](../media/voyage/tideport-demo.gif)         |
| 20  | [Flux Compute](https://yinweinidongle.github.io/screen-picture-demo/flux-core.html)   | Separate the tray and chip layers. Raise the load and then the flow in the heat view to compare temperature and power.                               | [`telemetry.js`](../../src/screens/flux-core/telemetry.js) · [GIF](../media/voyage/flux-core-demo.gif) |
| 21  | [Bathyscaphe](https://yinweinidongle.github.io/screen-picture-demo/blue-abyss.html)   | Set a shallow depth, start the descent and adjust the lights from the viewport. Inspect the vents and log a sample in the survey view.               | [`survey.js`](../../src/screens/blue-abyss/survey.js) · [GIF](../media/voyage/blue-abyss-demo.gif)     |
| 22  | [Skyport](https://yinweinidongle.github.io/screen-picture-demo/skyport.html)          | Compare departure and arrival, scrub the wing view around wheel contact, then switch on night lighting and select another gate.                      | [`schedule.js`](../../src/screens/skyport/schedule.js) · [GIF](../media/voyage/skyport-demo.gif)       |
| 23  | [Strata Mine](https://yinweinidongle.github.io/screen-picture-demo/strata.html)       | Slide the section plane through the tunnels and follow the train. Adjust ventilation, then select a stress probe and vary the simulated load.        | [`geology.js`](../../src/screens/strata/geology.js) · [GIF](../media/voyage/strata-demo.gif)           |
| 24  | [Storm Atlas](https://yinweinidongle.github.io/screen-picture-demo/cyclone.html)      | Move from the globe to the eye. Step through the 72-hour sequence and vary radial distance and altitude on the rain-band section.                    | [`forecast.js`](../../src/screens/cyclone/forecast.js) · [GIF](../media/voyage/cyclone-demo.gif)       |
| 25  | [Wafer Fab](https://yinweinidongle.github.io/screen-picture-demo/wafer-fab.html)      | Watch the arm transfer and exposure pass. Pick a die on the wafer map and step through the flagged dies to compare coordinates and grades.           | [`process.js`](../../src/screens/wafer-fab/process.js) · [GIF](../media/voyage/wafer-fab-demo.gif)     |
| 26  | [Orbital Lab](https://yinweinidongle.github.io/screen-picture-demo/orbital-lab.html)  | Tilt the arrays, switch illumination and restore tracking. Replay a docking phase, then select experiments from inside the module.                   | [`orbit.js`](../../src/screens/orbital-lab/orbit.js) · [GIF](../media/voyage/orbital-lab-demo.gif)     |
| 27  | [Subterra](https://yinweinidongle.github.io/screen-picture-demo/subterra.html)        | Lift the streets, pick a utility and inspect its branches. Change demand at the pump room and vary rainfall and time in storage view.                | [`network.js`](../../src/screens/subterra/network.js) · [GIF](../media/voyage/subterra-demo.gif)       |
| 28  | [Offshore Wind](https://yinweinidongle.github.io/screen-picture-demo/wind-shelf.html) | Pick a turbine, turn the wind and inspect wakes. Stop one machine to compare output, then visit the submarine cables and offshore substation.        | [`forecast.js`](../../src/screens/wind-shelf/forecast.js) · [GIF](../media/voyage/wind-shelf-demo.gif) |
| 29  | [Cargo Grid](https://yinweinidongle.github.io/screen-picture-demo/cargo-grid.html)    | Select an order and follow its tote off the rack. Inspect the scanning station and confirm the chosen outbound lane.                                 | [`dispatch.js`](../../src/screens/cargo-grid/dispatch.js) · [GIF](../media/voyage/cargo-grid-demo.gif) |
| 30  | [Ring Arena](https://yinweinidongle.github.io/screen-picture-demo/stadium.html)       | Move the roof and switch from the stands to the light show. Select a sector and scrub the 22-minute exit model to compare people inside and outside. | [`attendance.js`](../../src/screens/stadium/attendance.js) · [GIF](../media/voyage/stadium-demo.gif)   |

## Controls

- Drag to orbit. Use the wheel, pinch or press `+` and `-` to zoom. Double-click or press `R` to reset the current camera. Manual orbit and zoom stop the tour.
- Select a camera with `1` through `5`, move between them with the arrow keys or use `Home` for the first.
- Select 巡航 to play and cycle through the cameras. Use the playback button or press Space while the view has focus to pause or resume. Reduced motion starts paused and makes camera changes immediate.
- Press `H` for the unobstructed scene. `Esc` closes an open panel, exits immersive mode or returns to the first camera.
- At narrow widths, the two buttons under the title open the data panels. Select 收起 or tap outside to dismiss.

## Local and offline use

Run `npm ci`, `npm run setup`, `npm run build` and `npm start`. Visit `http://127.0.0.1:5173/home.html?filter=voyage`. To start with a paused seat map, open `stadium.html?view=2&hold=1`. The URL uses zero-based camera indices.

Run `npm run export:voyage` to package just these twelve scenes as `dist/voyage-offline.zip`. Extract the archive and open `home.html`.

Each page in `dist/standalone/` embeds its scripts, styles and assets. Keep the pages beside their matching `home.html` to use the offline gallery. Only one card runs a live scene at a time.

The renderer uses WebGL 2. Without it, or after context loss, the static preview offers five independent landscape and portrait captures. Data controls remain available. The captures cannot show motion, orbit, object picking or changes to the simulation. Reload after restoring graphics support.

## Implementation and testing

The [registry](../../config/screens.json) drives the gallery. Each `src/screens/<id>/` folder contains the template, interface and model. Start in `app.js` for the controls and `scene.js` for the scene graph. Each simulation module in the table computes the state for one instant.

The [stage](../../src/shared/voyage/stage.js) owns camera interpolation, gestures, adaptive resolution and cleanup. [Fabric](../../src/shared/voyage/fabric.js) batches geometry. [Lens](../../src/shared/voyage/lens.js) handles bloom, contact shadows and tone mapping. [Ocean](../../src/shared/voyage/sea.js) and [planet](../../src/shared/voyage/planet.js) shaders are shared.

Run `npm test` for model invariants. After building and installing Chromium with `npx playwright install chromium`, run `npm run test:browser -- voyage` for gallery, local-file, fallback and WebGL interaction tests. See [capture instructions](../assets.md#voyage-gallery-captures) and [renderer counts for all 60 views](../performance.md#voyage).

All identities, schedules, fields and measurements are illustrative. Local formulas and preset curves drive the simulation. The models have no live data feeds or engineering validation. They are unsuitable for forecasting, operations or safety decisions. The GIFs use cuts and variable playback speeds.

[Asset sources](../licensing/voyage-assets.txt) · [Third-party notices](../../THIRD_PARTY_NOTICES.md)
