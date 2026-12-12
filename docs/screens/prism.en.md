# Prism

[Open the gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism) · [Offline collection](https://yinweinidongle.github.io/screen-picture-demo/prism-offline.zip) · [中文](prism.md) · [English README](../README.en.md)

[![Twelve interactive scenes captured in Chromium](../media/prism/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism)

## Try the controls

| No. | Scene                                                                                | What to try                                                                                                                          | Simulation and recording                                                                                |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 31  | [Pulse](https://yinweinidongle.github.io/screen-picture-demo/pulse.html)             | Drag around the cycle dial to ejection. Compare ventricular volume in section view, then follow the blood stream into the vessel.    | [`cycle.js`](../../src/screens/pulse/cycle.js) · [GIF](../media/prism/pulse-demo.gif)                   |
| 32  | [Caldera](https://yinweinidongle.github.io/screen-picture-demo/caldera.html)         | Select an eruption phase or scrub the seismograph. Compare the crater, thermal view and section as you change the wind.              | [`eruption.js`](../../src/screens/caldera/eruption.js) · [GIF](../media/prism/caldera-demo.gif)         |
| 33  | [Singularity](https://yinweinidongle.github.io/screen-picture-demo/singularity.html) | Orbit the disk, then adjust the impact parameter in the ray experiment to find the transition between escape and capture.            | [`geodesic.js`](../../src/screens/singularity/geodesic.js) · [GIF](../media/prism/singularity-demo.gif) |
| 34  | [Floe](https://yinweinidongle.github.io/screen-picture-demo/floe.html)               | Pick a station on the thickness profile. Start a calving replay, then scrub from impact to drift.                                    | [`drift.js`](../../src/screens/floe/drift.js) · [GIF](../media/prism/floe-demo.gif)                     |
| 35  | [Resonance](https://yinweinidongle.github.io/screen-picture-demo/resonance.html)     | Pick a seat, select 入座 and press play. Compare the same phrase with wood, curtain and stone finishes.                              | [`acoustics.js`](../../src/screens/resonance/acoustics.js) · [GIF](../media/prism/resonance-demo.gif)   |
| 36  | [Optica](https://yinweinidongle.github.io/screen-picture-demo/optica.html)           | Separate the lens groups, stop down the aperture and tilt the incident rays. Pick a focus distance to compare blur.                  | [`tracer.js`](../../src/screens/optica/tracer.js) · [GIF](../media/prism/optica-demo.gif)               |
| 37  | [Descent](https://yinweinidongle.github.io/screen-picture-demo/descent.html)         | Enable line B, jump to a split and compare chase, helmet and aerial cameras.                                                         | [`race.js`](../../src/screens/descent/race.js) · [GIF](../media/prism/descent-demo.gif)                 |
| 38  | [Span](https://yinweinidongle.github.io/screen-picture-demo/span.html)               | Select cable load on the bridge outline. Move the probe, vary traffic and wind, then compare the three modes.                        | [`loads.js`](../../src/screens/span/loads.js) · [GIF](../media/prism/span-demo.gif)                     |
| 39  | [Relic](https://yinweinidongle.github.io/screen-picture-demo/relic.html)             | Separate the sherds, fill gaps on the unfolded map and select a fragment. Change the light in glaze view.                            | [`ceramic.js`](../../src/screens/relic/ceramic.js) · [GIF](../media/prism/relic-demo.gif)               |
| 40  | [Canopy](https://yinweinidongle.github.io/screen-picture-demo/canopy.html)           | Follow the trail to the canopy or creek. Change the season and rainfall. The firefly stop switches to a summer evening.              | [`climate.js`](../../src/screens/canopy/climate.js) · [GIF](../media/prism/canopy-demo.gif)             |
| 41  | [Selvedge](https://yinweinidongle.github.io/screen-picture-demo/selvedge.html)       | Drag the fabric to pull a fold or drag outside it to orbit. Compare corner, edge and central supports before inspecting the weave.   | [`cloth.js`](../../src/screens/selvedge/cloth.js) · [GIF](../media/prism/selvedge-demo.gif)             |
| 42  | [Orderflow](https://yinweinidongle.github.io/screen-picture-demo/orderflow.html)     | Select a depth level to inspect its queue. Scrub the chart and step between individual fills, including fills at the same timestamp. | [`book.js`](../../src/screens/orderflow/book.js) · [GIF](../media/prism/orderflow-demo.gif)             |

## Portrait layouts

[![The controls and charts on all twelve scenes at 390 × 844](../media/prism/portrait.webp)](../media/prism/portrait.webp)

Singularity arranges its cameras on an orbital arc. Descent puts the camera switcher above the race clock. Relic uses page tabs on the right, and Selvedge shows thumbnails along the bottom. Open the image to compare the controls at full size.

## Landscape on phones

[![Landscape phone controls across the collection](../media/prism/landscape.webp)](../media/prism/landscape.webp)

In landscape, Descent separates the speed display from the replay slider. Resonance places playback and tickets side by side. Optica keeps its lens index on the left and the aperture scale in the lower right.

## Navigation

- Press `1`–`5` to select a camera or the left and right arrows to step through views. Choose 巡航 for an automatic tour. The logo in the upper left returns to the collection.
- Drag to orbit, scroll or pinch to zoom, double-click or press `R` to reset. Use `H` for immersive mode and `Esc` to dismiss panels or exit immersive mode. Space toggles playback when focus is on the scene.
- On phones, use the buttons under the header to open the charts. Shortcuts on the scene include the seismograph, the draggable ice thickness profile, calving replay and fabric swatches. Reduced motion starts each scene paused.
- Resonance starts silent. Its spectrum uses simulated values until audio starts. Choose an adjacent seat with the arrow keys. Play the built-in motif or import a browser-supported audio file. The file stays in the current browser session. The GIF is silent.
- Full 3D interaction requires WebGL 2. On devices without an available context, the five views use landscape and portrait stills. Charts and view changes still work. The stills do not reflect new simulation settings.

## Limits

All data is synthetic. Pulse illustrates anatomy and timing. Caldera, Floe and Canopy are fictional sites. Singularity uses a simplified ray integrator and an artistic emission model. Optica uses geometric optics with a separate approximate depth-of-field preview. Resonance estimates reflections in a rectangular room. The ski runs use precomputed trajectories. Bridge deflections are exaggerated. The vessel is an original design. Selvedge simulates a particle sheet with distance constraints. Orderflow replays a fictitious market entirely in memory. These examples are unsuitable for diagnosis, forecasts, engineering or financial decisions.

## Build and capture

1. Run `npm run build` for web and standalone pages, or `npm run export:prism` to package this gallery alone. Extract `dist/prism-offline.zip`, keep the HTML files together and open `home.html`.
2. In the relevant [screen directory](../../src/screens), edit `app.js` for controls, `styles.css` for desktop and mobile layouts, and `scene.js` for the 3D view. Orderflow uses `terrain.js`. Simulation sources are linked above.
3. [UI helpers](../../src/shared/prism/ui.js) handle SVG trails, canvas plots and pointer input. [Geometry helpers](../../src/shared/prism/objects.js) build curves and surfaces. The [shared stage](../../src/shared/voyage/stage.js) manages the camera, gestures, resolution scaling and cleanup.
4. With Chromium installed, run `npm run capture:prism -- pulse` after a build to capture one cover and its still views. Omit the ID to capture every screen in the collection. When the Selvedge atlas changes, rebuild and capture that page again to refresh its thumbnail buttons. Run `npm run build` and `npm run capture:prism -- --gallery` to update the gallery captures. Rebuild once more for distribution.

[Scene credits](../licensing/prism-assets.txt) · [Artwork prompts](../licensing/prism-prompts.txt) · [Performance notes](../performance.md)
