# Frontier · Scenes 43–54

[Open the collection](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=frontier) · [Offline gallery](https://yinweinidongle.github.io/screen-picture-demo/frontier-offline.zip) · [中文](frontier.md) · [Project overview](../README.en.md)

[![Twelve desktop captures, from Antarctic ice to an urban air route](../media/frontier/overview.webp)](../media/frontier/overview.webp)

Start with **Transit**. Choose 凌星, drag the light curve to mid-transit and move the spectral cursor across the peak near 4.30 μm. Switch to 大气 to see the magnified atmospheric rim.

## Controls

- Click 实时预览 to start a scene on a gallery card. Starting another one releases the previous preview. Click 进入大屏 for a full page. Its upper-left emblem returns to this collection.
- Drag to orbit, use the wheel or pinch to zoom, then double-click or press `R` to reset the current pose. Use `1`–`5` or the left and right arrows to change views. `Home` returns to the first view. Some views limit camera travel.
- Click play or press Space away from buttons, links and inputs to pause or resume. 巡航 visits the five views. `H` toggles the interface. `Esc` closes a drawer, leaves immersive mode or returns to the first view, in that order.
- Open the instrument drawers below the header on a phone. See the [390 × 844 portrait layouts](../media/frontier/portrait.webp) and [844 × 390 landscape layouts](../media/frontier/landscape.webp).
- Reduced motion starts the scene paused and switches cameras immediately. Without WebGL 2, the navigation selects from five landscape or portrait images. Some charts still respond. The live model, orbit and tracking camera require WebGL 2.

## Try each scene

| No. | Screen                                                                                       | First interaction                                                                                                     | Model and recording                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 43  | [Ice Array](https://yinweinidongle.github.io/screen-picture-demo/ice-array.html)             | Scrub a track or a cascade, then move inside the detector array for a close look at an optical module.                | [`events.js`](../../src/screens/ice-array/events.js) · [3D](../../src/screens/ice-array/scene.js) · [WebP](../media/frontier/ice-array-demo.webp)                   |
| 44  | [Moiré](https://yinweinidongle.github.io/screen-picture-demo/moire.html)                     | Compare the supercell at 1.10° and 3.60°. Dive down to the carbon bonds.                                              | [`lattice.js`](../../src/screens/moire/lattice.js) · [3D](../../src/screens/moire/scene.js) · [WebP](../media/frontier/moire-demo.webp)                             |
| 45  | [Transit](https://yinweinidongle.github.io/screen-picture-demo/transit.html)                 | Scrub a planetary transit and compare the simulated absorption near 4.30 μm with a nearby band.                       | [`spectrum.js`](../../src/screens/transit/spectrum.js) · [3D](../../src/screens/transit/scene.js) · [WebP](../media/frontier/transit-demo.webp)                     |
| 46  | [Connectome](https://yinweinidongle.github.io/screen-picture-demo/connectome.html)           | Trace one hop at a time from the left optic lobe, then pick the central complex as a new starting point.              | [`network.js`](../../src/screens/connectome/network.js) · [3D](../../src/screens/connectome/scene.js) · [WebP](../media/frontier/connectome-demo.webp)              |
| 47  | [Attosecond](https://yinweinidongle.github.io/screen-picture-demo/attosecond.html)           | Scan the pulse delay and compare the electron packet with the time–frequency panel.                                   | [`wave.js`](../../src/screens/attosecond/wave.js) · [3D](../../src/screens/attosecond/scene.js) · [WebP](../media/frontier/attosecond-demo.webp)                    |
| 48  | [Sun Tower](https://yinweinidongle.github.io/screen-picture-demo/heliostat.html)             | Fly above the mirrors and scrub past sunset to see the hot tank discharge.                                            | [`dispatch.js`](../../src/screens/heliostat/dispatch.js) · [3D](../../src/screens/heliostat/scene.js) · [WebP](../media/frontier/heliostat-demo.webp)               |
| 49  | [Hydrogen](https://yinweinidongle.github.io/screen-picture-demo/electrolyzer.html)           | Open the nine-layer stack, then compare transport across the membrane with gas evolution on each side.                | [`cell.js`](../../src/screens/electrolyzer/cell.js) · [3D](../../src/screens/electrolyzer/scene.js) · [WebP](../media/frontier/electrolyzer-demo.webp)              |
| 50  | [Carbon Vault](https://yinweinidongle.github.io/screen-picture-demo/carbon-vault.html)       | Separate the strata, advance the plume over forty simulated years and check three monitoring wells.                   | [`strata.js`](../../src/screens/carbon-vault/strata.js) · [3D](../../src/screens/carbon-vault/scene.js) · [WebP](../media/frontier/carbon-vault-demo.webp)          |
| 51  | [Refinery](https://yinweinidongle.github.io/screen-picture-demo/refinery.html)               | Select a feed and a product on the ring chart, then move the camera to its tray.                                      | [`column.js`](../../src/screens/refinery/column.js) · [3D](../../src/screens/refinery/scene.js) · [WebP](../media/frontier/refinery-demo.webp)                      |
| 52  | [Ion Cell](https://yinweinidongle.github.io/screen-picture-demo/ion-cell.html)               | Unroll the cell, reverse the charge direction and follow the particles at the electrodes and in the external circuit. | [`charge.js`](../../src/screens/ion-cell/charge.js) · [3D](../../src/screens/ion-cell/scene.js) · [WebP](../media/frontier/ion-cell-demo.webp)                      |
| 53  | [Research Engine](https://yinweinidongle.github.io/screen-picture-demo/research-engine.html) | Change the cooling weight, replay the seven proposals and compare two fin layouts side by side.                       | [`design.js`](../../src/screens/research-engine/design.js) · [3D](../../src/screens/research-engine/scene.js) · [WebP](../media/frontier/research-engine-demo.webp) |
| 54  | [Sky City](https://yinweinidongle.github.io/screen-picture-demo/sky-city.html)               | Ride from the metro to the skywalk, follow an air shuttle and compare flows across three hubs.                        | [`flow.js`](../../src/screens/sky-city/flow.js) · [3D](../../src/screens/sky-city/scene.js) · [WebP](../media/frontier/sky-city-demo.webp)                          |

## Reading the displays

The simulations run locally. Scale, timing and colour have been adjusted for visibility. The outputs are illustrative and unsuitable for scientific inference, engineering decisions or process control.

### Science

- **Ice Array** uses the [IceCube scale](https://icecube.wisc.edu/science/icecube/) of 86 strings and 5,160 optical modules with synthetic coordinates and arrival times. Colour follows the hit sequence. The histogram aggregates simulated photoelectrons in 64 bins. See the [IceCube teaching material](https://masterclass.icecube.wisc.edu/en/icecube-and-neutrinos/detecting-neutrinos/) for event types.
- **Moiré** uses the ideal geometric period `L = 0.246 nm / (2 sin(θ/2))`. Changing the visual gap separates the layers while preserving that period. Electronic bands and superconductivity are outside the model. See [research on twisted bilayer graphene](https://pmc.ncbi.nlm.nih.gov/articles/PMC5380064/).
- **Transit** combines projected disc overlap, approximate limb darkening and synthetic spectral bands. The loop plays a single passage in both directions. The CO₂ feature near 4.3 μm follows [NASA’s description of WASP-39 b](https://science.nasa.gov/asset/webb/exoplanet-wasp-39-b-nirspec-transmission-spectrum/). All displayed samples are generated locally.
- **Connectome** uses a teaching graph of 12 regions and 21 undirected edges. Breadth-first search counts the minimum number of connections. The view conveys neighbourhoods without claiming measured synapse directions or travel times. See the [adult fly connectome study](https://pubmed.ncbi.nlm.nih.gov/pubmed/39358518/).
- **Attosecond** plots Gaussian pulse envelopes with an adjustable delay and full width at half maximum. The electron display and false-colour plot are synthetic. The [2023 Nobel Prize overview](https://www.nobelprize.org/uploads/2023/11/popular-physicsprize2023-1.pdf) explains the underlying experiments.

### Energy and process engineering

- **Sun Tower** couples 9,426 generated heliostats to a two-tank illustration. The scenario runs from 06:00 to 23:00. Heat is balanced at five-minute intervals and tank inventory is interpolated between them. Compare noon with the hours after sunset. See the [US Department of Energy introduction to thermal storage](https://www.energy.gov/cmei/systems/thermal-storage-system-concentrating-solar-thermal-power-basics).
- **Hydrogen** separates nine components of a PEM cell. Relative current sets illustrative particle counts in the ideal 2-to-1 hydrogen-to-oxygen ratio. Bubble sizes, layer thicknesses and molecular motion use different scales. See [DOE on electrolysis](https://www.energy.gov/cmei/fuels/hydrogen-production-electrolysis).
- **Carbon Vault** samples a parametric plume at three synthetic wells. Expanding the layer spacing leaves their readings unchanged. The geology is fictional. See the [NETL overview of geologic containment](https://netl.doe.gov/carbon-management/carbon-storage/faqs/permanence-safety).
- **Refinery** orders six product groups by their relative positions in a distillation column. Each of the three feed presets allocates 100% of the illustrative flow. Colour indicates relative temperature. The model omits vapour–liquid equilibrium. See the [EIA overview of separation](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php).
- **Ion Cell** distributes 240 illustrative particles between electrodes. Reversing the current reverses migration, which stops at either charge limit. The voltage curve is synthetic. See [DOE on batteries](https://www.energy.gov/science/doe-explainsbatteries).

### Design and mobility

- **Research Engine** illustrates a multi-agent design review. Seven heat sinks share a base and differ in fin count from 4 to 16. Lower mass and lower example peak temperature each earn a higher normalized score. The combined score is `100 × ((1 − w) × light + w × cool)` with cooling weight `w` between 0 and 1. A tie favours the lighter part. Choose 对照 for a side-by-side comparison. The workflow uses local arithmetic, illustrative streamlines and a shaded temperature field. It runs without an AI service or CFD solver.
- **Sky City** sums hourly demand curves across four transport layers at a selected fictional hub. The delta compares that total with the previous hour. Drag the stacked chart to change local time or enter 低空 to track a shuttle. Vehicle counts are schematic and have no fixed conversion to passengers.

## Reproduce locally

Follow [the project setup](../README.en.md#run-locally) and open `http://127.0.0.1:5173/home.html?filter=frontier`. Run `npm run export:frontier` for `dist/frontier-offline.zip`. Extract the whole folder and open `home.html`. Each individual scene also works as a single file.

Each scene’s `app.js` binds the controls. Its `scene.js` builds the meshes and shaders. The [instrument and camera helpers](../../src/shared/frontier/station.js), [scene utilities](../../src/shared/frontier/world.js) and [shared render loop](../../src/shared/voyage/stage.js) coordinate controls, camera motion, resolution and disposal. See [recreating the media](../assets.md#frontier), [rendering measurements](../performance.md#frontier) and [asset credits](../licensing/frontier-assets.txt).
