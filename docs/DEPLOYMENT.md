# Public Deployment Guide — Mullurkara Open World

## Automatic Hosting (GitHub Pages — Free HTTPS)
1. Go to repository **Settings → Pages**.
2. Set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and run **Fetch Mullurkara GIS & Deploy Pages** (it also runs automatically on push to `main` and monthly on the 1st).
4. Once green, the game is live at:
   `https://gyctoghost-create.github.io/mullurkara-open-world/`

## Updating Real Map Data
Because OpenStreetMap is community-updated, you can refresh Mullurkara anytime:
- Open **Actions → Fetch Mullurkara GIS & Deploy Pages → Run workflow**.
- The live site automatically updates with the newest roads, buildings, waterways, and POIs plus a fresh `accuracy_report.json` timestamp.

## Alternative Free Hosts
- **Cloudflare Pages / Netlify / Vercel:** Connect this repo as a static site (no build command needed if you commit `data/processed/`, or run `python scripts/process_gis.py` as build command).
- **No paid services or API keys required.**