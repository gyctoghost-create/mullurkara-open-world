import * as THREE from 'three';

function makeAsphaltTex(hasDash = true, colorHex = '#2f343a', lineHex = '#f1f3f5') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colorHex; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const g = 35 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${g},${g+2},${g+4},0.28)`;
    ctx.fillRect(Math.random()*128, Math.random()*128, 2, 2);
  }
  if (hasDash) {
    ctx.fillStyle = 'rgba(235,238,242,0.75)';
    ctx.fillRect(4, 0, 3, 128); ctx.fillRect(121, 0, 3, 128);
    ctx.fillStyle = lineHex;
    ctx.fillRect(62, 10, 4, 46); ctx.fillRect(62, 74, 4, 46);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export class RoadBuilder {
  constructor(terrain) {
    this.terrain = terrain;
    this.asphaltMain = new THREE.MeshStandardMaterial({ map: makeAsphaltTex(true, '#2b3036', '#f6c244'), roughness: 0.86, side: THREE.DoubleSide });
    this.asphaltLocal = new THREE.MeshStandardMaterial({ map: makeAsphaltTex(false, '#363b42'), roughness: 0.9, side: THREE.DoubleSide });
    this.laterite = new THREE.MeshStandardMaterial({ color: 0x8e5f43, roughness: 0.97, side: THREE.DoubleSide });
    this.bridgeMat = new THREE.MeshStandardMaterial({ color: 0x707780, roughness: 0.9 });
  }
  setWetness(w) {
    this.asphaltMain.roughness = THREE.MathUtils.lerp(0.86, 0.24, w);
    this.asphaltLocal.roughness = THREE.MathUtils.lerp(0.90, 0.30, w);
  }
  buildForRoads(roads) {
    const group = new THREE.Group();
    const buckets = { main: { v: [], u: [] }, local: { v: [], u: [] }, unpaved: { v: [], u: [] } };
    for (const r of roads) {
      const k = (r.hw === 'track' || r.hw === 'path' || r.s === 'unpaved' || r.s === 'dirt') ? 'unpaved'
        : (['primary','trunk','secondary','tertiary'].includes(r.hw) ? 'main' : 'local');
      const bk = buckets[k], hw = r.w * 0.5, yOff = r.br ? 0.85 : (k === 'main' ? 0.22 : k === 'local' ? 0.16 : 0.10);
      let vLen = 0;
      for (let i = 0; i < r.p.length - 1; i++) {
        const a = r.p[i], b = r.p[i+1], dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz);
        if (len < 0.2) continue;
        const nx = (-dz/len)*hw, nz = (dx/len)*hw;
        const ya = this.terrain.sampleHeight(a[0], a[1]) + yOff;
        const yb = this.terrain.sampleHeight(b[0], b[1]) + yOff;
        bk.v.push(a[0]+nx,ya,a[1]+nz, a[0]-nx,ya,a[1]-nz, b[0]+nx,yb,b[1]+nz, b[0]+nx,yb,b[1]+nz, a[0]-nx,ya,a[1]-nz, b[0]-nx,yb,b[1]-nz);
        const v0 = vLen / 10, v1 = (vLen + len) / 10; vLen += len;
        bk.u.push(0,v0, 1,v0, 0,v1, 0,v1, 1,v0, 1,v1);
        if (r.br && i % 2 === 0) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, len), this.bridgeMat);
          rail.position.set((a[0]+b[0])/2 + nx*1.04, (ya+yb)/2 + 0.45, (a[1]+b[1])/2 + nz*1.04);
          rail.rotation.y = Math.atan2(dx, dz);
          group.add(rail);
          const rail2 = rail.clone(); rail2.position.set((a[0]+b[0])/2 - nx*1.04, (ya+yb)/2 + 0.45, (a[1]+b[1])/2 - nz*1.04);
          group.add(rail2);
        }
      }
    }
    const pushMesh = (bk, mat) => {
      if (!bk.v.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.v, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.u, 2));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; group.add(m);
    };
    pushMesh(buckets.main, this.asphaltMain);
    pushMesh(buckets.local, this.asphaltLocal);
    pushMesh(buckets.unpaved, this.laterite);
    return group;
  }
}