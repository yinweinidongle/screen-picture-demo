# VIZ / LAB — Interactive Dashboard Gallery

[Live gallery](https://yinweinidongle.github.io/screen-picture-demo/home.html) · [中文](../README.md) · [Contributing](../CONTRIBUTING.md)

Eighteen interactive scenes cover wind energy, a factory, population, inspection, agriculture, an automated workshop, a smart campus, a global relay network, a supercar wind tunnel, municipal operations, greenhouse vegetables, chili pepper cultivation, a night train arrival, an automotive assembly hall, a reservoir dam, a solar inspection flight, a rocket launch and recovery, and a smart building complex. The gallery shows actual page captures and runs one live preview at a time.

![Gallery of 18 dashboards with Lumina Park and Falcon Flight in the final row](media/home-preview.png)

[Explore Lumina Park](https://yinweinidongle.github.io/screen-picture-demo/lumina.html) at dusk. Select one of three buildings to inspect a cutaway floor, choose a room and switch its lights. Four virtual cameras overlook the gate, fountain, car park and skybridge. The landscape and traffic views use the same scene. All readings and controls are simulated locally. [Controls and implementation notes in Chinese](screens/lumina.md)

[Watch the 14-second recording](media/lumina-demo.gif) · [Full-resolution still](../assets/previews/lumina.webp)

[![Lumina Park recording showing the campus orbit, a cutaway floor, room lights, a virtual camera, sprinklers and traffic](media/lumina-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/lumina.html)

Follow Falcon 9 from the launch pad to first-stage recovery at sea. Select the landing burn (着陆点火) and switch to the onboard camera (箭载) at 0.25× to watch the deck approach as the legs unfold. Hover over the timeline to preview altitude and speed without seeking. The 108-second replay uses an illustrative trajectory and simulated readings. [Open Falcon Flight](https://yinweinidongle.github.io/screen-picture-demo/falcon-flight.html) · [Camera and data notes in Chinese](screens/falcon-flight.md)

[Watch the 13.75-second recording](media/falcon-flight-demo.gif) · [Full-resolution still](../assets/previews/falcon-flight.webp)

[![Falcon Flight recording from liftoff through stage separation and reentry to an onboard view of the landing deck and first-stage touchdown](media/falcon-flight-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/falcon-flight.html)

Follow the inspection drone over six rows of photovoltaic modules. The beam reveals each simulated thermogram on contact. Select a hotspot in the log to replay the detection. [Open Heliofield](https://yinweinidongle.github.io/screen-picture-demo/solar-patrol.html)

Start Lanchuan’s six-stop 3D tour from the live 3D overview to inspect the dam, reservoir, spillway, hoist, stilling basin and powerhouse. Switch to free orbit at any stop. A gate target drives a rate-limited hoist; the reported discharge and animated gate follow its actual lift. Hydrology and controls run locally. [Open the hydro works](https://yinweinidongle.github.io/screen-picture-demo/hydro-works.html) · [Spillway and stilling basin recording](media/hydro-spillway.webp) · [Controls and data](screens/hydro-works.md)

[![Three-dimensional reservoir, dam and spillway with water monitoring instruments](../assets/previews/hydro-works.webp)](https://yinweinidongle.github.io/screen-picture-demo/hydro-works.html)

WERKRAUM follows two production lines through seven camera views. Pause during a paint pass or door fitment, switch stations and compare the deposited coating, skid displacement and six robot joint angles at that same instant. The readings come from the running model. The 15.5-second recording speeds up the paint, door and lift sequences. [Open the assembly hall](https://yinweinidongle.github.io/screen-picture-demo/assembly-hall.html) · [Controls and data](screens/assembly-hall.md)

[![Recorded assembly hall showing a weld, paint application, door fitment and chassis lift](media/assembly-hall-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/assembly-hall.html)

At Wangshu Station, follow the WS 700 using the four camera buttons at the bottom of the scene or scrub the velocity curve and inspect the holographic scan in free orbit. The speed trace, deceleration histogram, track locator and hologram phase dial follow the same 19-second arrival as the train. [Open Wangshu Station](https://yinweinidongle.github.io/screen-picture-demo/wangshu-station.html)

Chili Monitor displays a rotatable pepper plant with translucent leaf veins and ripening fruit. Select a plot to inspect its simulated environmental readings and irrigation valves. [Open Chili Monitor](https://yinweinidongle.github.io/screen-picture-demo/chili-monitor.html)

Verdant Observatory pairs a rotatable tomato specimen with simulated greenhouse telemetry, irrigation and warehouse records. Switch between vein imaging and daylight to inspect the same plant. Select a greenhouse to see what share of its distribution network uses constant-temperature, ambient or cold storage. [Open Verdant Observatory](https://yinweinidongle.github.io/screen-picture-demo/verdant-lab.html) · [Watch the recording](media/verdant-lab-demo.gif)

Civic Pulse follows drainage, roads, lighting and sanitation across six Fuzhou districts. Select a branch on the three-dimensional tree to inspect its service, or open a work order to follow its response history. The data comes from a reproducible municipal simulation. [Open Civic Pulse](https://yinweinidongle.github.io/screen-picture-demo/civic-pulse.html) · [Watch the recording](media/civic-pulse-demo.gif)

AERO / LAB puts Arion Digital’s Lamborghini Aventador in a photographic HDR studio. Try the illustrated livery, follow the silver wind ribbons over the roof, or orbit the car as coloured tunnel lights sweep across the lacquer. On the three-lane test road, pairs of short cyan dashes travel outwards in waves. Each dash disappears against the first vehicle or guardrail it reaches. The car evaluates five seconds of predicted traffic to choose a route, drawn in blue and violet. Reset mixed traffic to run a different encounter. Self-contained GLBs can also be opened locally. [Open AERO / LAB](https://yinweinidongle.github.io/screen-picture-demo/aero-lab.html) · [Watch the demo](media/aero-lab-demo.gif) · [Controls and credits](screens/aero-lab.md)

Orbital Relay uses Three.js and TSL to render Earth's day and night sides, drifting clouds and luminous signal trails. Select one of six ground stations to follow its links and inspect simulated throughput and latency. [Open Orbital Relay](https://yinweinidongle.github.io/screen-picture-demo/earth-link.html) · [Rendering notes and captures](screens/earth-link.md)

Factory details: [English rendering guide](screens/factory.en.md).

The three new operations dashboards adapt owner-authorized procedural scenes from [big-screen-astra](https://github.com/yinweinidongle/big-screen-astra), with redesigned layouts, responsive charts, keyboard controls and lightweight fallbacks. See [implementation and provenance](astra-cases.md).

## Run locally

Install Node.js 22+ and Python 3.10+; CI uses Node 24 and Python 3.13.

```bash
git clone https://github.com/yinweinidongle/screen-picture-demo.git
cd screen-picture-demo
npm ci
npm run setup
npm run dev
```

Open `http://127.0.0.1:5173/home.html`. Source changes rebuild automatically; refresh to view them. `npm run setup` creates a project-local Python environment with the pinned Pillow version.

`npm run build` produces `dist/` with hashed, locally hosted web resources, `dist/standalone/` with embedded offline HTML, and a source ZIP. `npm start` serves an existing build. Use `npm run check`, `npm test`, `npm run format:check` and `npm run test:browser` before a PR. Install Chromium first with `npx playwright install chromium`.

Sources are in `src/screens/<id>/`; gallery metadata lives in `config/screens.json`. Run `npm run new:screen -- solar` for a registered starter. See [architecture](architecture.md), [the contribution guide](../CONTRIBUTING.md), and [the roadmap](../ROADMAP.md). Small improvements to charts, shaders, models, accessibility, tests and documentation are welcome.

Original code, procedural geometry and the factory grid use the MIT license. Maps and terrain come from public-domain Natural Earth data. Solar System Scope provides Orbital Relay's day, night and cloud textures under CC BY 4.0. Generated decoration, third-party software and composite previews have separate provenance. Controls and statistics are simulated. [Code license](../LICENSE) · [Third-party notices](../THIRD_PARTY_NOTICES.md)
