# Asset provenance and regeneration

`assets/manifest.json` tracks runtime asset paths, SHA-256, permission status and source identifiers. `config/asset-sources.json` records the download URLs, checksums, providers and permission evidence for Natural Earth, Solar System Scope, Poly Haven, NYC Open Data and USGS 3DEP.

## Current map and texture permissions

The JSON files under `assets/geo/`, the population globe's textures and the relief map derive from public-domain Natural Earth data. The population globe's city lights are an illustration derived from populated places. The factory grid is original procedural material under MIT. Orbital Relay, Storm Atlas and Orbital Lab share three 2K equirectangular JPEGs by Solar System Scope for day, night and cloud layers. The pages and exports credit the publisher and describe the adaptations. [Original textures](https://www.solarsystemscope.com/textures/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Natural Earth geometries follow the upstream dataset's generalized boundaries. Admin-1 regions for Taiwan, Hong Kong and Macao are dissolved into the existing demo groups; other names are mapped to stable display identifiers. A shared-edge simplification at 0.018° keeps adjacent borders aligned. The outline is dissolved from the same polygons. The relief retains the existing Mercator extent and design dimensions so material placement, glow, side depth and hover coordinates remain aligned.

## Reproduce from verified archives

Optional requirements: **Python 3.12+**, curl and the normal project environment. Rendering/building the committed site still uses only the standard requirements.

```bash
npm run setup
.venv/bin/python -m pip install -r requirements-assets.txt
.venv/bin/python scripts/prepare_assets.py
npm run build
```

On Windows use `.venv\Scripts\python.exe`. The generator stores downloads in ignored `.local/asset-sources/` and verifies every SHA-256 before processing. An offline repeat uses `--offline --cache /path/to/verified/archives`. Cached filenames use the source identifier with the original `.zip` or `.jpg` extension.

The generator rebuilds the 34-region GeoJSON, merged outline and world background, colour-adjusts the day texture, calculates a normal/detail field, renders illustrative city emission, reprojects relief with bilinear sampling, and generates a periodic factory grid. Upstream versions differ between themes. In particular the relief archive identifies itself as 2.0.0 despite its download page's 3.2.0 label; the archive checksum is authoritative.

The generator updates the checksums of the files it owns. For a separately captured preview, compute its new hash with `python -c "import hashlib,pathlib; print(hashlib.sha256(pathlib.Path('assets/previews/population.webp').read_bytes()).hexdigest())"` and update only that inventory row after reviewing its source.

After an intentional change, update inventory checksums, validate permissions and inspect both map screens, factory day/night, Home and offline exports. `npm test` checks paths, source permissions, checksums, province coverage and the absence of retired asset bytes. Do not silently update a source checksum merely to make a download succeed; review the new provider/version first.

## Other art and previews

The transparent population header and factory fallback illustration remain existing ImageGen-generated project art. They are separate from the cleared geographic sources and the code MIT grant. See [third-party notices](../THIRD_PARTY_NOTICES.md). The old generated grid has been replaced with reproducible original geometry in a texture.

Preview images and GIFs are recordings of actual pages. Population GIF intentionally shows continuous globe rotation; inspection GIF intentionally shows province hover and tooltip changes. Keep these focused, without mode switching or dialogs. Raw frames belong under ignored `.local/`; commit final optimized assets. Ensure all textures have loaded before recording. Capture real PNG/WebP bytes rather than renaming JPEG files.

## README and link previews

Run `node scripts/capture-gallery-covers.mjs` after updating the gallery. The script reads the count and preview paths from the registry, renders the README cover and Pages share image in Chromium, and records their hashes in [the capture manifest](media/capture-manifest.json). Check both crops after changing the selected scenes. Update the counts in both READMEs and the repository description when the collection grows.

The VIZ / LAB contributors made the layouts in `media/gallery/` from this project's browser captures. The artwork and recordings retain the [source scenes' credits and licenses](../THIRD_PARTY_NOTICES.md). Both READMEs use the same loops. Readers who prefer reduced motion see the static gallery cover and scene previews.

