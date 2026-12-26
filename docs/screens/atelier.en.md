# Atelier · Six interactive scenes

[Gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=atelier) · [Offline ZIP](https://yinweinidongle.github.io/screen-picture-demo/atelier-offline.zip) · [Desktop](../media/atelier/overview.webp) · [Portrait](../media/atelier/portrait.webp) · [Landscape](../media/atelier/landscape.webp) · [中文](atelier.md)

Drag to orbit and scroll or pinch to zoom. Double-click or press `R` to reset. Use `1`–`5` to switch cameras, Space to pause or resume and `H` to hide the instruments. Tab to an interactive plot, adjust with the arrow keys, move ten steps with Page Up or Page Down, or jump to either end with Home or End. Narrow screens have two drawer buttons at the top. Press `Esc` to close a drawer. The reduced-motion preference starts the scene paused.

All readings are simulated locally. Without WebGL 2, five paired stills adapt to portrait and landscape. The images stay fixed when the parameters change. The edited recordings below use variable playback rates. Click any recording to open the live dashboard.

## 67 · Jellyfish observatory

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/medusa.html) · [Source](../../src/screens/medusa) · [Full-size cover](../../assets/previews/medusa.webp)

Drag across the pulse plot to freeze a contraction. Inspect the rim and arms, then adjust the light palette, frequency or current.

`pulse.js` drives the diameter reading. The matching envelope in `tissue.js` deforms the bell, arms and tentacles. The glowing tissues use additive layers. Timing, diameter and current are illustrative.

[![Jellyfish observatory](../media/atelier/medusa-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/medusa.html)

## 68 · Turbofan cutaway

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/turbofan.html) · [Source](../../src/screens/turbofan) · [Full-size cover](../../assets/previews/turbofan.webp)

Choose the cutaway, then move the spacing control to separate the modules. Change the throttle and compare the two spool speeds. Drag on the temperature chart to sample six stations.

`engine.js` assembles the shafts, blades, casings and harnesses. `alloy.js` models light strips reflected in machined metal. Rotors run at 1/180 of the indicated speeds. `cycle.js` uses an illustrative performance curve. Streamlines show direction.

[![Turbofan cutaway](../media/atelier/turbofan-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/turbofan.html)

## 69 · Saturn’s rings

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/saturn.html) · [Source](../../src/screens/saturn) · [Full-size cover](../../assets/previews/saturn.webp)

Pick a ring or drag on the optical-depth plot. Change the solar elevation and azimuth. Compare the ring shadow on the clouds with the planet’s shadow across the rings. Try the polar and ice views.

`orbit.js` estimates a circular orbital period and supplies a synthetic density profile. `optics.js` uses that same profile for the rings and their shadows. Rounded scale and gravity parameters are documented by [NASA/JPL](https://ssd.jpl.nasa.gov/astro_par.html) and [PDS](https://pds-rings.seti.org/saturn/saturn_tables.html). Positions, clouds and the scale of the close-up ice are illustrative. A gap readout gives a hypothetical particle’s period.

[![Saturn’s rings](../media/atelier/saturn-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/saturn.html)

## 70 · Hydrofoil catamaran

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/foiling.html) · [Source](../../src/screens/foiling) · [Full-size cover](../../assets/previews/foiling.webp)

Drag the wind dial to set the true wind angle. Raise the wind speed from 4 to over 18 knots and watch the hulls lift. Changing the sheet angle disables automatic trim. Look for the bubble trails in the underwater view.

`sail.js` uses a demonstration polar to estimate speed and apparent wind. `yacht.js` builds the hulls, rig, crew and sails. `sea.js` combines moving wave geometry with filtered normal fields, spray and wakes. Distance is compressed and lift is approximate.

[![Hydrofoil catamaran](../media/atelier/foiling-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/foiling.html)

## 71 · Dahlia anatomy

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/dahlia.html) · [Source](../../src/screens/dahlia) · [Full-size cover](../../assets/previews/dahlia.webp)

Scrub the bloom stage or play a single opening cycle. Separate the layers, trace the spirals at the centre and inspect the bracts from behind.

`garden.js` defines a stylised specimen with 144 ray florets and 233 disc florets. `florets.js` shares its geometry deformation between colour and shadow passes. `botany.js` draws the leaf venation. Counts and angles illustrate a phyllotaxis pattern.

[![Dahlia anatomy](../media/atelier/dahlia-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/dahlia.html)

## 72 · Roller coaster dynamics

[Open scene](https://yinweinidongle.github.io/screen-picture-demo/coaster.html) · [Source](../../src/screens/coaster) · [Full-size cover](../../assets/previews/coaster.webp)

Select the front row and replay the loop. Drag the elevation profile or overhead track diagram to pause and locate the train. Compare sunset and night, or slow playback to half speed.

`track.js` maps arc length to time and estimates speed from elevation, prescribed losses, braking and lift. The entry radius differs from the radius at the crown. Seven cars follow separate frames. The normal load is sampled at the lead car and is for illustration only.

[![Roller coaster dynamics](../media/atelier/coaster-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/coaster.html)

[Credits and reference data](../licensing/atelier-assets.txt) · [How to reproduce the captures](../assets.md#atelier)
