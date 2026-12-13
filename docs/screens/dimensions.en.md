# Dimensions · Twelve spatial experiments

[Gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=dimensions) · [Offline collection](https://yinweinidongle.github.io/screen-picture-demo/dimensions-offline.zip) · [Portrait](../media/dimensions/portrait.webp) · [Landscape](../media/dimensions/landscape.webp) · [中文](dimensions.md)

![Twelve real browser captures](../media/dimensions/overview.webp)

Drag to orbit, scroll or pinch to zoom, and double-click to reset. Select cameras with 1–5 or the arrow keys. H toggles the controls, R resets the view and Space pauses playback. On phones the two buttons below the header open the instruments. The top-left symbol returns to the gallery.

Reduced motion starts playback paused. Without WebGL 2 each camera has landscape and portrait stills. Adjustments cannot change a still. For offline viewing, extract the entire ZIP and open home.html or an individual HTML file.

### 55 · HAUTE HORLOGERIE

Watch the balance in slow motion, then separate the movement. Five layers combine Blender parts and procedural gears. Phase and power reserve are illustrative.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/calibre.html) · [Rendering](../../src/screens/calibre/scene.js) · [Interactions](../../src/screens/calibre/app.js) · [Recording](../media/dimensions/calibre-demo.webp)

### 56 · DRONE BALLET

Scrub between cues and follow light D–0526. A vertex shader interpolates four sets of 10,000 targets. This visual score omits route planning and collision avoidance.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/drone-ballet.html) · [Rendering](../../src/screens/drone-ballet/scene.js) · [Interactions](../../src/screens/drone-ballet/app.js) · [Recording](../media/dimensions/drone-ballet-demo.webp)

### 57 · CAVE EXPLORATION

Start the swim, dim the lamp and open the survey view. The cave follows a generated centreline. Shading approximates attenuation and caustics. Distance and depth use illustrative scales.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/cenote.html) · [Rendering](../../src/screens/cenote/scene.js) · [Interactions](../../src/screens/cenote/app.js) · [Recording](../media/dimensions/cenote-demo.webp)

### 58 · VOLUME INSPECTION

Pick defect 02, drag the crosshair in a slice and rotate the cut. The three planes and GPU ray marcher sample one synthetic 128³ volume with orange defect labels.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/tomogram.html) · [Rendering](../../src/screens/tomogram/scene.js) · [Interactions](../../src/screens/tomogram/app.js) · [Recording](../media/dimensions/tomogram-demo.webp)

### 59 · MURMURATION

Follow the focal bird and change separation and alignment. A CPU grid neighbourhood updates 2,400 agents. The GPU draws animated wings. At most 28 neighbours are linked.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/murmuration.html) · [Rendering](../../src/screens/murmuration/scene.js) · [Interactions](../../src/screens/murmuration/app.js) · [Recording](../media/dimensions/murmuration-demo.webp)

### 60 · ANAMORPHOSIS

Select the second artwork, move sideways and return to the alignment point. Each of 156 pieces scales with depth. The score measures camera displacement.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/anamorph.html) · [Rendering](../../src/screens/anamorph/scene.js) · [Interactions](../../src/screens/anamorph/app.js) · [Recording](../media/dimensions/anamorph-demo.webp)

### 61 · MOTION STUDY

Scrub the flip, compare tuck and pike and turn on the skeleton. A procedural rig follows a parabolic hip path with seven comparison poses. No athlete was recorded.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/kinetic.html) · [Rendering](../../src/screens/kinetic/scene.js) · [Interactions](../../src/screens/kinetic/app.js) · [Recording](../media/dimensions/kinetic-demo.webp)

### 62 · PHOTOGRAMMETRY

Select a camera and compare sparse, dense and mesh modes. A synthetic shell supplies known correspondences for closest-ray triangulation. Gaussian sprites illustrate splats without training a 3DGS model or ingesting photos.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/photogram.html) · [Rendering](../../src/screens/photogram/scene.js) · [Interactions](../../src/screens/photogram/app.js) · [Recording](../media/dimensions/photogram-demo.webp)

### 63 · DEPLOYABLES

Select the corridor, enable the envelope and vary the fold angle. Unit-length edges and 60° acute angles stay fixed. The sheet has zero thickness.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/crease.html) · [Rendering](../../src/screens/crease/scene.js) · [Interactions](../../src/screens/crease/app.js) · [Recording](../media/dimensions/crease-demo.webp)

### 64 · TIMBER JOINERY

Assemble nine timber courses, separate the layers and illuminate the load paths. Blender parts use procedural grain. Colour shows a schematic load, without structural analysis.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/dougong.html) · [Rendering](../../src/screens/dougong/scene.js) · [Interactions](../../src/screens/dougong/app.js) · [Recording](../media/dimensions/dougong-demo.webp)

### 65 · STELLAR PARALLAX

Select a star, swing to the side and move the epoch slider. Approximate distances come from the [Big Dipper](https://en.wikipedia.org/wiki/Big_Dipper#Stars) and [Orion](https://en.wikipedia.org/wiki/Orion_%28constellation%29#Stars) tables. Sky positions are stylized. Epoch drift is synthetic.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/parallax.html) · [Rendering](../../src/screens/parallax/scene.js) · [Interactions](../../src/screens/parallax/app.js) · [Recording](../media/dimensions/parallax-demo.webp)

### 66 · HYPERSPACE

Pause rotation, choose the 16-cell and move the W section. The model rotates in XW and YW, then projects into 3D. Gold lines trace face intersections. The torus is discretized.

[Scene](https://yinweinidongle.github.io/screen-picture-demo/hyperspace.html) · [Rendering](../../src/screens/hyperspace/scene.js) · [Interactions](../../src/screens/hyperspace/app.js) · [Recording](../media/dimensions/hyperspace-demo.webp)

## Reproduction

The [controls](../../src/shared/dimensions/exhibit.js) reuse the shared camera and rendering loop. Three Blender mesh libraries are included for the watch, timber and athlete, so building the site does not require Blender. See [assets](../assets.md#dimensions), [measurements](../performance.md#dimensions) and [credits](../licensing/dimensions-assets.txt).
