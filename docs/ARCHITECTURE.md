# Architecture — Mullurkara Open World

## Zero-Build Modular ES Architecture
The game runs directly in modern browsers using native ES Modules + Import Maps (`Three.js r172`), avoiding heavy bundlers so it deploys straight to GitHub Pages.

```
src/
├── main.js              # Bootstrap, game loop, chunk streaming trigger, autosave
├── core/                # constants, events, geo, input, save, settings, time
├── systems/             # weather, audio, navigation (Dijkstra), network-stub
├── world/               # data-loader, terrain, roads, buildings, water-railway, vegetation, landmarks, world-manager
├── entities/            # player, vehicles (11 classes), camera
└── ui/                  # map-ui (Canvas 2D), hud, menus
```

## Real GIS Cloud Pipeline (Zero Local PC Files)
1. `.github/workflows/deploy-pages.yml` runs on GitHub Actions.
2. `scripts/process_gis.py` fetches verified Mullurkara OSM data (`relation 11339477` + ~500m border buffer) and AWS Terrarium `z=12` elevation PNGs.
3. Outputs compact `data/processed/` assets (`manifest.json`, `boundary.json`, `heightmap.json`, `heightmap.bin`, `roads.json`, `buildings.json`, `landuse.json`, `infra.json`, `pois.json`, `accuracy_report.json`).
4. `src/world/data-loader.js` loads those pre-built files immediately on GitHub Pages — and seamlessly falls back to live browser Overpass + Terrarium if opened standalone.

## Future Multiplayer Readiness
- All state transitions emit through `src/core/events.js` (`EventBus`).
- `src/systems/network-stub.js` defines the honest offline single-player adapter contract (`connect`, `publishLocalState`, `disconnect`).
- Future phases can connect a WebSocket server (e.g. Colyseus/Node/Cloudflare Durable Objects) for server-authoritative position/vehicle sync without rewriting world generation or UI.