# Wind rendering measurement

Measured on 2026-10-20 in the same desktop in-app Chromium browser, 1280×720, device scale factor 1, default G1029 camera (`yaw=-0.720`, distance `19.80`), running, wire/explosion/flow off. These are renderer counters, not a claim about every device's frame rate.

| Counter                       |  Before |             After |
| ----------------------------- | ------: | ----------------: |
| Draw calls per rendered frame |     493 |               131 |
| GPU geometry objects          |     379 |                92 |
| Rendered triangles            | 114,368 |           114,356 |
| Instanced repeated parts      |       0 | 381 in 20 batches |

Shared box/cylinder/ring geometries and parent-local instancing reduce repeated submissions for bolts, fins and support details. The triangle count is nearly unchanged; the tiny difference comes from replacing the reference monogram with original branding. Glass, selected parts, outline children, animated group transforms and exploded assembly remain separate.

Reproduce by building and opening `wind.html` in a fixed viewport, waiting for `#wind-3d-canvas[data-ready=true]`, and reading its `data-draw-calls`, `data-geometries`, `data-triangles`, `data-instance-batches` and `data-instanced-parts`. Counters are exposed for diagnostics, not as product UI. Wire and flow modes naturally produce different counts. The browser test guards against a default-view regression above 300 calls, with software WebGL in CI.

Use a consistent camera, viewport, model state and browser when comparing. FPS varies with GPU, thermal state and tab visibility; no cross-device FPS improvement has been asserted. Factory/globe quality tiers, context restoration and visual golden baselines are still planned.

## Voyage

The [twelve scenes](screens/voyage.en.md) expose counters on the page's `main` element. These measurements use a 1280 × 720 CSS viewport, device scale factor 1, Chromium with WebGL 2, reduced motion and each scene's initial simulation time. To repeat them, build the site and open `<id>.html?hold=1` with reduced motion enabled. Wait for `main[data-renderer="webgl"]`, select each camera with keys 1–5 and wait for two animation frames before reading `data-draws` and `data-triangles`.

The five numbered columns count draw calls per rendered frame. The last column gives the highest triangle count among these five samples. The [stage](../src/shared/voyage/stage.js) resets the renderer counters before updating the scene and reads them after all render passes, including any reflections, shadows and post-processing. Counts vary with visibility, time, graphics support and camera input.

| Scene         |   1 |   2 |   3 |   4 |   5 | Peak triangles |
| ------------- | --: | --: | --: | --: | --: | -------------: |
| `tideport`    | 291 | 278 | 198 | 189 | 284 |        718,524 |
| `flux-core`   |  44 |  59 |  70 |  35 |  46 |        166,848 |
| `blue-abyss`  | 101 |  47 |  98 |  27 |  99 |        344,128 |
| `skyport`     | 159 | 156 |  71 | 146 | 131 |        293,868 |
| `strata`      |  77 |  77 |  46 |  54 |  77 |        197,956 |
| `cyclone`     |  15 |  12 |   9 |  15 |  15 |         81,006 |
| `wafer-fab`   | 146 | 164 | 156 | 144 | 125 |        129,880 |
| `orbital-lab` | 167 | 167 | 158 | 156 |  47 |        187,540 |
| `subterra`    | 163 | 145 |  34 |  68 |  45 |        335,602 |
| `wind-shelf`  | 105 | 171 |  94 |  69 | 126 |        473,144 |
| `cargo-grid`  | 262 | 223 | 224 | 194 | 186 |        181,144 |
| `stadium`     |  94 |  74 |  84 | 133 |  83 |        492,818 |

[Motion batching](../src/shared/voyage/fabric.js) combines compatible meshes attached to different moving parents. It keeps the original pivot transforms and updates instance matrices in place. Comparing the earlier development build to these captures, Offshore Wind's array view dropped from 551 to 171 calls at 426,680 triangles. Subterra's street view dropped from 282 to 145 at 335,602 triangles. Tideport's yard view fell from 585 to 284, including new wheel detail in the final build.

Larger batches can submit more triangles when only part of an assembly is in view. Offshore Wind's opening view rose from 409,736 to 473,080 triangles as calls dropped from 312 to 105. Compare GPU frame times on the target hardware before increasing batch sizes further. These counters alone cannot establish a frame rate.

