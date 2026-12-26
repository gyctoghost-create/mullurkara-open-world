import * as THREE from 'three';

function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export class VegetationBuilder {
  constructor(terrain) {
    this.terrain = terrain;
    this.trunkGeo = new THREE.CylinderGeometry(0.11, 0.22, 10.5, 6);
    this.trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b523b, roughness: 0.96 });
    this.frondGeo = new THREE.ConeGeometry(2.7, 2.0, 7);
    this.palmMat = new THREE.MeshStandardMaterial({ color: 0x2a6e2f, roughness: 0.88 });
    this.treeGeo = new THREE.DodecahedronGeometry(2.8, 0);
    this.treeMat = new THREE.MeshStandardMaterial({ color: 0x265928, roughness: 0.92 });
    this.treeTrunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 4.2, 5);
    this.swayGroups = [];
  }
  buildChunk(cx, cz, size, density, buildings, roads) {
    const baseCount = Math.round(62 * density);
    if (baseCount <= 0) return null;
    const palms = [], trees = [], dummy = new THREE.Object3D();
    for (let i = 0; i < baseCount; i++) {
      const seed = cx * 0.13 + cz * 0.37 + i * 1.91;
      const x = cx + (hash(seed) - 0.5) * size;
      const z = cz + (hash(seed + 11.3) - 0.5) * size;
      // Avoid placing inside buildings
      let blocked = false;
      for (let j = 0; j < buildings.length; j++) {
        const b = buildings[j];
        if ((b.c[0]-x)**2 + (b.c[1]-z)**2 < 100) { blocked = true; break; }
      }
      if (blocked) continue;
      // Avoid center of roads
      for (let j = 0; j < roads.length && !blocked; j++) {
        const r = roads[j], minD = r.w * 0.65 + 2.2;
        for (let k = 0; k < r.p.length - 1; k += 2) {
          const a = r.p[k];
          if ((a[0]-x)**2 + (a[1]-z)**2 < minD * minD) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      const y = this.terrain.sampleHeight(x, z);
      const s = 0.72 + hash(seed + 5.7) * 0.58;
      if (hash(seed + 23.1) < 0.66) palms.push({ x, y, z, s, tilt: (hash(seed+3)-0.5)*0.16, rot: hash(seed+7)*6.28 });
      else trees.push({ x, y, z, s, rot: hash(seed+9)*6.28 });
    }
    const group = new THREE.Group();
    if (palms.length) {
      const tMesh = new THREE.InstancedMesh(this.trunkGeo, this.trunkMat, palms.length);
      const fMesh = new THREE.InstancedMesh(this.frondGeo, this.palmMat, palms.length);
      palms.forEach((p, idx) => {
        dummy.position.set(p.x, p.y + 5.1*p.s, p.z); dummy.scale.set(p.s, p.s, p.s); dummy.rotation.set(p.tilt, p.rot, p.tilt*0.5); dummy.updateMatrix();
        tMesh.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x + p.tilt*2.6, p.y + 10.2*p.s, p.z); dummy.scale.set(p.s*1.1, p.s*0.85, p.s*1.1); dummy.updateMatrix();
        fMesh.setMatrixAt(idx, dummy.matrix);
      });
      group.add(tMesh, fMesh);
    }
    if (trees.length) {
      const trMesh = new THREE.InstancedMesh(this.treeTrunkGeo, this.trunkMat, trees.length);
      const crMesh = new THREE.InstancedMesh(this.treeGeo, this.treeMat, trees.length);
      trees.forEach((p, idx) => {
        dummy.position.set(p.x, p.y + 2.0*p.s, p.z); dummy.scale.set(p.s, p.s, p.s); dummy.rotation.set(0, p.rot, 0); dummy.updateMatrix();
        trMesh.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, p.y + 4.9*p.s, p.z); dummy.scale.set(p.s*1.05, p.s*0.95, p.s*1.05); dummy.updateMatrix();
        crMesh.setMatrixAt(idx, dummy.matrix);
      });
      group.add(trMesh, crMesh);
    }
    return group;
  }
}