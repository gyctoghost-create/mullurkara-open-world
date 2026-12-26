import * as THREE from 'three';

export class PlayerController {
  constructor(scene, world) {
    this.world = world;
    this.x = 0; this.y = 0; this.z = 0; this.vy = 0; this.yaw = 0;
    this.speed = 0; this.onGround = true; this.walkPhase = 0;
    this.mesh = this._buildMesh(); scene.add(this.mesh);
  }
  _buildMesh() {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.7 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.8 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), shirt); torso.position.y = 1.18; torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skin); head.position.y = 1.66; head.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), pants); legL.position.set(-0.12, 0.48, 0);
    const legR = legL.clone(); legR.position.x = 0.12;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), shirt); armL.position.set(-0.32, 1.12, 0);
    const armR = armL.clone(); armR.position.x = 0.32;
    g.add(torso, head, legL, legR, armL, armR);
    g.userData = { legL, legR, armL, armR };
    return g;
  }
  setPosition(x, z, yaw = 0) {
    this.x = x; this.z = z; this.y = this.world.getGroundHeight(x, z); this.vy = 0; this.yaw = yaw; this.onGround = true;
    this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.y = this.yaw;
  }
  update(dt, axes, camYaw) {
    const spd = axes.sprint ? 8.8 : 4.6;
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    // Forward matches camera look vector
    const vx = (sin * axes.forward - cos * axes.right) * spd;
    const vz = (cos * axes.forward + sin * axes.right) * spd;
    this.x += vx * dt; this.z += vz * dt;
    const col = this.world.checkBuildingCollision(this.x, this.z, 0.45);
    if (col.hit) { this.x += col.nx * col.overlap; this.z += col.nz * col.overlap; }
    this.speed = Math.hypot(vx, vz);
    if (this.speed > 0.25) {
      const targetYaw = Math.atan2(vx, vz);
      let d = targetYaw - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * Math.min(1, dt * 10);
      this.walkPhase += dt * (axes.sprint ? 12 : 7.5);
    } else this.walkPhase = 0;
    const ground = this.world.getGroundHeight(this.x, this.z);
    if (axes.jump && this.onGround) { this.vy = 6.8; this.onGround = false; }
    this.vy -= 18.5 * dt; this.y += this.vy * dt;
    if (this.y <= ground) { this.y = ground; this.vy = 0; this.onGround = true; }
    this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.y = this.yaw;
    const swing = Math.sin(this.walkPhase) * (this.speed > 0.25 ? 0.55 : 0);
    const { legL, legR, armL, armR } = this.mesh.userData;
    legL.rotation.x = swing; legR.rotation.x = -swing; armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
  }
}