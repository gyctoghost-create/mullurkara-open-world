import * as THREE from 'three';
import { GeoProjection } from '../core/geo.js';

export class TerrainSystem {
  constructor(hmMeta, hmData, landuse) {
    this.meta = hmMeta; this.data = hmData;
    this.w = hmMeta.width; this.h = hmMeta.height;
    this.minX = hmMeta.minX; this.maxX = hmMeta.maxX;
    this.minZ = hmMeta.minZ; this.maxZ = hmMeta.maxZ;
    this.spanX = this.maxX - this.minX; this.spanZ = this.maxZ - this.minZ;
    this.landPolys = landuse?.landPolys || [];
    this.avgElev = (hmMeta.minElev + hmMeta.maxElev) * 0.5;
  }

  sampleHeight(x, z) {
    const u = Math.max(0, Math.min(1, (x - this.minX) / (this.spanX || 1)));
    const v = Math.max(0, Math.min(1, (z - this.minZ) / (this.spanZ || 1)));
    const gx = u * (this.w - 1), gz = v * (this.h - 1);
    const x0 = Math.floor(gx), z0 = Math.floor(gz);
    const x1 = Math.min(this.w - 1, x0 + 1), z1 = Math.min(this.h - 1, z0 + 1);
    const fx = gx - x0, fz = gz - z0;
    const h00 = this.data[z0 * this.w + x0], h10 = this.data[z0 * this.w + x1];
    const h01 = this.data[z1 * this.w + x0], h11 = this.data[z1 * this.w + x1];
    return (h00*(1-fx) + h10*fx)*(1-fz) + (h01*(1-fx) + h11*fx)*fz;
  }

  buildChunkMesh(cx, cz, size, segs = 28) {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx, wz = pos.getZ(i) + cz;
      const y = this.sampleHeight(wx, wz);
      pos.setY(i, y);
      // Kerala midland palette based on elevation + gentle noise variation
      const rel = (y - this.meta.minElev) / Math.max(15, this.meta.maxElev - this.meta.minElev);
      const n = (Math.sin(wx * 0.017) * Math.cos(wz * 0.019) + 1) * 0.5;
      if (rel < 0.22) col.setRGB(0.28 + n*0.07, 0.48 + n*0.08, 0.21); // lush paddy lowlands
      else if (rel < 0.58) col.setRGB(0.24 + n*0.09, 0.43 + n*0.07, 0.19); // coconut midlands
      else if (rel < 0.82) col.setRGB(0.21 + n*0.06, 0.36 + n*0.05, 0.18); // forested slopes
      else col.setRGB(0.36 + n*0.08, 0.35 + n*0.05, 0.26); // rocky laterite hilltops
      colors[i*3] = col.r; colors[i*3+1] = col.g; colors[i*3+2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    return mesh;
  }

  getLanduseAt(x, z) {
    for (let i = 0; i < Math.min(this.landPolys.length, 400); i++) {
      const lp = this.landPolys[i];
      if (GeoProjection.pointInPolygonXZ(x, z, lp.p)) return lp.t;
    }
    return 'mixed';
  }
}