# Habagat 3D — Living Barangay Flood-Defense Builder

A cozy 3D Filipino barangay builder and terrain-driven flood-defense simulator. Shape coastlines and canals, customize every home and landmark in the Design Studio with Bayanihan upgrades and neighborhood specializations, then test your defenses against Typhoon Signals #1–#4.

**Live Demo (GitHub Pages):** [https://clark2405.github.io/habagat-flood-playground/](https://clark2405.github.io/habagat-flood-playground/)

![Habagat 3D — Sunset Diorama Showcase](docs/screenshots/after-showcase.png)

## Before vs. After Graphics Overhaul (Crisp Diorama)

The Three.js rendering pipeline defaults to **Crisp Diorama** — a handcrafted floating **96 × 64** cutaway coastal diorama slab over a soft studio backdrop, with clean tactile architecture, continuous cut-stone quays and oak railings, recessed waterfront stairs, arched oak bridges, sculptural cloud trees, curved coconut palms, and translucent turquoise cutaway water walls (zero ink outlines by default; cycle between **Crisp Diorama**, **Diorama Tilt**, **Storybook Ink**, and **Soft Pastel** anytime):

| Before | After (Crisp Diorama) |
| :---: | :---: |
| ![Before graphics overhaul](docs/screenshots/before-graphics.png) | ![After graphics overhaul](docs/screenshots/after-graphics.png) |

**What changed under the hood:**
- **Floating Cutaway Diorama Slab (`src/ThreeCanvas.jsx`)**: full `96 × 64` playable block floating cleanly over a warm cream studio backdrop (`#fbf5ea`) with closer tabletop framing (`[132, 96, 113]`), a deeper soft studio drop shadow and shadow catcher, warm sandstone earth cutaway walls with a turf/sand lip, luminous translucent turquoise glass water walls with bright aqua meniscus, and outer infinite terrain/trees hidden for a crisp tabletop miniature silhouette.
- **4 Coherent Handcrafted Barangay Communities (`src/barangayData.js`)**: `applyBarangayStarterLayout` sculpts custom terrain, waterways, bridges, quays, plazas, and street networks across **all 4 scenarios** (`Brgy. Dalampasigan`, `Brgy. Ilog Luntian`, `Brgy. Kalye Siete`, and `Brgy. Pulo Amihan`). Every barangay launches `N/N dry` with connected cobblestone/asphalt streets, arched oak bridges, waterfront piers, curated plaza market stalls, West & East pocket beach stone curbs, and 3 distinct harbor vessel classes (white outrigger bangkas, wheelhouse fishing launches, and hollow painted wooden row skiffs) encircled by animated white water ripple rings.
- **Watertight Stone Quays, Railings & Stairs (`src/ThreeCanvas.jsx`)**: two-pass `quayMap` auto-generates tight limestone quay embankments along paved waterfront banks with neighbor-connected oak railings (zero orphan posts/bars) and recessed stone stairways seated flush to the shoreline across all 4 maps.
- **Procedural Tactile Texture Atlas (`src/proceduralTextures.js`)**: cached tileable `<canvas>` albedo and bump maps for troweled plaster, brightened sunlit barrel clay roof tiles (`#DF7447`), corrugated GI sheets, layered nipa thatch, woven sawali matting, warm limestone stone quays, golden-oak timber planks, and sky-tinted reflective window glass with muntins.
- **Architectural Redesign & 5 House Variations (`src/buildingFactory.js`)**: bold ~1.42× toycraft footprints, ceramic roof-matched ridge caps & slim verge trims (no harsh white stripes), selective attic dormers (`Lv.3+` / wide 2F+ non-chapel roofs), and 5 deterministic house variations (**side annex wing**, **open timber lean-to porch + rain barrel**, **exterior masonry side stairway**, **twin archway arcade**, and **front stoop bench**), plus cedar balconies with flower boxes, striped awnings, a whitewashed Kapilya bell tower, deep seabed pier pilings, and a sandstone basketball court (`#D2B28E`).
- **Sculptural Foliage & Water (`src/foliageFactory.js`, `src/ThreeCanvas.jsx`)**: `CatmullRomCurve3` curved coconut palms with arched broad fronds, puff-normal pillowy cloud trees and mangroves with warm backlit lift and subtle ground contact shadow discs, smooth shoreline boulders, saturated turquoise shallow-to-deep water with feathery beach surf curls and caustics, and dry-land/bridge-constrained residents.
- **Selective GBuffer & Photo Studio**: excludes water, mangroves, scatter props, and cutaway water walls from GTAO/ink edge detection, paired with **Diorama Tilt** 5-tap focus blur and pettable Askal dogs, Itik ducks, and Carabao.

## All 4 Handcrafted Barangay Scenes

| Brgy. Dalampasigan (Coastal Harbor) | Brgy. Ilog Luntian (River Watershed) |
| :---: | :---: |
| ![Brgy. Dalampasigan](docs/screenshots/after-graphics.png) | ![Brgy. Ilog Luntian](docs/screenshots/scene-ilog-luntian.png) |
| **Brgy. Kalye Siete (Heritage Estero)** | **Brgy. Pulo Amihan (Twin Coral Atoll)** |
| ![Brgy. Kalye Siete](docs/screenshots/scene-kalye-siete.png) | ![Brgy. Pulo Amihan](docs/screenshots/scene-pulo-amihan.png) |

## Photo Studio

![Habagat 3D — Photo Studio](docs/screenshots/photo-studio.png)

Press **`H`** (or click the camera icon) to enter the **Photo Studio** with live Day / Sunset / Night toggles, **Sun Angle** azimuth (`0–360°`), **FOV** lens zoom (`26–58°`), **Tilt-Shift** focus blur, and an optional warm oat-paper **Polaroid Frame** stamp with barangay caption on PNG export.

---

## Features

### 4 Filipino Barangay Scenarios & Cluster Saves
- **Brgy. Dalampasigan** — Coastal harbor village with winding canal, stone quays, recessed stairs, 2 arched oak bridges, 2 piers, 3 pavilions, sandstone court, and **18** street-facing homes (`18/18 dry`).
- **Brgy. Ilog Luntian** — Highland serpentine river & west creek tributary with bioswale terraces, mangroves, 3 oak bridges, retention pond, dock, and **17** riverside homes (`17/17 dry`).
- **Brgy. Kalye Siete** — Heritage urban estero district with twin perpendicular canals, brass floodgate, solar pump station, cobblestone quays, Plaza Mayor, 3 bridges, and **22** townhomes & civic buildings (`22/22 dry`).
- **Brgy. Pulo Amihan** — Twin coral lagoon island & east islet linked by a curving strait footbridge, lighthouse tip, stilts over turquoise shallows, 2 docks, cabana boardwalk, seawall, and **16** homes (`16/16 dry`).
- Persistent browser saves across all 4 barangays via the **Cluster Overview** modal, plus `.json` export/import (including saved user blueprints) and shareable `#map=` links.

### Grouped HUD Controls & Quick Guide
- **4 Labeled Control Groups (Desktop & Mobile)**:
  1. **Barangay Status (Top-Left)** — Scenario switcher & save manager dropdown, Star Rank, Sandbox/Budget toggle, and labeled community vitals (`Dry`, `Pop · Shelter`, `Morale`, `Water`).
  2. **Next Goal & Neighbor Requests (Left)** — Focuses on your #1 chapter objective (expandable to 3), alongside clearly labeled **`Request`** and **`0/13`** buttons.
  3. **Overlays, Sky & View, Photo, Guide & Menu (Top-Right)** — Clean dropdown popovers for **`Overlays`** (with 1-line explanations), **`Sky & View`** (Camera Angle, Time of Day, Fiesta & 3D Art Style), **`Photo`**, **`Guide`** (3-step Quick Guide & shortcuts), and **`Menu`** (Sound, Cluster Saves, Share & Reset).
  4. **Weather & Typhoon + Live/Build Dock (Bottom)** — Left pod groups Pause/Speed, Rain slider, and **`Test Sig 1–4`** buttons; right dock unifies **`Live | Build`**, **`Inspect` / `Terrain & Paths` / `Homes & Civic` / `Flood Defense`** (with a contextual drawer that closes when idle), and **`Undo / Redo`**.
- **Captain's Clipboard & 4 Barangay Signature Directives**: organized across 3 progression chapters (**`Ch. 1 · Cozy Community`**, **`Ch. 2 · Sponge & Surge Defense`**, **`Ch. 3 · Typhoon Mastery`**), each with a unique `★` directive (`Dalampasigan Harbor Shield`, `Luntian Watershed Terraces`, `Kalye Siete Estero Network`, `Pulo Amihan Atoll Sanctuary`) awarding **+₱2,500** and triggering an automatic Fiesta celebration.
- **Barangay Council Dispatch (`src/dispatchData.js`)**: click **`Request`** on the Next Goal card (or wait for calm-weather check-ins) to answer 8 authentic Kapitbahay requests offering 2 meaningful choices — planting shoreline mangroves, equipping a `Panaderya` or `Evac Gym`, paving spline lanes, inspecting low-slab homes, or launching a sunset fiesta.
- **`1–5★` Barangay Star Rating (`computeBarangayRating`)**: click the gold **Rank** pill in Barangay Status to inspect your rating (**`Sitio Starter`** → **`Bayanihan Paradise`**) across 4 weighted pillars (**Dry & Safe Homes 40%**, **Flood Preparedness 30%**, **Community & Tasks 20%**, **Typhoon Badges 10%**) with a live `Next Step` recommendation.
- **1-Click Quick-Equip Shortcuts**: click any task's action button (`Equip Gate →`, `Spot Home →`, `Spline Bio →`, `Build Civic →`, `Test Sig 2 →`) to immediately open the right drawer, filter category, and equip the exact tool or camera focus.
- **Barangay Fiesta Mode**: open **`Sky & View → Start Barangay Fiesta (25s)`** (or claim a Barangay Signature Directive) to launch gold/coral confetti bursts, glowing resident markers, and a **+8% morale boost**.
- **Live Hover Terrain & Water Readout**: hover anywhere over the diorama on desktop to read surface class (`Meadow`, `Cobble Plaza`, `Asphalt Lane`, `Bioswale`, `Mangrove`, `Drain`, `Beach`, `Waterway`), elevation (`m`), and live water depth (`m`).

### Design Studio & Blueprints
- Click any home or civic building to rename it live, rotate, clone (`I`), demolish (`Delete`), or save as a reusable **Blueprint**.
- **Shape**: 1–4 stories, 0–3 flood stilt tiers (`Slab` → `High Piers`), 6 roofs (`Hipped`, `Gable`, `Dutch Gable`, `Shed`, `Flat Deck`, `Roof Grdn`), 4 balconies (`None`, `Front`, `Wrap`, `Juliet`), footprint width slider.
- **Colors**: Continuous HSL color wheel, shade/lightness slider, hex input/copy, recent shades, and Filipino heritage presets (`Vigan`, `Siargao`, `Batanes`, `Fiesta`).
- **Details (8 add-ons)**: Solar Roof, Water Tank, Veranda Awning, Yard Garden, floating Rescue Bangka, glowing Capiz Parol Lanterns, Sampayan & Clay Pots, and painted Barangay Signboard.
- **Smart Auto-Orientation & Active Placement Bar (`src/placementUtils.js`)**: shared `evaluatePlacement` validation drives both the 3D ghost and placement commit — true-to-scale `width × depth` tile footprints across all 16 buildings and 17 elements (`Kubo 3×3`, `House 4×3`, `Evac Gym 8×4`, `Court 8×5`, `Seawall 3×1 / 5×1 / 7×1`), 2D OBB SAT fitting with gentle edge-nudge snapping, terrain-draped `1×1` per-tile grids with floating world-space size badges and red conflict outlines, catalog/Design Studio size pills, IDW cardinal road auto-facing (`G`), and **tap-to-preview + Confirm** on mobile touch.
- **Auto-Level Pads, Draped Brush/Spline & 1-Click Bulldoze (`X`)**: `Level Pad` smoothly grades dry ground under newly placed or dragged non-stilted buildings and flat pads without altering water or asphalt roads; terrain brushes render concentric terrain-draped rings with live `W×H` size badges (`[` / `]` to resize); **Spline** mode previews a draped ribbon with live `length × width` readout before committing in one undo step; and **Bulldoze** (`X`) highlights buildings or defenses in red with live 50% refund preview (with two-step tap confirm on mobile touch).
- **Magnetic Wall Chaining, Row Alignment & Safe Painting**: linear defenses (`Seawall`, `Sandbags`, `Floodgate`, `Spillway`) magnetically snap end-to-end with 4-connected diagonal/joint water seals and support desktop click-and-drag wall lines; street-facing homes snap flush to neighbor front facades with a gold alignment guide; Design Studio resizing/morphing re-validates and nudges structures cleanly in place; and street, canal, mangrove, drain, and bioswale brushes preserve standing lots and foundations.

### Bayanihan Upgrades & Neighborhood Specializations
- **Categorized Catalogs**: single-row filters for **Homes & Civic** (`All`, `Homes`, `Civic`, `Landmarks`, `Blueprints`) and **Defense & Yard** (`All`, `Flood`, `Parks`, `Coastal`).
- **Lv.1–5 Building Upgrades**: upgrade placed buildings right in the Design Studio for population/shelter multipliers and visual flourishes — terracotta window flower boxes (`Lv.2+`), warm corner cornice uplights (`Lv.4+`), and a gilded **Lv.5 EPIC Bayanihan Crown** cupola & golden eaves trim.
- **Specialization Boost Radii**: **Parks**, **Civic**, **Coastal**, and **Landmarks** project visible coverage rings (in the **Defenses** lens and during placement) that stack up to **+40% per category / +120% total** population boost around nearby homes.
- **Bespoke Animated Landmarks & Props**:
  - *Homes & Civic*: `Bahay Kubo`, `Townhouse`, `Barangay Apartment`, `Sari-Sari & Carinderia`, **`Pandesal Panaderya`** (brick oven chimney with warm baking steam puffs, glowing pastry counter & striped awning), `Bahay na Bato`, **`Capiz Courtyard Villa`**, `Barangay Hall`, `Elevated Evac School`, `Health & Rescue Post`, `Barangay Kapilya`, `Covered Evac Gym`, `Barangay Palengke`.
  - *Landmarks*: **`Cape Bojeador Lighthouse`** (rotating lantern beam at sunset/night/storm), **`Rizal Kiosko & Monument`**, **`Perya Fiesta Wheel`** (spinning rotor with upright pastel gondolas).
  - *Flood, Parks & Coastal*: `Seawall / Levee`, `Sandbag Barricade`, `Heavy Pump Station`, `Warning Siren & Lamp`, `Canal Sluice Gate` (open/close toggle), **`Spillway Weir`** (calibrated crest that holds canals and spills excess surge), `Canal Footbridge`, `Waiting Shed & Trike`, **`Jeepney & Trike Terminal`** (shelter bay, route sign lamp, parked jeepney, +12% civic boost), `Basketball Court`, `Bioswale Rain Planter`, `Fiesta Banderitas`, `Acacia & Palm Grove`, `Rescue Bangka Pier`, `Retention Basin`, **`Parol Lamp & PAGASA Flood Gauge`**, and **`Seaside Boardwalk`**.

### Flood Simulation, Data Lenses & Living World
- **3 Data Lenses (`L`)**: `Elevation` (risk heatmap + contours), `Defenses` (pumps, drains, sponge, barriers, and specialization boost rings), and `Flood Flow` (48 animated runoff chevrons + house vulnerability rings + **Spot Risk** camera glide).
- **Readiness Check Advisor**: live flood preparedness score covering elevation, shelters, defenses, drainage, and specialization summary (`Avg Boost`, `Landmarks`, `Epic`).
- **13 Active Tasks per Barangay**: 1 bespoke Barangay Signature Directive + 12 Bayanihan Goals across 3 chapters awarding bonus pesos (including *Heritage Architect*, *Bayanihan Barangay Pride*, and *Bayanihan Epic Home*).
- **Typhoon Signals #1–#4**: live countdown banner, rolling thunder/rain audio, sheet lightning, and graded **S–D Report Cards** with actionable engineering tips.
- **Bridge-Crossing Navigation & Living Atmosphere (`src/navGrid.js`)**: zero-GC typed-array A* pathfinding routes named **Kapitbahay** residents (with role-based routines, live **`Current Trip`** readout, bridge-crossing thoughts, shelter evacuation paths, and follow-camera) plus pickable **colorful Filipino Jeepneys** & tricycles (stop dwell, bridge-centering lane taper, queueing, and arch-climbing pitch) seamlessly across all **9/9 bridges** on every barangay, alongside mixed harbor fleets, drifting clouds, circling birds, dusk fireflies, and pettable animals.

---

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

To create a production build:

```bash
npm run build
```

### Deploy to GitHub Pages

```bash
npm run deploy:pages
```

Builds with relative asset paths (`base: './'`), adds `.nojekyll`, and force-pushes `dist/` to the orphan `gh-pages` branch. Once the workflow is merged, pushes to `main` also redeploy automatically via `.github/workflows/deploy-pages.yml`.

## Deterministic JS / Unity C# Parity Verification

The core simulation (`src/sim.js`) is strictly deterministic and verified byte-for-byte against the Unity C# verifier (`unity/HabagatSim.Verify`):

```bash
# Compare live JS fingerprint against committed reference
node scripts/fingerprint.mjs | diff -u unity/HabagatSim.Verify/fingerprint.txt -

# Run the C# parity verifier
DOTNET_ROLL_FORWARD=Major dotnet run --project unity/HabagatSim.Verify
```

> **Invariant**: `src/sim.js` and `unity/HabagatSim.Verify/fingerprint.txt` must always match across all 68 fingerprint lines. Extended barangay props (`floodgate`, `tree_cluster`, `retention_pond`, `spillway`) are stamped onto auxiliary buffers via `applyExtendedElementsToSim` in `src/barangayData.js` without modifying `src/sim.js`.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `WASD` / Arrow Keys | Pan camera |
| `Q` / `E` | Orbit camera left / right |
| `Space` | Pause / Resume simulation |
| `B` | Toggle Live / Build mode |
| `V` / `Esc` | Select tool / clear selection or exit Photo Studio |
| `L` | Cycle Data Lens (`Off` → `Elevation` → `Defenses` → `Flood Flow`) |
| `G` | Toggle Auto-Face Street |
| `R` | Rotate selected or ghost building (+45°) |
| `I` | Clone / eyedropper selected building or defense style |
| `H` | Toggle Photo Studio (HUD-free view + snapshot controls) |
| `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) | Undo / Redo (25-step history) |
| `Delete` / `Backspace` | Demolish selected item |

## Core Flood & Watershed Algorithm

The interactive web app wraps the locked deterministic flood CA (`src/sim.js`) with **`src/hydrology.js`** (`stepWatershed`), which supplies terrain-driven rainfall and overland routing while passing `rain = 0, storm = false` into `src/sim.js`:
1. **Infiltration & Headwaters** — permeable soil, bioswales, mangroves, and green props absorb initial rain before topsoil saturates; paved lanes shed immediately; heavy storms raise upstream river/canal headwaters.
2. **8-Neighbor Gravity Runoff** — 3 fast substeps route overland and channel water strictly downhill along `head = elev + wall + water`, accelerating on slopes and asphalt gutters while respecting 4-connected wall corners.
3. **Surge & Tidal Sea Outlets** — storm surges push inland along coastal boundaries (and encircling ocean margins on island maps), while calm periods relax swollen canals back toward `SEA_LEVEL`.
4. **Hydrostatic Leveling & Drainage (`src/sim.js`)** — final 4-neighbor leveling, pump/drain/bioswale extraction, `MIN_WATER` snapping, and house stilt clearance stats.

## Project Structure

```text
habagat-flood-playground/
├── docs/screenshots/               # Before/after, 4 barangay scenes, showcase & Photo Studio PNGs
├── scripts/fingerprint.mjs         # Deterministic JS simulation fingerprint generator
├── src/
│   ├── main.jsx                    # React entry point
│   ├── index.css                   # Warm oat-paper HUD, Clipboard, Design Studio & Photo Studio styles
│   ├── FloodPlayground.jsx         # Main app shell, simulation loop, HUD, Clipboard, Fiesta, hover readout & modals
│   ├── ThreeCanvas.jsx             # Three.js scene, post-processing, water/terrain shaders, boats, quays, fauna
│   ├── proceduralTextures.js       # Cached procedural canvas albedo/bump maps (plaster, tile, thatch, stone, timber, glass)
│   ├── foliageFactory.js           # Sculpted curved palms, puff-normal cloud trees, mangroves, bushes, boulders & grass
│   ├── sim.js                      # Locked deterministic flood CA engine (matches Unity C#)
│   ├── hydrology.js                # Terrain-driven infiltration, downslope runoff, headwaters & sea-outlet solver
│   ├── barangayData.js             # 4 sculpted barangay layouts, catalogs, swatches, boost calculator & readiness check
│   ├── navGrid.js                  # Connected bridge-aware nav grids, deck height/slope sampler & zero-GC A*
│   ├── placementUtils.js           # Shared evaluatePlacement validation, footprint radii & smart auto-orientation
│   ├── buildingFactory.js          # Procedural 3D buildings (5 house variants), landmarks, props, residents, vehicles, fauna
│   ├── blueprintData.js            # Starter & user-saved building blueprint library
│   ├── questData.js                # 3 guided chapters, 4 Barangay Signature Directives & 12 Bayanihan Goals
│   ├── residentData.js             # Named Kapitbahay resident profiles & contextual thoughts
│   ├── audio.js                    # Web Audio synthesized rain, thunder, build & UI sound effects
│   └── components/
│       ├── DesignStudioPanel.jsx   # Tabbed Shape/Colors/Details inspector, HSL wheel & upgrade bar
│       ├── ResidentCard.jsx        # Named resident inspector & follow-camera card
│       ├── CatalogIllustrations.jsx# Pastel isometric SVG catalog cards
│       └── Icons.jsx               # Custom inline icon set
└── unity/
    ├── HabagatSim.Verify/          # .NET C# parity verifier + golden fingerprint.txt (68 lines)
    └── HabagatUnity/               # Unity project mirroring the deterministic sim
```
