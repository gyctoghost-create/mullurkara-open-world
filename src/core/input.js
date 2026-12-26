export class InputManager {
  constructor(canvas, bus) {
    this.canvas = canvas; this.bus = bus; this.keys = new Set();
    this.mouseDX = 0; this.mouseDY = 0; this.wheelDelta = 0;
    this.dragging = false; this.lastX = 0; this.lastY = 0; this.enabled = false;
    this.touchMove = { x: 0, y: 0 }; this.touchSteer = 0; this.touchAccel = 0; this.touchBrake = 0; this.touchHandbrake = false;
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this._bind();
  }
  _bind() {
    addEventListener('keydown', (e) => {
      if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code) && this.enabled) e.preventDefault();
      const first = !this.keys.has(e.code); this.keys.add(e.code);
      if (first) this.bus.emit('input:key', e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.touchMove.x = 0; this.touchMove.y = 0; this.touchSteer = 0; this.touchAccel = 0; this.touchBrake = 0; this.touchHandbrake = false; });
    this.canvas.addEventListener('mousedown', (e) => { if (!this.enabled || e.button !== 0) return; this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY; });
    addEventListener('mouseup', () => (this.dragging = false));
    addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
      else if (this.dragging) { this.mouseDX += e.clientX - this.lastX; this.mouseDY += e.clientY - this.lastY; this.lastX = e.clientX; this.lastY = e.clientY; }
    });
    this.canvas.addEventListener('wheel', (e) => { if (this.enabled) this.wheelDelta += Math.sign(e.deltaY); }, { passive: true });
    let tid = null, tx = 0, ty = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) if (tid === null && t.clientX > innerWidth * 0.28) { tid = t.identifier; tx = t.clientX; ty = t.clientY; }
    }, { passive: true });
    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.enabled || tid === null) return;
      for (const t of e.changedTouches) if (t.identifier === tid) { this.mouseDX += (t.clientX - tx) * 1.4; this.mouseDY += (t.clientY - ty) * 1.4; tx = t.clientX; ty = t.clientY; }
    }, { passive: true });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === tid) tid = null; };
    this.canvas.addEventListener('touchend', end, { passive: true });
    this.canvas.addEventListener('touchcancel', end, { passive: true });
  }
  consumeLook() { const o = { dx: this.mouseDX, dy: this.mouseDY, wheel: this.wheelDelta }; this.mouseDX = 0; this.mouseDY = 0; this.wheelDelta = 0; return o; }
  isDown(c) { return this.keys.has(c); }
  getPlayerAxes() {
    let f = (this.isDown('KeyW')||this.isDown('ArrowUp')?1:0) - (this.isDown('KeyS')||this.isDown('ArrowDown')?1:0) - this.touchMove.y;
    let r = (this.isDown('KeyD')||this.isDown('ArrowRight')?1:0) - (this.isDown('KeyA')||this.isDown('ArrowLeft')?1:0) + this.touchMove.x;
    const len = Math.hypot(f, r); if (len > 1) { f /= len; r /= len; }
    return { forward: f, right: r, sprint: this.isDown('ShiftLeft')||this.isDown('ShiftRight')||Math.hypot(this.touchMove.x,this.touchMove.y)>0.85, jump: this.isDown('Space') };
  }
  getVehicleAxes() {
    return {
      throttle: Math.min(1, (this.isDown('KeyW')||this.isDown('ArrowUp')?1:0) + this.touchAccel),
      brake: Math.min(1, (this.isDown('KeyS')||this.isDown('ArrowDown')?1:0) + this.touchBrake),
      steer: Math.max(-1, Math.min(1, (this.isDown('KeyA')||this.isDown('ArrowLeft')?1:0) - (this.isDown('KeyD')||this.isDown('ArrowRight')?1:0) - this.touchSteer)),
      handbrake: this.isDown('Space') || this.touchHandbrake,
    };
  }
}