## Prism

The [Prism collection](screens/prism.en.md) uses the same counters as Voyage. These measurements come from the standalone pages at 1280 × 720 with a scale factor of 1 and reduced motion enabled. Chromium used WebGL 2 through ANGLE Metal on an Apple M5. Each sample includes rendering passes for the selected scene and excludes the HTML controls, SVG paths and 2D charts.

| Scene         |   1 |   2 |   3 |   4 |   5 | Peak triangles |
| ------------- | --: | --: | --: | --: | --: | -------------: |
| `pulse`       |  13 |  14 |  14 |  13 |   7 |        245,386 |
| `caldera`     |   8 |   8 |   8 |   8 |   9 |        181,670 |
| `singularity` |   5 |   5 |   5 |   5 |  20 |         30,884 |
| `floe`        |  49 |  28 |  49 |  49 |  51 |        444,012 |
| `resonance`   |  33 |  27 |  27 |  40 |  28 |         80,676 |
| `optica`      |  86 |  86 |  20 |  59 |  74 |        110,510 |
| `descent`     | 195 | 140 |  98 | 145 | 145 |        666,914 |
| `span`        |  67 |  65 |  67 |  67 |  61 |        503,252 |
| `relic`       |  42 |  37 |  36 |  30 |  42 |         78,286 |
| `canopy`      |  87 |  12 |  69 |  21 |  43 |        719,664 |
| `selvedge`    |   9 |   9 |   9 |   7 |   9 |         61,162 |
| `orderflow`   |  39 |  39 |  25 |  39 |   6 |        107,134 |

To reproduce these readings, open `dist/standalone/<id>.html?hold=1` after a build, wait for `main[data-renderer="webgl"]` and the local font, then press keys 1 through 5. Allow two animation frames after each change, with the default panels open. Record `main.dataset.draws` and `main.dataset.triangles` and take the maximum of the five triangle counts.

Scene costs vary with the camera. For example, the forest overview submits many small leaves, the cloth solver performs constraint iterations on the CPU and the black hole evaluates light paths in a fragment shader. Draw counts alone cannot predict frame times. The stage can reduce the internal render resolution as frame times increase. The fixed camera images on devices without WebGL are excluded from these measurements.

## Frontier

The [Frontier scenes](screens/frontier.en.md) use the same sampling procedure as Prism. These figures were recorded in standalone Chromium at 1280 × 720, DPR 1, with reduced motion enabled on an Apple M5 using ANGLE Metal. Columns 1–5 give WebGL draw calls for single frames after settling at each camera. The last column gives the highest submitted triangle count among them.

| Scene             |   1 |   2 |   3 |   4 |   5 | Peak triangles |
| ----------------- | --: | --: | --: | --: | --: | -------------: |
| `ice-array`       |  16 |  16 |  16 |  15 |  71 |         15,046 |
| `moire`           |  13 |  12 |  15 |  10 |  17 |        255,902 |
| `transit`         |   7 |   7 |   7 |   8 |   7 |         18,186 |
| `connectome`      |  18 |  17 |  18 |  18 |  18 |             10 |
| `attosecond`      |  55 |  33 |  50 |  45 |  55 |         70,612 |
| `heliostat`       |  61 |  54 |  36 |  51 |  60 |        285,508 |
| `electrolyzer`    |  47 |  47 |  21 |  13 |  22 |         48,734 |
| `carbon-vault`    |  61 |  61 |  62 |  46 |  52 |        110,248 |
| `refinery`        |  61 |  52 |  55 |  61 |  60 |        132,046 |
| `ion-cell`        |  33 |  33 |  12 |  12 |  12 |         74,652 |
| `research-engine` |  31 |  31 |  31 |  30 |  55 |         26,242 |
| `sky-city`        |  94 |  46 |  84 |  87 |  80 |        333,934 |

The graph in Connectome and the detectors in Ice Array mostly draw lines and points. Triangle counts exclude those primitives. The city’s canal uses a separate reflection pass over selected layers. The station camera hides the outdoor city. Sun Tower renders 9,426 mirrors using instancing. Only mechanisms near the camera use articulated geometry, adding at most one draw call. The far overhead view skips this pass. Hydrogen hides the plates outside each close-up.

