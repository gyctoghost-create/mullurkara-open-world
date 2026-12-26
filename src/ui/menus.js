import { GRAPHICS_PRESETS, VEHICLE_CATALOG, WEATHER_MODES } from '../core/constants.js';

export class MenusUI {
  constructor(settings, saveMgr, audio, bus, getWorldData) {
    this.settings = settings; this.saveMgr = saveMgr; this.audio = audio; this.bus = bus; this.getWorldData = getWorldData;
    this.dlgSettings = document.getElementById('dialog-settings');
    this.dlgVehicles = document.getElementById('dialog-vehicles');
    this.dlgPause = document.getElementById('dialog-pause');
    this.dlgInfo = document.getElementById('dialog-info');
    this._bind();
  }
  _bind() {
    document.getElementById('btn-menu-settings').onclick = () => this.openSettings();
    document.getElementById('btn-menu-controls').onclick = () => this.openControls();
    document.getElementById('btn-menu-about').onclick = () => this.openAbout();
    document.getElementById('btn-menu-credits').onclick = () => this.openCredits();
    document.getElementById('settings-btn-close').onclick = () => { this.audio.playClick(); this.dlgSettings.close(); };
    document.getElementById('info-btn-close').onclick = () => { this.audio.playClick(); this.dlgInfo.close(); };
    document.getElementById('veh-btn-close').onclick = () => { this.audio.playClick(); this.dlgVehicles.close(); };
    document.getElementById('veh-btn-reset').onclick = () => { this.audio.playClick(); this.bus.emit('ui:resetVehicle'); this.dlgVehicles.close(); };
    document.getElementById('pause-btn-resume').onclick = () => { this.audio.playClick(); this.dlgPause.close(); };
    document.getElementById('pause-btn-settings').onclick = () => this.openSettings();
    document.getElementById('pause-btn-controls').onclick = () => this.openControls();
    document.getElementById('pause-btn-accuracy').onclick = () => this.openAccuracy();
    document.getElementById('pause-btn-save').onclick = () => { this.audio.playClick(); this.bus.emit('ui:saveNow'); };
    document.getElementById('pause-btn-menu').onclick = () => { this.audio.playClick(); this.dlgPause.close(); this.bus.emit('ui:toMainMenu'); };
  }
  openPause() { this.audio.playClick(); this.dlgPause.showModal(); }
  openVehicles(activeId) {
    this.audio.playClick();
    const grid = document.getElementById('vehicle-grid'); grid.innerHTML = '';
    for (const v of VEHICLE_CATALOG) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'vehicle-card' + (v.id === activeId ? ' active' : '');
      b.innerHTML = `<div class="vehicle-swatch" style="background:#${v.color.toString(16).padStart(6,'0')}"></div><strong>${v.name}</strong><small>${v.category} • ${Math.round(v.maxSpeed*3.6)} km/h • ${v.seats} seat${v.seats>1?'s':''}</small>`;
      b.onclick = () => { this.audio.playClick(); this.bus.emit('ui:selectVehicle', v); this.dlgVehicles.close(); };
      grid.appendChild(b);
    }
    this.dlgVehicles.showModal();
  }
  openSettings() {
    this.audio.playClick();
    const body = document.getElementById('settings-body'); body.innerHTML = '';
    const addSelect = (label, key, opts) => {
      const d = document.createElement('div'); d.className = 'setting-item';
      const l = document.createElement('label'); l.textContent = label;
      const sel = document.createElement('select');
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(this.settings.get(key)) === String(v)) o.selected = true; sel.appendChild(o); });
      sel.onchange = () => { this.settings.set(key, key === 'timeSpeed' ? Number(sel.value) : key === 'showMinimap' || key === 'invertY' ? sel.value === 'true' : sel.value); };
      d.append(l, sel); body.appendChild(d);
    };
    const addRange = (label, key, min, max, step) => {
      const d = document.createElement('div'); d.className = 'setting-item';
      const val = document.createElement('span'); val.textContent = `${Math.round(this.settings.get(key)*100)}%`;
      const l = document.createElement('label'); l.textContent = label + ' '; l.appendChild(val);
      const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = this.settings.get(key);
      r.oninput = () => { const v = Number(r.value); val.textContent = `${Math.round(v*100)}%`; this.settings.set(key, v); };
      d.append(l, r); body.appendChild(d);
    };
    addSelect('Graphics Quality', 'graphics', Object.entries(GRAPHICS_PRESETS).map(([k, p]) => [k, p.label]));
    addSelect('Time Mode', 'timeMode', [['realtime','Real-Time (Asia/Kolkata IST)'],['gametime','Game-Time Cycle']]);
    addSelect('Game-Time Speed', 'timeSpeed', [[10,'10x'],[30,'30x'],[90,'90x'],[240,'240x']]);
    addSelect('Weather Mode', 'weatherMode', WEATHER_MODES.map((w) => [w.id, w.label]));
    addSelect('Minimap', 'showMinimap', [['true','Shown'],['false','Hidden']]);
    addSelect('Invert Camera Y', 'invertY', [['false','No'],['true','Yes']]);
    addRange('Master Volume', 'masterVolume', 0, 1, 0.05);
    addRange('Engine Volume', 'engineVolume', 0, 1, 0.05);
    addRange('Ambience Volume', 'ambienceVolume', 0, 1, 0.05);
    addRange('Camera Sensitivity', 'cameraSensitivity', 0.4, 2.0, 0.1);
    const resetDiv = document.createElement('div'); resetDiv.className = 'setting-item';
    const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'btn btn-danger btn-sm'; rb.textContent = 'Reset Save & Settings';
    rb.onclick = () => { this.saveMgr.clear(); this.settings.reset(); this.bus.emit('ui:toast', 'Saved data & settings reset.'); };
    resetDiv.appendChild(rb); body.appendChild(resetDiv);
    this.dlgSettings.showModal();
  }
  _showInfo(title, html) {
    this.audio.playClick();
    document.getElementById('info-title').textContent = title;
    document.getElementById('info-body').innerHTML = html;
    this.dlgInfo.showModal();
  }
  openControls() {
    this._showInfo('Controls', `<table class="info-table"><tr><th>Action</th><th>PC</th><th>Mobile</th></tr>
      <tr><td>Move / Drive</td><td>WASD / Arrow Keys</td><td>Joystick / GO &amp; BRK / ◄ ►</td></tr>
      <tr><td>Sprint</td><td>Shift</td><td>Push joystick far</td></tr>
      <tr><td>Camera Look</td><td>Mouse drag</td><td>Drag right side</td></tr>
      <tr><td>Jump / Handbrake</td><td>Space</td><td>BRK (in vehicle)</td></tr>
      <tr><td>Enter / Exit Vehicle</td><td>E</td><td>CAR button</td></tr>
      <tr><td>Switch Camera (1st/3rd)</td><td>C</td><td>CAM button</td></tr>
      <tr><td>Vehicle Garage</td><td>V</td><td>Vehicles button</td></tr>
      <tr><td>Horn</td><td>H</td><td>HORN button</td></tr>
      <tr><td>Map &amp; POI Search</td><td>M</td><td>MAP button</td></tr>
      <tr><td>Pause Menu</td><td>Esc</td><td>Menu button</td></tr></table>`);
  }
  openAbout() {
    this._showInfo('About Mullurkara Open World', `<p><strong>MULLURKARA OPEN WORLD</strong> is a real-world 3D browser game built on verified <strong>Mullurkkara Grama Panchayat</strong> (മുള്ളൂർക്കര), Thrissur district, Kerala, India.</p>
      <p>Official OpenStreetMap Relation: <code>11339477</code> (Wikidata: <code>Q13114179</code>). Real roads, building footprints, waterways, railway corridor (Mullurkara Station <code>MUC</code>), hills, and public landmarks.</p>
      <p>No account or login required. Progress saves locally in your browser. Single-player first; multiplayer-ready architecture.</p>`);
  }
  openCredits() {
    this._showInfo('Credits & Data Attribution', `<ul>
      <li><strong>OpenStreetMap contributors</strong> — Boundary, roads, buildings, landuse, waterways, railways &amp; POIs (<a style="color:#7ef2ae" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">ODbL 1.0</a>)</li>
      <li><strong>AWS Open Data Terrain Tiles (Terrarium)</strong> — Bare-earth digital elevation model</li>
      <li><strong>Open-Meteo</strong> — Optional live weather API (free non-commercial use)</li>
      <li><strong>Three.js r172</strong> — WebGL 3D engine (MIT License)</li>
      <li>All vehicle models, sounds, and UI code are original procedural creations.</li></ul>`);
  }
  openAccuracy() {
    const d = this.getWorldData(), s = d?.manifest?.stats || {};
    const lims = (d?.report?.knownLimitations || ['Real-time fallback window active.']).map((x) => `<li>${x}</li>`).join('');
    this._showInfo('Map Accuracy Report', `<table class="info-table">
      <tr><td>Data Source Mode</td><td><strong>${d?.source === 'processed' ? 'Full Cloud GIS Build (43.4 km²)' : 'Live Browser Overpass Window'}</strong></td></tr>
      <tr><td>Verified Boundary</td><td>OSM Relation 11339477 (~${d?.manifest?.officialAreaKm2 || 43.39} km²)</td></tr>
      <tr><td>Roads / Buildings / POIs</td><td>${s.roads || 0} / ${s.buildings || 0} / ${s.pois || 0}</td></tr>
      <tr><td>Last Data Update</td><td>${d?.manifest?.lastUpdated || 'Live'}</td></tr></table>
      <h3>Known Limitations</h3><ul>${lims}</ul>`);
  }
}