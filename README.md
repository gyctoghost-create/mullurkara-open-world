# MULLURKARA OPEN WORLD

A real-world 3D open-world browser game based on **Mullurkkara Grama Panchayat** (`മുള്ളൂർക്കര`), Thrissur district, Kerala, India.

- **Live Website (GitHub Pages):** https://gyctoghost-create.github.io/mullurkara-open-world/ *(auto-deployed by GitHub Actions)*
- **Verified Official Boundary:** OpenStreetMap Relation [`11339477`](https://www.openstreetmap.org/relation/11339477) (`admin_level=8`, Wikidata [`Q13114179`](https://www.wikidata.org/wiki/Q13114179))
- **Coverage Area:** `10.6403635°–10.7238839° N`, `76.2378836°–76.3287357° E` (~9.93 km × 9.24 km bounding box, ~43.4 km² Grama Panchayat)
- **Timezone:** `Asia/Kolkata` (IST, UTC+05:30)
- **No login required · Single-player (multiplayer-ready architecture) · Desktop & Mobile**

## Key Features
- **Real Mullurkara GIS Pipeline:** GitHub Actions automatically fetches OpenStreetMap roads, buildings, waterways, paddy fields, forests, railways (including Mullurkara station `MUC`), power lines, and public POIs plus **AWS Terrarium (`z=12`)** bare-earth elevation tiles, then builds game-ready local-meter datasets.
- **Chunked 3D Kerala World:** Streaming terrain chunks, classified asphalt/laterite roads with Indian left-side markings, varied Kerala building footprints (hip/gable tiled roofs & flat commercial blocks), instanced coconut/areca palms & tropical trees, animated waterways, railway tracks & station platform.
- **11 Original Kerala Vehicle Categories:** Hatchback, Sedan, SUV, 4x4 Jeep, Pickup Truck, Tourist Van, Express Bus, Auto-Rickshaw, Motorcycle, Scooter, and Bicycle — with distinct physics, wheel rotation, steering, suspension tilt, horn, headlights, and enter/exit.
- **Player & Cameras:** Walk, run, jump, slope & building collision, smooth 3rd-person, 1st-person, chase vehicle, and cockpit camera switching.
- **Accurate Local Time & Astronomy:** Live `Asia/Kolkata` clock + adjustable Game-Time mode with NOAA sunrise/sunset approximation for Mullurkara.
- **Kerala Weather System:** Dynamic simulated tropical weather (clearly labeled `SIMULATED`) plus optional live Open-Meteo integration (`LIVE`).
- **Real Road-Network Navigation:** Interactive Canvas 2D map & minimap with zoom/pan, verified POI search, distance display, and binary-heap Dijkstra routing over actual mapped OSM roads.
- **Zero-Asset Web Audio:** Procedural engine synthesis, rain, wind, tropical bird chirps, horn, and UI sounds with independent volume sliders.
- **Local Save & Graphics Presets:** Automatic `localStorage` save/settings/reset and Low/Medium/High/Ultra presets.

## Controls
| Action | PC | Mobile |
| --- | --- | --- |
| Move / Drive | `WASD` / Arrow Keys | Touch Joystick / Steering |
| Sprint | `Shift` | Full Joystick Push |
| Look Around | Mouse (click/drag or lock) | Drag Right Side |
| Jump / Handbrake | `Space` | `JMP` / `BRK` Button |
| Enter / Exit Vehicle | `E` | `CAR` Button |
| Switch Camera | `C` | `CAM` Button |
| Horn (in vehicle) | `H` | `HORN` Button |
| Full Map & Search | `M` | `MAP` Button |
| Pause / Menu | `Esc` | `MENU` Button |

## Attribution & Licensing
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (**ODbL 1.0**)
- Elevation data: [AWS Open Data Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Terrarium composite)
- Optional live weather: [Open-Meteo](https://open-meteo.com/) (free non-commercial API, no key required)
- 3D Engine: [Three.js r172](https://threejs.org/) (MIT)

See [docs/MAP_ACCURACY_REPORT.md](docs/MAP_ACCURACY_REPORT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).