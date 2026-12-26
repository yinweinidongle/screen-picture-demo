# Atlas · From Lower Manhattan to Mount Rainier

[Gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=atlas) · [Offline ZIP](https://yinweinidongle.github.io/screen-picture-demo/atlas-offline.zip) · [Data credits](../licensing/atlas-assets.txt) · [中文](atlas.md)

Drag to orbit. Shift-drag or use the four-arrow button to pan. Scroll or pinch to zoom. Double-click or press `R` to reset the view. Use `1` through `5` for cameras, `H` for a clear view and Space to pause. Tab to a plot and use the arrows, Home and End to navigate it.

## 73 · Manhattan mobility

[Live map](https://yinweinidongle.github.io/screen-picture-demo/manhattan.html) · [Source](../../src/screens/manhattan) · [Still](../../assets/previews/manhattan.webp)

[![Brooklyn Bridge, downtown buildings and a traffic pressure overlay](../media/atlas/manhattan-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/manhattan.html)

- Hover over a building to see its roof height. Select it to see its source ID or landmark name and its position on the locator. Use **聚焦** to move closer. On a phone, open **地图图层** to view the reading.
- Drag the two-direction traffic chart to compare morning and evening demand. **推演** animates a full day. Choose a bridge to see it up close.
- From **俯瞰**, switch between **压力** (pressure) and **楼高** (roof height). The street lights, flow arcs and labels can be toggled separately.

NYC Open Data provides [footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [street centerlines](https://data.cityofnewyork.us/d/inkn-q76z) and [shoreline-clipped census tracts](https://data.cityofnewyork.us/d/63ge-mke6). This extract includes 16,567 simplified building outlines and 5,572 street sections on and around the southern tip of Manhattan. Reported roof heights are converted from feet to metres and exclude the decorative spire. Coordinates use the mean of the simplified outer ring vertices.

The [skyline](../../src/screens/manhattan/skyline.js) batches footprints by location for visibility and picking. [Street lights](../../src/screens/manhattan/streets.js) move along the centerlines. The [traffic model](../../src/screens/manhattan/traffic.js) generates hypothetical demand for three crossings. Bridge structures, lighting, congestion, directional arcs and boats are illustrative.

## 74 · Mount Rainier patrol

[Live map](https://yinweinidongle.github.io/screen-picture-demo/rainier.html) · [Source](../../src/screens/rainier) · [Still](../../assets/previews/rainier.webp)

[![An aerial patrol over the glacier and a topographic view of the circuit](../media/atlas/rainier-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/rainier.html)

- Hover to sample the surface. Click to lock a location, then **定位** to move closer. Switch views to release the point.
- Scrub the profile to pause and move the helicopter. White traces the surface and orange shows the simulated flight altitude. Resume and choose **伴飞** for the chase camera. Change between 1× and 6× with the speed button.
- Choose **地形图**, turn on 100 m contours and try **高程** (elevation) or **坡度** (slope). Return to **自然** and move the snow-line slider.

The [USGS 3DEP](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) 1 arc-second elevation grid is resampled over 24 × 24 km around 46.852° N, 121.760° W. The grid has 769 × 769 samples at 31.25 m spacing. The scene exaggerates relief by 1.18×. [Height and slope readings](../../src/screens/rainier/elevation.js) use unscaled elevations. The highest sampled point is approximately 4,391 m. Source resolution, interpolation and the local projection limit accuracy.

The ground trace projects the [fictional patrol circuit](../../src/screens/rainier/patrol.js) onto the mountain. The aircraft is a map symbol scaled for visibility. The distant ridges, weather, snow, waypoints and flight data are illustrative. Do not use the demo for navigation, flight or rescue.

## Offline use

Extract the ZIP and open `home.html` or either individual HTML file. Each map embeds its own data and runs without an API key or tile server. WebGL 2 enables 3D interaction. Five static camera views and the instrument panels remain available without WebGL.

Run `npm run export:atlas` to create `dist/atlas-offline.zip`. The [asset guide](../assets.md#atlas) explains how to rebuild the pinned map packs, recordings and previews.
