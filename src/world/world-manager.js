import * as THREE from 'three';
import { TerrainSystem } from './terrain.js';
import { RoadBuilder } from './roads.js';
import { BuildingBuilder } from './buildings.js';
import { WaterRailwayBuilder } from './water-railway.js';
import { VegetationBuilder } from './vegetation.js';
import { LandmarksBuilder } from './landmarks.js';

export class WorldManager {
  constructor(scene, data, settings) {
    this.scene = scene; this.data = data; this.settings = settings;
    this.chunkSize = 420;
    this.chunks = new Map();
    this.terrain = new TerrainSystem(data.hmMeta, data.hmData, data.landuse);
    this.roadBuilder = new RoadBuilder(this.terrain);
    this.buildingBuilder = new BuildingBuilder(this.terrain);
    this.waterRail = new WaterRailwayBuilder(this.terrain);
    this.vegetation = new VegetationBuilder(this.terrain);
    this.landmarks = new LandmarksBuilder(this.terrain);
    this.root = new THREE.Group(); scene.add(this.root);

    // Spatial index buildings & roads by chunk key
    this.bldBuckets = new Map(); this.roadBuckets = new Map();
    for (const b of data.buildings?.buildings || []) {
      const k = this._key(b.c[0], b.c[1]);
      if (!this.bldBuckets.has(k)) this.bldBuckets.set(k, []);
      this.bldBuckets.get(k).push(b);
    }
    for (const r of data.roads?.roads || []) {
      const mid = r.p[Math.floor(r.p.length / 2)];
      const k = this._key(mid[0], mid[1]);
      if (!this.roadBuckets.has(k)) this.roadBuckets.set(k, []);
      this.roadBuckets.get(k).push(r);
    }

    // Static global layers (lightweight ribbons & verified boundary)
    this.root.add(this.roadBuilder.buildForRoads(data.roads?.roads || []));
    this.root.add(this.waterRail.buildStatic(data.landuse, data.infra));
    const bLine = this.landmarks.buildBoundary(data.boundary?.ringXZ);
    if (bLine) this.root.add(bLine);
    this.streetlights = this.landmarks.buildStreetlights(data.roads?.roads || []);
    if (this.streetlights) this.root.add(this.streetlights);
    this.destBeacon = this.landmarks.buildDestBeacon();
    this.scene.add(this.destBeacon);
  }
  _key(x, z) { return `${Math.floor(x / this.chunkSize)},${Math.floor(z / this.chunkSize)}`; }
  getGroundHeight(x, z) { return this.terrain.sampleHeight(x, z); }
  updateStreaming(px, pz, preset) {
    const cx0 = Math.floor(px / this.chunkSize), cz0 = Math.floor(pz / this.chunkSize), rad = preset.chunkRadius || 2;
    const needed = new Set();
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const key = `${cx0+dx},${cz0+dz}`; needed.add(key);
        if (!this.chunks.has(key)) this._loadChunk(cx0+dx, cz0+dz, key, preset);
      }
    }
    for (const [k, grp] of this.chunks) {
      if (!needed.has(k)) { this.root.remove(grp); grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.chunks.delete(k); }
    }
  }
  _loadChunk(ix, iz, key, preset) {
    const cx = (ix + 0.5) * this.chunkSize, cz = (iz + 0.5) * this.chunkSize;
    const grp = new THREE.Group();
    grp.add(this.terrain.buildChunkMesh(cx, cz, this.chunkSize, preset.label === 'Low' ? 18 : 26));
    const blds = this.bldBuckets.get(key) || [], rds = this.roadBuckets.get(key) || [];
    if (blds.length) grp.add(this.buildingBuilder.buildChunk(blds, preset.shadows));
    const veg = this.vegetation.buildChunk(cx, cz, this.chunkSize, preset.treeDensity, blds, rds);
    if (veg) grp.add(veg);
    this.root.add(grp); this.chunks.set(key, grp);
  }
  findSpawnNear(x, z) {
    let best = { x, z }, bd = Infinity;
    for (const r of this.data.roads?.roads || []) {
      if (!r.d || !['primary','secondary','tertiary','unclassified','residential'].includes(r.hw)) continue;
      for (const p of r.p) {
        const d = (p[0]-x)**2 + (p[1]-z)**2;
        if (d < bd) { bd = d; best = { x: p[0], z: p[1] }; }
      }
    }
    return best;
  }
  checkBuildingCollision(x, z, radius = 0.7) {
    const ix = Math.floor(x / this.chunkSize), iz = Math.floor(z / this.chunkSize);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const blds = this.bldBuckets.get(`${ix+dx},${iz+dz}`);
        if (!blds) continue;
        for (const b of blds) {
          const d = Math.hypot(x - b.c[0], z - b.c[1]);
          const br = Math.min(8, Math.max(2.2, b.h * 0.65));
          if (d < br + radius) return { hit: true, nx: (x - b.c[0]) / (d || 1), nz: (z - b.c[1]) / (d || 1), overlap: br + radius - d };
        }
      }
    }
    return { hit: false };
  }
  updateEffects(t, wetness, nightFactor, dest) {
    this.waterRail.update(t);
    this.roadBuilder.setWetness(wetness);
    if (this.streetlights) this.streetlights.userData.lampMat.emissiveIntensity = nightFactor * 1.9;
    if (dest) {
      this.destBeacon.visible = true;
      this.destBeacon.position.set(dest.x, this.getGroundHeight(dest.x, dest.z), dest.z);
    } else this.destBeacon.visible = false;
  }
}