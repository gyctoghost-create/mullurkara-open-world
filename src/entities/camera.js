import * as THREE from 'three';

export class CameraRig {
  constructor(camera, world, settings) {
    this.camera = camera; this.world = world; this.settings = settings;
    this.yaw = 0; this.pitch = 0.28; this.dist = 6.5;
    this._pos = new THREE.Vector3(); this._look = new THREE.Vector3();
  }
  update(dt, look, target, inVehicle, mode) {
    const sens = (this.settings.get('cameraSensitivity') || 1) * (this.settings.get('mouseSensitivity') || 1) * 0.0045;
    const inv = this.settings.get('invertY') ? -1 : 1;
    this.yaw -= look.dx * sens;
    this.pitch = Math.max(-0.22, Math.min(1.18, this.pitch + look.dy * sens * inv));
    if (look.wheel) this.dist = Math.max(3.5, Math.min(18, this.dist + look.wheel * 0.9));

    const followYaw = inVehicle ? target.yaw + (Math.abs(look.dx) > 0.1 ? 0 : 0) : this.yaw;
    if (inVehicle && Math.abs(look.dx) < 0.5) {
      let d = target.yaw - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * Math.min(1, dt * 3.8);
    }

    if (mode === 'first') {
      const h = inVehicle ? (target.spec?.height || 1.5) * 0.78 : 1.66;
      const y = this.yaw;
      this._pos.set(target.x, target.y + h, target.z);
      this._look.set(target.x + Math.sin(y) * 24, target.y + h - Math.sin(this.pitch) * 6, target.z + Math.cos(y) * 24);
      this.camera.position.copy(this._pos); this.camera.lookAt(this._look);
      return;
    }

    const d = inVehicle ? Math.max(this.dist, (target.spec?.length || 4) * 2.15) : this.dist;
    const tx = target.x - Math.sin(this.yaw) * d * Math.cos(this.pitch);
    const tz = target.z - Math.cos(this.yaw) * d * Math.cos(this.pitch);
    const minGround = this.world.getGroundHeight(tx, tz) + 1.4;
    const ty = Math.max(minGround, target.y + (inVehicle ? 2.4 : 2.1) + Math.sin(this.pitch) * d);
    this._pos.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 9));
    this.camera.position.copy(this._pos);
    this.camera.lookAt(target.x, target.y + (inVehicle ? 1.4 : 1.35), target.z);
  }
}