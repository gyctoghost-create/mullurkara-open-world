import * as THREE from 'three';

export class LandmarksBuilder {
  constructor(terrain) { this.terrain = terrain; }
  buildBoundary(ringXZ) {
    if (!ringXZ || ringXZ.length < 3) return null;
    const pts = ringXZ.map((p) => new THREE.Vector3(p[0], this.terrain.sampleHeight(p[0], p[1]) + 1.8, p[1]));
    pts.push(pts[0].clone());
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf6b93b, transparent: true, opacity: 0.72 }));
  }
  buildStreetlights(roads) {
    const poles = [];
    for (const r of roads) {
      if (!['primary','trunk','secondary'].includes(r.hw)) continue;
      for (let i = 0; i < r.p.length - 1; i += 3) {
        const a = r.p[i], b = r.p[i+1], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx,dz) || 1;
        poles.push({ x: a[0] + (-dz/l)*(r.w*0.56), z: a[1] + (dx/l)*(r.w*0.56) });
      }
    }
    if (!poles.length) return null;
    const max = Math.min(poles.length, 320);
    const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 5), new THREE.MeshStandardMaterial({ color: 0x495057 }), max);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xffd166, emissiveIntensity: 0.0 });
    const lampMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.14, 0.55), lampMat, max);
    const d = new THREE.Object3D();
    for (let i = 0; i < max; i++) {
      const p = poles[i], y = this.terrain.sampleHeight(p.x, p.z);
      d.position.set(p.x, y + 3.1, p.z); d.updateMatrix(); poleMesh.setMatrixAt(i, d.matrix);
      d.position.set(p.x, y + 6.2, p.z); d.updateMatrix(); lampMesh.setMatrixAt(i, d.matrix);
    }
    const g = new THREE.Group(); g.add(poleMesh, lampMesh); g.userData.lampMat = lampMat; return g;
  }
  buildDestBeacon() {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 55, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x38c172, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 27.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 8, 24), new THREE.MeshBasicMaterial({ color: 0x6ef0a4 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
    g.add(beam, ring); g.visible = false; return g;
  }
}