import * as THREE from 'three';
import { VEHICLE_CATALOG } from '../core/constants.js';

export class VehicleEntity {
  constructor(scene, world, spec = VEHICLE_CATALOG[0]) {
    this.scene = scene; this.world = world; this.spec = spec;
    this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.speed = 0;
    this.steerAngle = 0; this.wheelSpin = 0; this.pitchTilt = 0; this.rollTilt = 0;
    this.wheels = []; this.headlights = [];
    this.mesh = this._buildMesh(spec);
    scene.add(this.mesh);
  }
  setSpec(spec) {
    this.scene.remove(this.mesh);
    this.spec = spec; this.wheels = []; this.headlights = [];
    this.mesh = this._buildMesh(spec);
    this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.y = this.yaw;
    this.scene.add(this.mesh);
  }
  _buildMesh(s) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: s.color, metalness: 0.35, roughness: 0.42 });
    const accMat = new THREE.MeshStandardMaterial({ color: s.accent, roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.65, roughness: 0.15 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cf, metalness: 0.7, roughness: 0.3 });

    const body = new THREE.Group(); g.add(body); g.userData.body = body;
    if (s.twoWheeler) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.42, s.height * 0.42, s.length * 0.62), bodyMat);
      frame.position.y = s.wheelRadius + 0.25; body.add(frame);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.5, 0.14, s.length * 0.36), accMat);
      seat.position.set(0, s.wheelRadius + 0.52, -0.18); body.add(seat);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(s.width * 1.05, 0.08, 0.08), accMat);
      bar.position.set(0, s.height * 0.85, s.wheelBase * 0.36); body.add(bar);
    } else if (s.threeWheeler) {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(s.width, s.height * 0.46, s.length), bodyMat);
      tub.position.y = s.wheelRadius + s.height * 0.25; body.add(tub);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.96, s.height * 0.42, s.length * 0.78), accMat);
      canopy.position.set(0, s.wheelRadius + s.height * 0.66, -0.18); body.add(canopy);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.88, 0.44, 0.08), glassMat);
      wind.position.set(0, s.wheelRadius + s.height * 0.56, s.length * 0.34); body.add(wind);
    } else {
      const baseH = s.id === 'bus' ? s.height * 0.44 : s.id === 'van' ? s.height * 0.48 : s.height * 0.42;
      const base = new THREE.Mesh(new THREE.BoxGeometry(s.width, baseH, s.length), bodyMat);
      base.position.y = s.wheelRadius + baseH * 0.5; base.castShadow = true; body.add(base);
      const cabLen = s.id === 'bus' ? s.length * 0.96 : s.id === 'pickup' ? s.length * 0.42 : s.id === 'van' ? s.length * 0.88 : s.id === 'suv' ? s.length * 0.68 : s.id === 'sedan' ? s.length * 0.52 : s.length * 0.58;
      const cabH = s.id === 'bus' ? s.height * 0.42 : s.height * 0.40;
      const cabZ = s.id === 'pickup' ? s.length * 0.14 : s.id === 'bus' ? 0 : -s.length * 0.08;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.92, cabH, cabLen), s.id === 'bus' ? accMat : glassMat);
      cab.position.set(0, s.wheelRadius + baseH + cabH * 0.45, cabZ); cab.castShadow = true; body.add(cab);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.90, 0.09, cabLen * 0.94), bodyMat);
      roof.position.set(0, s.wheelRadius + baseH + cabH * 0.9, cabZ); body.add(roof);
    }

    // Headlight beam & glow
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffe082, emissiveIntensity: 0.4 });
    const hlPositions = s.twoWheeler || s.threeWheeler ? [0] : [-s.width * 0.34, s.width * 0.34];
    for (const hx of hlPositions) {
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.08), hlMat);
      bulb.position.set(hx, s.wheelRadius + 0.42, s.length * 0.5 + 0.01);
      body.add(bulb);
      if (hx <= 0) {
        const spot = new THREE.SpotLight(0xfff1c4, 0, 32, 0.55, 0.5, 1.4);
        spot.position.set(0, s.wheelRadius + 0.6, s.length * 0.5);
        const tgt = new THREE.Object3D(); tgt.position.set(0, 0.2, s.length * 0.5 + 14);
        body.add(spot, tgt); spot.target = tgt; this.headlights.push({ spot, mat: hlMat });
      }
    }

    // Wheels
    const wGeo = new THREE.CylinderGeometry(s.wheelRadius, s.wheelRadius, s.twoWheeler ? 0.12 : 0.24, 14);
    wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(s.wheelRadius * 0.56, s.wheelRadius * 0.56, s.twoWheeler ? 0.13 : 0.25, 10);
    rGeo.rotateZ(Math.PI / 2);
    const wPts = s.twoWheeler ? [[0, s.wheelBase*0.5],[0, -s.wheelBase*0.5]]
      : s.threeWheeler ? [[0, s.wheelBase*0.52],[-s.width*0.46, -s.wheelBase*0.48],[s.width*0.46, -s.wheelBase*0.48]]
      : [[-s.width*0.5, s.wheelBase*0.5],[s.width*0.5, s.wheelBase*0.5],[-s.width*0.5, -s.wheelBase*0.5],[s.width*0.5, -s.wheelBase*0.5]];
    for (const [wx, wz] of wPts) {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wGeo, tireMat), new THREE.Mesh(rGeo, rimMat));
      wg.position.set(wx, s.wheelRadius, wz);
      g.add(wg); this.wheels.push({ mesh: wg, front: wz > 0 });
    }
    return g;
  }
  place(x, z, yaw = 0) {
    this.x = x; this.z = z; this.y = this.world.getGroundHeight(x, z); this.yaw = yaw; this.speed = 0;
    this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.y = this.yaw;
  }
  resetUpright() {
    this.speed = 0; this.pitchTilt = 0; this.rollTilt = 0;
    this.y = this.world.getGroundHeight(this.x, this.z) + 0.2;
    this.mesh.position.set(this.x, this.y, this.z);
  }
  update(dt, axes, driven, nightFactor) {
    const s = this.spec;
    let accelIn = 0;
    if (driven) {
      if (axes.handbrake) {
        this.speed *= Math.max(0, 1 - dt * 6.5);
      } else if (axes.throttle > 0) {
        accelIn = axes.throttle * s.accel;
        this.speed = Math.min(s.maxSpeed, this.speed + accelIn * dt);
      } else if (axes.brake > 0) {
        if (this.speed > 0.5) { this.speed = Math.max(0, this.speed - s.brake * axes.brake * dt); accelIn = -s.brake * 0.6; }
        else this.speed = Math.max(-s.maxSpeed * 0.34, this.speed - s.accel * 0.6 * axes.brake * dt);
      } else {
        this.speed *= Math.max(0, 1 - dt * 1.15);
      }
      this.steerAngle += (axes.steer * 0.45 - this.steerAngle) * Math.min(1, dt * 8);
      if (Math.abs(this.speed) > 0.25) {
        const turnScale = Math.min(1, Math.abs(this.speed) / 6.5);
        this.yaw += axes.steer * s.turnRate * turnScale * Math.sign(this.speed) * dt;
      }
    } else {
      this.speed *= Math.max(0, 1 - dt * 3.0);
      this.steerAngle *= Math.max(0, 1 - dt * 8);
    }

    this.x += Math.sin(this.yaw) * this.speed * dt;
    this.z += Math.cos(this.yaw) * this.speed * dt;
    const col = this.world.checkBuildingCollision(this.x, this.z, s.width * 0.55);
    if (col.hit) { this.x += col.nx * col.overlap; this.z += col.nz * col.overlap; this.speed *= -0.2; }

    this.y = this.world.getGroundHeight(this.x, this.z);
    // Suspension & body lean
    const targetPitch = -accelIn * 0.004;
    const targetRoll = (this.steerAngle * Math.min(1, Math.abs(this.speed)/15)) * (s.twoWheeler ? -0.52 : 0.14);
    this.pitchTilt += (targetPitch - this.pitchTilt) * Math.min(1, dt * 7);
    this.rollTilt += (targetRoll - this.rollTilt) * Math.min(1, dt * 7);
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.yaw;
    if (this.mesh.userData.body) {
      this.mesh.userData.body.rotation.x = this.pitchTilt;
      this.mesh.userData.body.rotation.z = this.rollTilt;
    }
    this.wheelSpin += (this.speed / s.wheelRadius) * dt;
    for (const w of this.wheels) { w.mesh.rotation.x = this.wheelSpin; if (w.front) w.mesh.rotation.y = this.steerAngle; }
    for (const h of this.headlights) { h.spot.intensity = driven ? nightFactor * 22 : nightFactor * 6; h.mat.emissiveIntensity = nightFactor * 1.8 + (driven ? 0.3 : 0); }
  }
  getGearLabel() {
    if (Math.abs(this.speed) < 0.3) return 'N';
    if (this.speed < -0.3) return 'R';
    if (this.spec.gears === 1) return 'D';
    const g = Math.min(this.spec.gears, 1 + Math.floor((Math.abs(this.speed) / this.spec.maxSpeed) * this.spec.gears));
    return `G${g}`;
  }
}