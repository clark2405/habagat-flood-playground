# Habagat 3D — Living Barangay Flood-Defense Builder

A cozy, Filipino-inspired 3D barangay builder and deterministic flood cellular-automata simulator. Shape coastlines and canals, customize every home and landmark with a Paralives-inspired Paramaker and SimCity BuildIt-style specialization upgrades, then test your defenses against Typhoon Signals #1–#4.

![Habagat 3D — Sunset Diorama Showcase](docs/screenshots/after-showcase.png)

## Before vs. After Graphics Overhaul (Townscaper Crisp)

Inspired by **Townscaper**, **Paralives**, **Tiny Glade**, **Timberborn**, and **SimCity BuildIt**, the Three.js rendering pipeline defaults to **Townscaper Crisp** — clean tactile architecture, soft GTAO corner shadows, sculptural cloud trees, curved coconut palms, and luminous turquoise water (with zero ink outlines by default; cycle between **Townscaper Crisp**, **Diorama Tilt**, **Paralives Ink**, and **Soft Pastel** anytime):

| Before | After (Option C — Townscaper Crisp) |
| :---: | :---: |
| ![Before graphics overhaul](docs/screenshots/before-graphics.png) | ![After graphics overhaul](docs/screenshots/after-graphics.png) |

**What changed under the hood:**
- **Procedural Tactile Texture Atlas (`src/proceduralTextures.js`)**: cached tileable `<canvas>` albedo and bump maps for troweled plaster, barrel clay roof tiles, corrugated GI sheets, layered nipa thatch, woven sawali matting, coastal stone quays, timber planks, and sky-tinted reflective window glass with muntins.
- **Architectural Redesign (`src/buildingFactory.js`)**: bolder toycraft footprints (~1.16–1.20×), true ridge-capped hipped roofs with overhanging cream fascia and residential chimneys, flared two-tier nipa thatch roofs with bamboo ridge finials, deeply recessed framed windows with louvered shutters and paneled doors with canopy hoods, deep stone plinths (`0.30u` below `y = 0`) grounded on slopes, quay bollards on concrete seawalls, and a sun-faded terracotta basketball court (`#C87A62`).
- **Sculptural Foliage & Calm Lawns (`src/foliageFactory.js`)**: `CatmullRomCurve3` curved coconut palms with arched V-creased fronds, puff-normal pillowy cloud trees and mangroves with warm backlit shader lift, curved broad-leaf banana plants, smooth shoreline limestone boulders, and a de-cluttered lawn (`160` curved grass ribbon clumps + `36` yard-edge blooms).
- **Selective GBuffer & Linear Coastal Palette**: excludes water, mangroves, scatter props, and distant outerland from GTAO/ink edge detection (eliminating the river-mouth seam and foliage halos even in **Paralives Ink** mode), paired with calibrated linear-space meadow greens, golden cream beaches, turquoise caustics/foam water, and balanced daytime bloom.
- **Diorama Tilt-Shift & Living Fauna**: **Diorama Tilt** adds a 5-tap vertical focus-band miniature blur, while pettable Askal dogs, Itik ducks, and Carabao wander the village.

## Photo Studio

![Habagat 3D — Tiny Glade Photo Studio](docs/screenshots/photo-studio.png)

Press **`H`** (or click the camera icon) to enter the **Photo Studio** with live Day / Sunset / Night toggles, **Sun Angle** azimuth (`0–360°`), **FOV** lens zoom (`26–58°`), **Tilt-Shift** focus blur, and an optional warm oat-paper **Polaroid Frame** stamp with barangay caption on PNG export.

---

## Features

### 4 Filipino Barangay Scenarios & Cluster Saves
- **Brgy. Dalampasigan** — Coastal fishing sitio facing storm surge.
- **Brgy. Ilog Luntian** — Highland river valley prone to flash swells.
- **Brgy. Kalye Siete** — Dense urban estero grid with paved streets.
- **Brgy. Pulo Amihan** — Exposed reef island facing 360° surge.
- Persistent browser saves across all 4 barangays via the **Cluster Overview** modal, plus `.json` export/import (including saved user blueprints) and shareable `#map=` links.

### Paralives-Inspired Paramaker & Blueprints
- Click any home or civic building to rename it live, rotate, clone (`I`), demolish (`Delete`), or save as a reusable **Blueprint**.
- **Shape**: 1–4 stories, 0–3 flood stilt tiers (`Slab` → `High Piers`), 6 roofs (`Hipped`, `Gable`, `Dutch Gable`, `Shed`, `Flat Deck`, `Roof Grdn`), 4 balconies (`None`, `Front`, `Wrap`, `Juliet`), footprint width slider.
- **Colors**: Continuous HSL color wheel, shade/lightness slider, hex input/copy, recent shades, and Filipino heritage presets (`Vigan`, `Siargao`, `Batanes`, `Fiesta`).
- **Details (8 add-ons)**: Solar Roof, Water Tank, Veranda Awning, Yard Garden, floating Rescue Bangka, glowing Capiz Parol Lanterns, Sampayan & Clay Pots, and painted Barangay Signboard.
- **Auto-Face Street (`G`)** snaps placed buildings and props toward the nearest paved lane or plaza.
- **Draggable Spline Path Tool** previews curved roads, canals, dikes, and bioswales before committing in one undo step (`Brush` / `Spline`).

