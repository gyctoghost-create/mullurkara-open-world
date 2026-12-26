import * as THREE from 'three';

const WALL_COLORS = [0xf4ede1, 0xf7dfc4, 0xe8d5cb, 0xdbe7e1, 0xdfe6ee, 0xf3e8aa, 0xeee5dc, 0xdde0d3];
const ROOF_COLORS = [0xa8432b, 0x8e3a25, 0x994a2d, 0x737c82, 0x5d6d7e, 0x6f4e37];

export class BuildingBuilder {
  constructor(terrain) {
    this.terrain = terrain;
    this.wallMats = WALL_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
    this.roofMats = ROOF_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.84 }));
    this.templeWall = new THREE.MeshStandardMaterial({ color: 0xf7e7c8, roughness: 0.85 });
    this.templeRoof = new THREE.MeshStandardMaterial({ color: 0xa63a21, roughness: 0.78 });
    this.schoolWall = new THREE.MeshStandardMaterial({ color: 0xf2f0d8, roughness: 0.88 });
    this.commercialWall = new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.75 });
  }
  buildChunk(buildings, shadows = true) {
    const group = new THREE.Group();
    for (const b of buildings) {
      if (!b.p || b.p.length < 3) continue;
      const shape = new THREE.Shape();
      const ox = b.c[0], oz = b.c[1];
      shape.moveTo(b.p[0][0] - ox, -(b.p[0][1] - oz));
      for (let i = 1; i < b.p.length; i++) shape.lineTo(b.p[i][0] - ox, -(b.p[i][1] - oz));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const id = Math.abs(b.id || 1);
      let wMat = this.wallMats[id % this.wallMats.length];
      let rMat = this.roofMats[id % this.roofMats.length];
      if (b.rel === 'hindu' || b.t === 'temple') { wMat = this.templeWall; rMat = this.templeRoof; }
      else if (b.t === 'school' || b.am === 'school') { wMat = this.schoolWall; }
      else if (['commercial','retail','shop'].includes(b.t)) { wMat = this.commercialWall; }
      const mesh = new THREE.Mesh(geo, [rMat, wMat]);
      const baseY = this.terrain.sampleHeight(ox, oz) - 0.5;
      mesh.position.set(ox, baseY, oz);
      if (shadows) { mesh.castShadow = true; mesh.receiveShadow = true; }
      group.add(mesh);
      // Simple pitched terracotta roof overhang for typical Kerala homes
      if (b.h < 7.8 && !['commercial','retail','industrial','warehouse'].includes(b.t) && b.p.length === 4) {
        const w = Math.hypot(b.p[1][0]-b.p[0][0], b.p[1][1]-b.p[0][1]);
        const d = Math.hypot(b.p[2][0]-b.p[1][0], b.p[2][1]-b.p[1][1]);
        if (w > 2.5 && d > 2.5 && w < 30 && d < 30) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 1.35, 4), rMat);
          cap.position.set(ox, baseY + b.h + 0.62, oz);
          cap.rotation.y = Math.atan2(b.p[1][0]-b.p[0][0], b.p[1][1]-b.p[0][1]) + Math.PI / 4;
          cap.scale.set(w / Math.max(w,d), 1, d / Math.max(w,d));
          group.add(cap);
        }
      }
    }
    return group;
  }
}