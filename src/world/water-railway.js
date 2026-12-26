import * as THREE from 'three';

export class WaterRailwayBuilder {
  constructor(terrain) {
    this.terrain = terrain;
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x256f7d, roughness: 0.16, metalness: 0.45, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    this.ballastMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.96, side: THREE.DoubleSide });
    this.railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.8, roughness: 0.35 });
    this.platformMat = new THREE.MeshStandardMaterial({ color: 0xd4cfc4, roughness: 0.9 });
    this.powerMat = new THREE.LineBasicMaterial({ color: 0x262b30, transparent: true, opacity: 0.6 });
    this.towerMat = new THREE.MeshStandardMaterial({ color: 0x5c646d, metalness: 0.6, roughness: 0.5 });
  }
  _ribbon(pts, width, yOff, mat) {
    const v = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i+1], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx,dz);
      if (l < 0.2) continue;
      const nx = (-dz/l)*(width/2), nz = (dx/l)*(width/2);
      const ya = this.terrain.sampleHeight(a[0],a[1]) + yOff, yb = this.terrain.sampleHeight(b[0],b[1]) + yOff;
      v.push(a[0]+nx,ya,a[1]+nz, a[0]-nx,ya,a[1]-nz, b[0]+nx,yb,b[1]+nz, b[0]+nx,yb,b[1]+nz, a[0]-nx,ya,a[1]-nz, b[0]-nx,yb,b[1]-nz);
    }
    if (!v.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  buildStatic(landuse, infra) {
    const group = new THREE.Group();
    for (const wl of landuse?.waterLines || []) {
      const m = this._ribbon(wl.p, wl.w || 4, 0.04, this.waterMat); if (m) group.add(m);
    }
    for (const wp of landuse?.waterPolys || []) {
      if (!wp.p || wp.p.length < 3) continue;
      const ox = wp.p[0][0], oz = wp.p[0][1], sh = new THREE.Shape();
      sh.moveTo(0, 0); for (let i = 1; i < wp.p.length; i++) sh.lineTo(wp.p[i][0]-ox, -(wp.p[i][1]-oz));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI/2);
      const m = new THREE.Mesh(g, this.waterMat); m.position.set(ox, this.terrain.sampleHeight(ox,oz)+0.06, oz); group.add(m);
    }
    for (const rl of infra?.railLines || []) {
      const bed = this._ribbon(rl.p, 3.6, 0.18, this.ballastMat); if (bed) group.add(bed);
      const r1 = this._ribbon(rl.p, 0.18, 0.34, this.railMat); if (r1) group.add(r1);
    }
    for (const rn of infra?.railNodes || []) {
      if (rn.t === 'station' || rn.t === 'halt') {
        const y = this.terrain.sampleHeight(rn.x, rn.z);
        const plat = new THREE.Mesh(new THREE.BoxGeometry(6, 0.9, 68), this.platformMat);
        plat.position.set(rn.x + 3.5, y + 0.45, rn.z); group.add(plat);
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 5.5), new THREE.MeshStandardMaterial({ color: 0xf4b400 }));
        sign.position.set(rn.x + 3.5, y + 2.2, rn.z); group.add(sign);
      }
    }
    for (const tw of infra?.powerTowers || []) {
      const y = this.terrain.sampleHeight(tw.x, tw.z);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.8, 18, 4), this.towerMat);
      m.position.set(tw.x, y + 9, tw.z); group.add(m);
    }
    for (const pl of infra?.powerLines || []) {
      if (!pl.p || pl.p.length < 2) continue;
      const pts = pl.p.map((p) => new THREE.Vector3(p[0], this.terrain.sampleHeight(p[0], p[1]) + 17.5, p[1]));
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.powerMat));
    }
    return group;
  }
  update(t) {
    this.waterMat.color.setHSL(0.53 + Math.sin(t * 0.4) * 0.008, 0.54, 0.32);
  }
}