### SimCity BuildIt-Style Customization & Upgrades
- **Categorized Catalogs**: single-row filters for **Homes & Civic** (`All`, `Homes`, `Civic`, `Landmarks`, `Blueprints`) and **Defense & Yard** (`All`, `Flood`, `Parks`, `Coastal`).
- **Lv.1–5 Building Upgrades**: upgrade placed buildings right in Paramaker for population/shelter multipliers and visual flourishes — terracotta window flower boxes (`Lv.2+`), warm corner cornice uplights (`Lv.4+`), and a gilded **Lv.5 EPIC Bayanihan Crown** cupola & golden eaves trim.
- **Specialization Boost Radii**: **Parks**, **Civic**, **Coastal**, and **Landmarks** project visible coverage rings (in the **Defenses** lens and during placement) that stack up to **+40% per category / +120% total** population boost around nearby homes.
- **Bespoke Animated Landmarks & Props**:
  - *Homes & Civic*: `Bahay Kubo`, `Townhouse`, `Barangay Apartment`, `Sari-Sari & Carinderia`, `Bahay na Bato`, **`Capiz Courtyard Villa`**, `Barangay Hall`, `Elevated Evac School`, `Health & Rescue Post`, `Barangay Kapilya`, `Covered Evac Gym`, `Barangay Palengke`.
  - *Landmarks*: **`Cape Bojeador Lighthouse`** (rotating lantern beam at sunset/night/storm), **`Rizal Kiosko & Monument`**, **`Perya Fiesta Wheel`** (spinning rotor with upright pastel gondolas).
  - *Flood, Parks & Coastal*: `Seawall / Levee`, `Sandbag Barricade`, `Heavy Pump Station`, `Warning Siren & Lamp`, `Canal Sluice Gate` (open/close toggle), **`Spillway Weir`** (Timberborn-style calibrated crest that holds canals and spills excess surge), `Canal Footbridge`, `Waiting Shed & Trike`, `Basketball Court`, `Bioswale Rain Planter`, `Fiesta Banderitas`, `Acacia & Palm Grove`, `Rescue Bangka Pier`, `Retention Basin`, **`Parol Lamp & PAGASA Flood Gauge`**, and **`Seaside Boardwalk`**.

### Flood Simulation, Data Lenses & Living World
- **3 Data Lenses (`L`)**: `Elevation` (risk heatmap + contours), `Defenses` (pumps, drains, sponge, barriers, and specialization boost rings), and `Flood Flow` (48 animated runoff chevrons + house vulnerability rings + **Spot Risk** camera glide).
- **Readiness Check Advisor**: live flood preparedness score covering elevation, shelters, defenses, drainage, and specialization summary (`Avg Boost`, `Landmarks`, `Epic`).
- **12 Bayanihan Goals**: milestone quests awarding bonus pesos (including *SimCity Barangay Pride* and *Bayanihan Epic Home*).
- **Typhoon Signals #1–#4**: live countdown banner, rolling thunder/rain audio, sheet lightning, and graded **S–D Report Cards** with actionable engineering tips.
- **Living Atmosphere**: named **Kapitbahay** residents with umbrellas and landmark thoughts, follow-camera, cruising barangay tricycles, 3 patrol rescue bangkas, drifting clouds, circling birds, dusk fireflies, and pettable animals.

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

## Core CA Algorithm

Per tick, in fixed deterministic order (`src/sim.js`):
1. **Rain** — uniform rate added to every land cell.
2. **Surge** — coastal rows clamped up to surge depth while a storm is active.
3. **Flow** — water moves toward each lower-*head* 4-neighbor (`head = elevation + water`) at `FLOW_RATE` (`0.25`) using a two-buffer swap for stability and determinism.
4. **Drainage + absorption** — pump drains, bioswales, mangroves, retention basins, and tree clusters subtract depth; values below `MIN_WATER` snap to `0`.

## Project Structure

```text
habagat-flood-playground/
├── docs/screenshots/               # Before/after, showcase, and Photo Studio PNGs
├── scripts/fingerprint.mjs         # Deterministic JS simulation fingerprint generator
├── src/
│   ├── main.jsx                    # React entry point
│   ├── index.css                   # Warm oat-paper HUD, Paramaker & Photo Studio styles
│   ├── FloodPlayground.jsx         # Main app shell, CA loop, HUD, modals, Photo Studio
│   ├── ThreeCanvas.jsx             # Three.js scene, post-processing, water/terrain shaders, meadow, fauna
│   ├── proceduralTextures.js       # Cached procedural canvas albedo/bump maps (plaster, tile, thatch, stone, timber, glass)
│   ├── foliageFactory.js           # Sculpted curved palms, puff-normal cloud trees, mangroves, bushes, boulders & grass
│   ├── sim.js                      # Locked deterministic flood CA engine (matches Unity C#)
│   ├── barangayData.js             # Catalogs, swatches, boost calculator, metrics, readiness check
│   ├── buildingFactory.js          # Procedural 3D buildings, landmarks, props, residents, vehicles, fauna
│   ├── blueprintData.js            # Starter & user-saved building blueprint library
│   ├── questData.js                # 12 Bayanihan Goals & evaluator
│   ├── residentData.js             # Named Kapitbahay resident profiles & contextual thoughts
│   ├── audio.js                    # Web Audio synthesized rain, thunder, build & UI sound effects
│   └── components/
│       ├── ParamakerPanel.jsx      # Tabbed Shape/Colors/Details inspector, HSL wheel & upgrade bar
│       ├── ResidentCard.jsx        # Named resident inspector & follow-camera card
│       ├── CatalogIllustrations.jsx# Pastel isometric SVG catalog cards
│       └── Icons.jsx               # Custom inline icon set
└── unity/
    ├── HabagatSim.Verify/          # .NET C# parity verifier + golden fingerprint.txt (68 lines)
    └── HabagatUnity/               # Unity project mirroring the deterministic sim
```