To refresh the animated gallery, install the project's dependencies and Chromium, then run the commands below. When FFmpeg with `libwebp_anim` is on your PATH, it encodes the animation. Otherwise Chromium encodes the WebP frames and the local recording script assembles the loop. Use a WebGL-capable browser. The reel captures the actual drone choreography, black hole and watch in immersive mode. Most cards sample GIF and WebP recordings listed in the capture manifest. [Map replay](../scripts/replay-maps.mjs) records the globe drag and province hovers directly in the Earth Link and Inspection pages. The script adds captions, checks that each result is animated and updates the SHA-256 entries.

```sh
npm run build:standalone
node scripts/record-gallery.mjs                 # Full reel and all cards
node scripts/record-gallery.mjs showreel wind  # Only the reel and the wind turbine card
```

## Voyage gallery captures

The [Voyage guide](screens/voyage.en.md) lists scenes 19 through 30. See the [source credits](licensing/voyage-assets.txt) for the models, skies, Earth imagery, terrain and typeface. The covers, fallback views and GIFs are recorded from those scenes. No scene needs a GIF at runtime.

After installing project dependencies, run these commands to refresh a single scene’s stills.

```bash
npx playwright install chromium
npm run build -- --target skyport
npm run capture:voyage -- skyport
npm run build -- --target skyport
```

The [capture script](../scripts/capture-voyage.mjs) opens the embedded file offline in Chromium with reduced motion. A 1920 × 1080 screenshot becomes `assets/previews/<id>.webp`. The script hides the instruments, visits all five cameras and renders each again at a portrait aspect ratio. Each row in `assets/art/<id>-views.webp` is a 960 × 540 landscape view beside a 324 × 540 portrait view. WebGL 2 must render successfully to capture a scene. The script refreshes the asset and preview checksums. Rebuild afterwards to embed the new images.

Pass several IDs to process selected scenes in order. To refresh the whole collection, make a complete build, run `npm run capture:voyage` without arguments and rebuild. Browser, font and graphics differences can affect the output. Review the images before committing.

After rebuilding the changed covers into Home, run `npm run capture:voyage -- --gallery` to refresh the [contact sheet](media/voyage/overview.webp), desktop and mobile Home screenshots and their hashes. This command reads the standalone gallery offline. Make a final build to include the new documentation images. The GIFs in `docs/media/voyage/` show edited, accelerated sequences recorded from the standalone pages at 1280 × 720 and encoded at 736 × 414. The [capture inventory](media/capture-manifest.json) records the file hashes.

## Prism

The [scene notes](licensing/prism-assets.txt) cover the original models, local Web Audio synthesizer, simulation references and reused CC0 rock material. The [generation log](licensing/prism-prompts.txt) records the original instructions for the five WebP resources under `assets/art/prism/`. The concert console, bridge fascia, porcelain label and fabric trim sit behind live HTML controls. Canopy instances its transparent branch in the 3D scene. The five generated images are separate from the MIT license on the code.

Run `npm run capture:prism` after a build to capture all twelve covers and landscape/portrait pairs from the standalone pages. The optional ID works like `npm run capture:prism -- floe`. The capture hides overlays while retaining each camera's projection. Selvedge uses its atlas in its thumbnail navigation, so build and recapture `selvedge` once more after an atlas change. Rebuild before `npm run capture:prism -- --gallery` to refresh [the contact sheet](media/prism/overview.webp) and both Home screenshots.

The GIFs in `docs/media/prism/` are edited recordings of these local pages. The demo covers, fallback strips and clips inherit the terms of the materials in the scene. The controls, SVG trails, diagrams and readings are generated at runtime.

## Frontier

The [Frontier guide](screens/frontier.en.md) covers scenes 43 through 54. [Source notes](licensing/frontier-assets.txt) describe the procedural geometry, textures, code and synthetic readings. All capture commands use the installed Chromium and self-contained local pages. They require a working WebGL 2 renderer. Run the following commands in order so the gallery, previews and manifest contain the same revision.

```sh
npm run build
npm run capture:frontier
npm run build -- --target heliostat
npm run capture:frontier -- heliostat
npm run build
npm run capture:frontier -- --gallery
npm run record:frontier -- heliostat
npm run build
```

The second Sun Tower capture places the updated five-view strip in its camera buttons. The gallery command generates a [desktop contact sheet](media/frontier/overview.webp), [portrait sheet](media/frontier/portrait.webp), [landscape sheet](media/frontier/landscape.webp) and both Home screenshots. It checks the embedded covers against the source images before writing a sheet. For Home pages taller than 8,192 CSS pixels it captures successive viewports, then joins the rows in a software canvas. The media tests check that the page header never repeats at a texture boundary.