For an animation check, open each standalone scene separately, allow ordinary motion and leave the controls at their defaults. Verify the WebGL drawing-buffer size before and after sampling. A slower device may render fewer internal pixels than the viewport. The gallery preview also has a smaller pixel budget and caps its update rate. Compare frame intervals on the display hardware that will run the show.

## Dimensions

Full web builds share ECMAScript modules across Voyage, Prism, Frontier and Dimensions. On the earlier 66-screen build the entry scripts for those 48 pages totalled 36,337,978 bytes when built individually. Shared chunks and screen entries together totalled 1,633,647 bytes before transfer compression. These figures exclude static images, styles and the common runtime. Each offline page still embeds its dependencies so it opens directly from disk.

The table records one local run of the [twelve scenes](screens/dimensions.en.md). Each standalone page opened offline in Chromium on an Apple M5 using ANGLE Metal. The viewport was 1920 × 1080 at device scale 1. All default cameras retained a 1920 px drawing buffer width. The sample started 950 ms after the scene and fonts were ready and lasted 3.6 seconds with normal motion enabled.

To measure cadence, count animation frames containing WebGL draws and compute the time between consecutive draws using animation timestamps. The 95th percentile is a frame interval, independent of GPU execution time. The two rightmost columns come from the last published renderer counters on the main element. They include post-processing. Point clouds, lines and shader work such as volume sampling contribute little to triangle counts.

| Initial view   | Drawn frames/s | p95 interval (ms) | Draw calls | Triangles |
| -------------- | -------------: | ----------------: | ---------: | --------: |
| `calibre`      |             30 |              33.4 |        138 |   179,146 |
| `drone-ballet` |             30 |              33.4 |         11 |    12,182 |
| `cenote`       |             30 |              33.4 |         10 |   143,374 |
| `tomogram`     |             30 |              33.4 |          8 |        22 |
| `murmuration`  |             30 |              33.4 |          8 |    39,610 |
| `anamorph`     |             30 |              33.4 |         16 |    40,682 |
| `kinetic`      |             30 |              33.4 |        155 |    28,348 |
| `photogram`    |             30 |              33.4 |         34 |     1,114 |
| `crease`       |             30 |              33.4 |         11 |       334 |
| `dougong`      |             30 |              33.4 |         68 |    40,060 |
| `parallax`     |             30 |              33.4 |          9 |       138 |
| `hyperspace`   |             30 |              33.4 |          9 |     7,418 |

The test environment delivered 30 frames per second for every initial view. This is an observed cadence for that run. Allow for differences in display refresh rate, resolution, browser and camera. Repeat with the intended device, especially during close-ups, full-screen playback and camera transitions.

## Atelier

The six [Atelier scenes](screens/atelier.en.md) ran separately in offline Chromium with ANGLE Metal on an Apple M5. Both runs used the initial camera, default motion and a device scale factor of 1. The canvas kept the full viewport resolution at 1280 × 720 and 1920 × 1080.

| Scene      | FPS at 720p | FPS at 1080p | p95 at 1080p (ms) | Draw calls | Triangles |
| ---------- | ----------: | -----------: | ----------------: | ---------: | --------: |
| `medusa`   |          60 |           60 |              16.8 |         46 |   152,824 |
| `turbofan` |          60 |           60 |              16.7 |        182 |   292,360 |
| `saturn`   |          60 |           60 |              16.7 |         13 |    54,970 |
| `foiling`  |          60 |           60 |              16.8 |         79 |   158,670 |
| `dahlia`   |          60 |           60 |              16.7 |         53 |   267,166 |
| `coaster`  |          60 |           60 |              16.7 |        165 |   451,670 |

To sample the same way, open a standalone page and let WebGL initialize. Wait another 950 ms, then record animation frame timestamps for 3.6 seconds. Include only frames with WebGL draw calls, including instanced draws. Compute the 95th percentile of consecutive timestamp differences. Read the final `data-draws` and `data-triangles` values on `main` and verify the drawing buffer width. These intervals reflect the local display cadence. Sustained frame rates may differ on mobile devices, on other GPUs and during camera moves.
