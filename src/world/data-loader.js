import { GeoProjection } from '../core/geo.js';
import { PROJECT_INFO } from '../core/constants.js';

export async function loadWorldData(onProgress = () => {}) {
  const proj = new GeoProjection(PROJECT_INFO.origin.lat, PROJECT_INFO.origin.lon);
  try {
    onProgress(12, 'Loading verified Mullurkara GIS manifest…');
    const mRes = await fetch('./data/processed/manifest.json');
    if (!mRes.ok) throw new Error('Pre-processed data missing');
    const manifest = await mRes.json();

    onProgress(28, 'Loading real elevation heightmap (AWS Terrarium)…');
    const [boundary, hmMeta, hmBin] = await Promise.all([
      fetch('./data/processed/boundary.json').then((r) => r.json()),
      fetch('./data/processed/heightmap.json').then((r) => r.json()),
      fetch('./data/processed/heightmap.bin').then((r) => r.arrayBuffer()),
    ]);

    onProgress(55, 'Loading OSM road network & building footprints…');
    const [roads, buildings] = await Promise.all([
      fetch('./data/processed/roads.json').then((r) => r.json()),
      fetch('./data/processed/buildings.json').then((r) => r.json()),
    ]);

    onProgress(78, 'Loading waterways, paddy fields, railway & POIs…');
    const [landuse, infra, pois, report] = await Promise.all([
      fetch('./data/processed/landuse.json').then((r) => r.json()),
      fetch('./data/processed/infra.json').then((r) => r.json()),
      fetch('./data/processed/pois.json').then((r) => r.json()),
      fetch('./data/processed/accuracy_report.json').then((r) => r.json()).catch(() => null),
    ]);

    return { source: 'processed', proj, manifest, boundary, hmMeta, hmData: new Float32Array(hmBin), roads, buildings, landuse, infra, pois, report };
  } catch {
    onProgress(25, 'Fetching live Mullurkara OpenStreetMap data…');
    return await loadLiveFallback(proj, onProgress);
  }
}

async function loadLiveFallback(proj, onProgress) {
  const bb = '10.692,76.258,10.719,76.288';
  const q = `[out:json][timeout:45];(way[highway](${bb});way[building](${bb});way[railway](${bb});way[waterway](${bb});node[railway=station](${bb});node[amenity](${bb});node[place](${bb}););out geom;`;
  let raw = null;
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
      if (r.ok) { raw = await r.json(); break; }
    } catch {}
  }
  if (!raw) throw new Error('Unable to load Mullurkara GIS data from GitHub Pages or Overpass API.');

  onProgress(65, 'Decoding live AWS Terrarium elevation tile…');
  let hmMeta = { width: 65, height: 65, minX: -4000, maxX: 0, minZ: -4500, maxZ: -1000, minElev: 30, maxElev: 30 };
  let hmData = new Float32Array(65 * 65).fill(32);
  try {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.src = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2915/1923.png';
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, 256, 256).data;
    const nw = proj.toXZ(10.719, 76.258), se = proj.toXZ(10.692, 76.288);
    hmMeta = { width: 65, height: 65, minX: nw.x, maxX: se.x, minZ: nw.z, maxZ: se.z, minElev: 999, maxElev: -999 };
    for (let gy = 0; gy < 65; gy++) {
      const z = nw.z + (gy/64)*(se.z-nw.z), lat = proj.toLatLon(0,z).lat, lr = lat*Math.PI/180;
      const wy = (1 - Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2 * 4096;
      const py = Math.max(0, Math.min(255, Math.floor((wy - 1923)*256)));
      for (let gx = 0; gx < 65; gx++) {
        const x = nw.x + (gx/64)*(se.x-nw.x), lon = proj.toLatLon(x,0).lon;
        const wx = ((lon+180)/360)*4096, pxx = Math.max(0, Math.min(255, Math.floor((wx-2915)*256)));
        const i = (py*256+pxx)*4, e = px[i]*256 + px[i+1] + px[i+2]/256 - 32768;
        hmData[gy*65+gx] = e;
        if (e < hmMeta.minElev) hmMeta.minElev = e;
        if (e > hmMeta.maxElev) hmMeta.maxElev = e;
      }
    }
  } catch {}

  const roads = [], buildings = [], railLines = [], waterLines = [], pois = [];
  for (const el of raw.elements || []) {
    const t = el.tags || {};
    if (el.type === 'way' && el.geometry?.length >= 2) {
      const p = el.geometry.map((g) => { const xz = proj.toXZ(g.lat, g.lon); return [+xz.x.toFixed(2), +xz.z.toFixed(2)]; });
      if (t.highway) {
        const w = t.highway.includes('primary') ? 10 : t.highway === 'secondary' ? 8.5 : t.highway === 'tertiary' ? 7 : t.highway === 'residential' ? 4.8 : 3.5;
        roads.push({ id: el.id, hw: t.highway, w, d: !['footway','path','steps'].includes(t.highway), name: t.name || t.ref || '', p, n: el.nodes || [] });
      } else if (t.building && p.length >= 3) {
        const h = parseFloat(t.height) || (parseFloat(t['building:levels']) * 3.3) || (3.8 + (Math.abs(el.id)%4)*1.1);
        buildings.push({ id: el.id, t: t.building, h, c: [p[0][0], p[0][1]], name: t.name || '', p });
      } else if (t.railway) railLines.push({ id: el.id, t: t.railway, p });
      else if (t.waterway) waterLines.push({ id: el.id, t: t.waterway, w: t.waterway==='river'?16:5, p });
    } else if (el.type === 'node' && (t.name || t.railway === 'station')) {
      const xz = proj.toXZ(el.lat, el.lon);
      pois.push({ id: el.id, name: t.name || 'Mullurkara Railway Station', cat: t.railway==='station'?'transit':(t.amenity||t.place||'place'), sub: t.railway||t.amenity||t.place||'', x: xz.x, z: xz.z, lat: el.lat, lon: el.lon });
    }
  }
  const nw = proj.toXZ(10.719, 76.258), se = proj.toXZ(10.692, 76.288);
  return {
    source: 'live', proj,
    manifest: { osmRelationId: 11339477, area: 'Mullurkara (Live Browser Window)', officialAreaKm2: 43.39, worldMeters: { minX: nw.x, maxX: se.x, minZ: nw.z, maxZ: se.z }, stats: { roads: roads.length, buildings: buildings.length, pois: pois.length } },
    boundary: { ringXZ: [] }, hmMeta, hmData,
    roads: { roads }, buildings: { buildings },
    landuse: { waterLines, waterPolys: [], landPolys: [] },
    infra: { railLines, railNodes: [], powerLines: [], powerTowers: [] },
    pois: { pois }, report: null,
  };
}