To update one recording, replace `heliostat` with another screen ID. Omit the ID to process the collection sequentially. The [recorder](../scripts/record-frontier.mjs) advances the page clock, activates real UI controls and records the 1280 × 720 viewport. It uses selected cuts and time scaling. It encodes an infinite 736 × 414 WebP loop at 12 frames per second, decodes every frame to check the file and updates the [capture inventory](media/capture-manifest.json). Review the motion visually as well. The gallery loads stills on demand and never downloads these documentation clips at startup.

## Dimensions

The [twelve screens](screens/dimensions.en.md) build from the committed assets. Three scenes use small GLB part libraries. The watch assembles its movement in the browser, the athlete uses an articulated rig and the brackets form a nine-layer assembly. The other scenes generate geometry, volume data and textures at runtime. The [asset notes](licensing/dimensions-assets.txt) describe their provenance.

Only rebuild the mesh libraries when changing their geometry. The optional generator was tested with Python 3.13 and `bpy==5.3.1` in a separate environment. Run `python scripts/prepare_dimensions.py` there, inspect the meshes, then update the three model checksums in `assets/manifest.json`. The normal build bundles the GLBs locally.

To regenerate the media, install the project's Chromium browser and run the commands below from the repository root. Each capture reads the built standalone pages. Rebuild between the individual pages and the gallery so that the Home captures include the new covers.

```sh
npm run build
npm run capture:dimensions
npm run build
npm run capture:dimensions -- --gallery
npm run record:dimensions
npm run build
```

A screen ID after `--` limits page captures or recordings to a specific screen. The scripts update the capture checksums. Commit the changed files and matching manifests together. For the portable gallery alone, use `npm run export:dimensions`.

## Atelier

The [six scenes](screens/atelier.en.md) generate their models, materials and animation locally. Their [asset notes](licensing/atelier-assets.txt) list physical references, simulation limits and bundled fonts. Each cover and animated WebP comes from an actual browser rendering. Each fallback atlas holds one landscape and one portrait still for each of five cameras.

After installing dependencies and Chromium, run these commands in order. Capture and recording tasks update a shared manifest, so let each command finish before starting the next.

```sh
npm run build
npm run capture:atelier
npm run build
npm run capture:atelier -- --gallery
npm run record:atelier
node scripts/capture-gallery-covers.mjs
node scripts/record-gallery.mjs showreel
npm run build
```

For a single screen, use `npm run capture:atelier -- medusa` or `npm run record:atelier -- medusa`. The gallery step also captures the full desktop and mobile home pages. When FFmpeg is available, the script reduces those two long PNGs to indexed colour at the original resolution. Without it, the screenshots keep their original RGB encoding. Commit the previews, stills, recordings and corresponding inventories together. Run `npm run export:atelier` for a separate offline bundle.

## Atlas

The [two interactive maps](screens/atlas.en.md) read the committed numerical packs in `assets/geo/`. The [source notes](licensing/atlas-assets.txt) list each provider, extraction date, changes and use limitations. Normal development and the offline downloads require no live tiles, accounts or GIS tools.

To refresh the geography, first install the optional asset requirements above. Then run `.venv/bin/python scripts/prepare_atlas.py`. A repeat from a verified cache accepts `--offline --cache /path/to/cache`. The four inputs are `footprints.geojson`, `streets.geojson`, `tracts.geojson` and `usgs.tif`. The generator validates pinned hashes, writes the two binary packs and updates their inventory rows. The provider endpoints can change. Review any new snapshot, source terms, geometric changes and tests before updating a pin.

To update the captures, run the following commands in order. Each one uses the previous build or the shared capture manifest. The Atlas gallery step also refreshes the desktop and mobile Home screenshots.

```sh
npm run build
npm run capture:atlas
npm run build
npm run capture:atlas -- --gallery
node scripts/capture-gallery-covers.mjs
npm run record:atlas
node scripts/record-gallery.mjs manhattan rainier earth-link inspection
node scripts/record-gallery.mjs medusa turbofan saturn foiling dahlia coaster showreel
npm run build
```

To work on a single map, pass its ID after `--`, for example `npm run record:atlas -- rainier`. Check the reduced-motion cover, the loop in both READMEs and the corresponding standalone page. Commit captures and manifests together.
