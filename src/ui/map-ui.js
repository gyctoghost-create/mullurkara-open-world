export class MapUI {
  constructor(worldData, nav, audio, getPlayerPos) {
    this.data = worldData; this.nav = nav; this.audio = audio; this.getPlayerPos = getPlayerPos;
    this.dialog = document.getElementById('dialog-map');
    this.miniCanvas = document.getElementById('minimap-canvas');
    this.fullCanvas = document.getElementById('fullmap-canvas');
    this.searchInput = document.getElementById('poi-search');
    this.resultsEl = document.getElementById('poi-results');
    this.selectedEl = document.getElementById('poi-selected');
    this.cx = 0; this.cz = 0; this.scale = 0.14;
    this._bind();
  }
  _bind() {
    document.getElementById('map-btn-close').onclick = () => { this.audio.playClick(); this.dialog.close(); };
    document.getElementById('map-btn-clear-route').onclick = () => { this.audio.playClick(); this.nav.clearDestination(); this.selectedEl.classList.add('hidden'); this.drawFull(); };
    document.getElementById('map-zoom-in').onclick = () => { this.scale = Math.min(1.4, this.scale * 1.35); this.drawFull(); };
    document.getElementById('map-zoom-out').onclick = () => { this.scale = Math.max(0.035, this.scale / 1.35); this.drawFull(); };
    document.getElementById('map-recenter').onclick = () => { const p = this.getPlayerPos(); this.cx = p.x; this.cz = p.z; this.drawFull(); };
    this.searchInput.oninput = () => this.renderPois();
    let drag = false, lx = 0, ly = 0;
    this.fullCanvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; });
    addEventListener('pointerup', () => (drag = false));
    addEventListener('pointermove', (e) => { if (!drag || !this.dialog.open) return; this.cx -= (e.clientX - lx) / this.scale; this.cz -= (e.clientY - ly) / this.scale; lx = e.clientX; ly = e.clientY; this.drawFull(); });
    this.fullCanvas.addEventListener('wheel', (e) => { e.preventDefault(); this.scale = Math.max(0.035, Math.min(1.4, this.scale * (e.deltaY < 0 ? 1.18 : 0.85))); this.drawFull(); }, { passive: false });
  }
  open() { const p = this.getPlayerPos(); this.cx = p.x; this.cz = p.z; this.dialog.showModal(); this.renderPois(); this.drawFull(); }
  renderPois() {
    const p = this.getPlayerPos(), items = this.nav.searchPois(this.searchInput.value, p.x, p.z, 55);
    this.resultsEl.innerHTML = '';
    for (const poi of items) {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'poi-item';
      const dist = poi.distM >= 1000 ? `${(poi.distM/1000).toFixed(2)} km` : `${Math.round(poi.distM)} m`;
      btn.innerHTML = `<strong>${poi.name}</strong><small>${poi.cat} · ${dist} · ${poi.lat.toFixed(4)}°N, ${poi.lon.toFixed(4)}°E</small>`;
      btn.onclick = () => {
        this.audio.playClick(); this.nav.setDestination(poi, p.x, p.z);
        this.cx = poi.x; this.cz = poi.z; this.scale = Math.max(this.scale, 0.24);
        const rDist = this.nav.activeRouteDistM >= 1000 ? `${(this.nav.activeRouteDistM/1000).toFixed(2)} km` : `${Math.round(this.nav.activeRouteDistM)} m`;
        this.selectedEl.classList.remove('hidden');
        this.selectedEl.innerHTML = `<strong>${poi.name}</strong><span>${poi.cat} • ${this.nav.isDirect ? 'Direct' : 'Road route'}: ${rDist}</span>`;
        this.drawFull();
      };
      this.resultsEl.appendChild(btn);
    }
  }
  _draw(canvas, cx, cz, scale, player, vehicle, detailed) {
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f1e18'; ctx.fillRect(0, 0, w, h);
    const sx = (x) => w/2 + (x - cx) * scale, sy = (z) => h/2 + (z - cz) * scale;
    if (detailed) {
      for (const lp of this.data.landuse?.landPolys || []) {
        if (!lp.p || lp.p.length < 3) continue;
        ctx.fillStyle = lp.t === 'paddy' || lp.t === 'farmland' ? 'rgba(92,160,64,0.28)' : lp.t === 'forest' || lp.t === 'wood' ? 'rgba(34,98,48,0.34)' : 'rgba(255,255,255,0.03)';
        ctx.beginPath(); lp.p.forEach((p,i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.closePath(); ctx.fill();
      }
    }
    const ring = this.data.boundary?.ringXZ;
    if (ring?.length >= 3) {
      ctx.strokeStyle = 'rgba(246,185,59,0.75)'; ctx.lineWidth = detailed ? 2 : 1.2; ctx.setLineDash([6,4]);
      ctx.beginPath(); ring.forEach((p,i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.strokeStyle = '#3699ad'; ctx.lineWidth = Math.max(1.2, 3 * scale);
    for (const wl of this.data.landuse?.waterLines || []) { ctx.beginPath(); wl.p.forEach((p,i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.stroke(); }
    for (const r of this.data.roads?.roads || []) {
      const main = ['primary','trunk','secondary','tertiary'].includes(r.hw);
      ctx.strokeStyle = main ? '#c9d4ce' : '#586d64'; ctx.lineWidth = Math.max(main ? 1.6 : 0.8, r.w * scale * 0.72);
      ctx.beginPath(); r.p.forEach((p,i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.stroke();
    }
    ctx.strokeStyle = '#f6b93b'; ctx.lineWidth = detailed ? 2.2 : 1.5;
    for (const rl of this.data.infra?.railLines || []) { ctx.beginPath(); rl.p.forEach((p,i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.stroke(); }
    if (this.nav.activeRoute.length >= 2) {
      ctx.strokeStyle = '#38c172'; ctx.lineWidth = detailed ? 3.5 : 2.5;
      ctx.beginPath(); this.nav.activeRoute.forEach((p,i) => i ? ctx.lineTo(sx(p.x), sy(p.z)) : ctx.moveTo(sx(p.x), sy(p.z))); ctx.stroke();
    }
    if (detailed) {
      for (const poi of this.data.pois?.pois || []) {
        if (poi.unnamed) continue;
        ctx.fillStyle = poi.cat === 'transit' ? '#ff6b6b' : poi.cat === 'worship' ? '#f6b93b' : '#4ecdc4';
        ctx.beginPath(); ctx.arc(sx(poi.x), sy(poi.z), 3.2, 0, Math.PI*2); ctx.fill();
      }
    }
    if (this.nav.destination) { ctx.fillStyle = '#38c172'; ctx.beginPath(); ctx.arc(sx(this.nav.destination.x), sy(this.nav.destination.z), detailed ? 6 : 4, 0, Math.PI*2); ctx.fill(); }
    if (vehicle) { ctx.fillStyle = '#f6b93b'; ctx.beginPath(); ctx.arc(sx(vehicle.x), sy(vehicle.z), detailed ? 5 : 3.6, 0, Math.PI*2); ctx.fill(); }
    ctx.fillStyle = '#52f295'; ctx.beginPath(); ctx.arc(sx(player.x), sy(player.z), detailed ? 5.5 : 4.2, 0, Math.PI*2); ctx.fill();
    if (detailed) { ctx.fillStyle = '#f6b93b'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('N ▲', w - 38, 22); }
  }
  drawMinimap(player, vehicle) { this._draw(this.miniCanvas, player.x, player.z, 0.25, player, vehicle, false); }
  drawFull() { const p = this.getPlayerPos(); this._draw(this.fullCanvas, this.cx, this.cz, this.scale, p, p.vehicle, true); }
}