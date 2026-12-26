# Map Accuracy Report — Mullurkara Open World

## Verified Administrative Boundary
- **Name:** Mullurkkara (`മുള്ളൂർക്കര`) Grama Panchayat, Thalappilly Taluk, Thrissur District, Kerala, India
- **OpenStreetMap Relation:** `11339477` (`admin_level=8`, `boundary=local_authority`, `local_authority:IN=gram_panchayat`)
- **Wikidata:** `Q13114179`
- **Bounding Box:** `10.6403635° N – 10.7238839° N`, `76.2378836° E – 76.3287357° E` (~9.93 km E–W × 9.24 km N–S)
- **Official Area:** ~43.39 km² (OSM boundary polygon) / ~44.28 km² (state listing)
- **Wards:** 16 Grama Panchayat wards
- **Neighbours:** Vallathol Nagar (N), Thekkumkara (S), Panjal (E), Varavur & Wadakkanchery (W)

## Coordinate Reference System
- **Source CRS:** WGS84 (`EPSG:4326`) latitude/longitude.
- **Game World CRS:** Local Equirectangular/ENU Tangent Plane in meters centered at `10.68209° N, 76.29241° E` (`+X` = East, `-Z` = North, `+Z` = South, `+Y` = Up above MSL).
- Original `lat`/`lon` coordinates are preserved for all POIs and live HUD readouts.

## Data Sources & Licenses
1. **OpenStreetMap (Overpass API)** — Boundary, roads, buildings, waterways, paddy/agricultural landuse, forests, railways, power infrastructure, parking, POIs. License: **ODbL 1.0**.
2. **AWS Open Data Terrain Tiles (Terrarium `z=12`)** — Bare-earth elevation composite (~38 m/pixel). License: **Open Data / Tilezen Attribution**.
3. **Open-Meteo Weather API** (optional user toggle) — Real-time weather. Free for non-commercial use, no API key required.

## Known Limitations & Honesty Notes
- **Building Heights:** Actual heights are used when OSM `height` or `building:levels` tags exist; otherwise deterministic Kerala residential/commercial/institutional heights are estimated.
- **Missing Unmapped Features:** Rural footpaths, culverts, private residences, or small shops missing from OpenStreetMap are **not fabricated**. They appear as natural terrain/vegetation until added to OpenStreetMap and refreshed.
- **Elevation Smoothing:** Terrarium `z=12` (~38 m spacing) smooths narrow ditches, embankments, and steep culvert cuts.
- **Procedural Visual Details:** Roadside streetlights, utility poles along main roads, and individual palm/tree positions inside forest/residential areas are procedurally distributed for visual realism. High-voltage OSM power towers/lines use mapped coordinates.
- **Privacy:** Private resident names and household details are intentionally excluded.
- **Live Data Timestamp:** Updated automatically on every GitHub Actions build and recorded in `data/processed/manifest.json`.