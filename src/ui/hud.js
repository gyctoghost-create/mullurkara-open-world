export class HudUI {
  constructor(input, bus, settings) {
    this.input = input; this.bus = bus; this.settings = settings;
    this.root = document.getElementById('hud');
    this.clockEl = document.getElementById('hud-clock');
    this.timeBadgeEl = document.getElementById('hud-time-badge');
    this.dateEl = document.getElementById('hud-date');
    this.weatherEl = document.getElementById('hud-weather');
    this.weatherBadgeEl = document.getElementById('hud-weather-badge');
    this.coordsEl = document.getElementById('hud-coords');
    this.navEl = document.getElementById('hud-nav-info');
    this.speedEl = document.getElementById('hud-speed');
    this.gearEl = document.getElementById('hud-gear');
    this.camPillEl = document.getElementById('hud-cam-pill');
    this.camBtn = document.getElementById('hud-btn-cam');
    this.vehNameEl = document.getElementById('hud-vehicle-name');
    this.promptEl = document.getElementById('hud-prompt');
    this.fpsEl = document.getElementById('hud-fps');
    this.minimapBox = document.getElementById('minimap-box');
    this.driveBtns = document.getElementById('mobile-drive-btns');
    this.toastEl = document.getElementById('toast');
    this._bindMobile();
  }
  _bindMobile() {
    const zone = document.getElementById('joystick-zone'), knob = document.getElementById('joystick-knob');
    let jid = null, cx = 0, cy = 0;
    const reset = () => { jid = null; this.input.touchMove.x = 0; this.input.touchMove.y = 0; knob.style.transform = 'translate(0px,0px)'; };
    zone.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; const r = zone.getBoundingClientRect(); jid = t.identifier; cx = r.left + r.width/2; cy = r.top + r.height/2; }, { passive: true });
    zone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) if (t.identifier === jid) {
        const dx = t.clientX - cx, dy = t.clientY - cy, max = 38, d = Math.hypot(dx, dy), k = d > max ? max / d : 1;
        this.input.touchMove.x = (dx * k) / max; this.input.touchMove.y = (dy * k) / max;
        knob.style.transform = `translate(${dx*k}px,${dy*k}px)`;
      }
    }, { passive: true });
    zone.addEventListener('touchend', reset, { passive: true });
    zone.addEventListener('touchcancel', reset, { passive: true });
    const hold = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(1); });
      ['pointerup','pointercancel','pointerleave'].forEach((ev) => el.addEventListener(ev, () => fn(0)));
    };
    hold('m-btn-gas', (v) => (this.input.touchAccel = v));
    hold('m-btn-brake', (v) => { this.input.touchBrake = v; this.input.touchHandbrake = !!v; });
    hold('m-btn-left', (v) => (this.input.touchSteer = -v));
    hold('m-btn-right', (v) => (this.input.touchSteer = v));
    document.getElementById('m-btn-cam').onclick = () => this.bus.emit('ui:toggleCam');
    document.getElementById('m-btn-car').onclick = () => this.bus.emit('ui:toggleVehicle');
    document.getElementById('m-btn-map').onclick = () => this.bus.emit('ui:openMap');
    document.getElementById('m-btn-horn').onclick = () => this.bus.emit('ui:horn');
    document.getElementById('hud-btn-map').onclick = () => this.bus.emit('ui:openMap');
    document.getElementById('hud-btn-vehicles').onclick = () => this.bus.emit('ui:openVehicles');
    document.getElementById('hud-btn-cam').onclick = () => this.bus.emit('ui:toggleCam');
    document.getElementById('hud-btn-pause').onclick = () => this.bus.emit('ui:openPause');
  }
  toast(msg, ms = 2400) {
    this.toastEl.textContent = msg; this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastT); this._toastT = setTimeout(() => this.toastEl.classList.add('hidden'), ms);
  }
  update({ timeDisp, wxDisp, lat, lon, speedKmh, gear, camMode, inVehicle, vehicleName, nearVehicle, navDest, navDistM, fps }) {
    this.clockEl.textContent = timeDisp.timeText; this.timeBadgeEl.textContent = timeDisp.modeLabel;
    this.dateEl.textContent = `${timeDisp.dateText} • Mullurkara`;
    this.weatherEl.textContent = `${wxDisp.icon} ${wxDisp.label} ${wxDisp.tempText}`;
    this.weatherBadgeEl.textContent = wxDisp.badge;
    this.weatherBadgeEl.className = 'badge' + (wxDisp.badge === 'LIVE' ? ' badge-live' : '');
    this.coordsEl.textContent = `${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E`;
    this.speedEl.textContent = Math.round(speedKmh); this.gearEl.textContent = gear;
    const cm = camMode === 'first' ? '1ST' : '3RD';
    this.camPillEl.textContent = cm; this.camBtn.textContent = cm === '1ST' ? '1st' : '3rd';
    this.vehNameEl.textContent = inVehicle ? vehicleName : 'Walking';
    this.driveBtns.classList.toggle('hidden', !inVehicle);
    this.minimapBox.classList.toggle('hidden', !this.settings.get('showMinimap'));
    if (!inVehicle && nearVehicle) { this.promptEl.textContent = `Press E to enter ${vehicleName}`; this.promptEl.classList.remove('hidden'); }
    else this.promptEl.classList.add('hidden');
    if (navDest) {
      const d = navDistM >= 1000 ? `${(navDistM/1000).toFixed(2)} km` : `${Math.round(navDistM)} m`;
      this.navEl.textContent = `→ ${navDest.name} (${d})`; this.navEl.classList.remove('hidden');
    } else this.navEl.classList.add('hidden');
    if (fps) this.fpsEl.textContent = `${fps} FPS`;
  }
}