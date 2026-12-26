import { PROJECT_INFO } from './constants.js';
export class TimeSystem {
  constructor(settings) {
    this.settings = settings; this.lat = PROJECT_INFO.origin.lat; this.lon = PROJECT_INFO.origin.lon;
    this.tz = PROJECT_INFO.timezone;
    this._fmtTime = new Intl.DateTimeFormat('en-IN', { timeZone: this.tz, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true });
    this._fmtDate = new Intl.DateTimeFormat('en-IN', { timeZone: this.tz, day:'2-digit', month:'short', year:'numeric' });
    this._fmtParts = new Intl.DateTimeFormat('en-GB', { timeZone: this.tz, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
    this.gameMinutesOfDay = this._realMinutes(); this.sunData = this.computeSolar(new Date()); this._lastKey = '';
  }
  _parts(d = new Date()) { const p = {}; for (const x of this._fmtParts.formatToParts(d)) if (x.type !== 'literal') p[x.type] = +x.value; return p; }
  _realMinutes(d = new Date()) { const p = this._parts(d); return (p.hour % 24) * 60 + p.minute + p.second / 60; }
  setGameHour(h) { this.gameMinutesOfDay = (((h % 24) + 24) % 24) * 60; }
  getGameHour() { return this.gameMinutesOfDay / 60; }
  computeSolar(date) {
    const doy = Math.floor((date - new Date(Date.UTC(date.getUTCFullYear(), 0, 0))) / 86400000);
    const g = (2 * Math.PI / 365) * (doy - 1);
    const eq = 229.18 * (7.5e-5 + 0.001868*Math.cos(g) - 0.032077*Math.sin(g) - 0.014615*Math.cos(2*g) - 0.040849*Math.sin(2*g));
    const dec = 0.006918 - 0.399912*Math.cos(g) + 0.070257*Math.sin(g) - 0.006758*Math.cos(2*g) + 0.000907*Math.sin(2*g) - 0.002697*Math.cos(3*g) + 0.00148*Math.sin(3*g);
    const lr = this.lat * Math.PI / 180;
    const cosHA = Math.max(-1, Math.min(1, Math.cos(90.833 * Math.PI / 180) / (Math.cos(lr)*Math.cos(dec)) - Math.tan(lr)*Math.tan(dec)));
    const ha = Math.acos(cosHA) * 180 / Math.PI;
    const noon = 720 - 4 * this.lon - eq + 330;
    return { sunriseHour: (noon - 4 * ha) / 60, sunsetHour: (noon + 4 * ha) / 60, decl: dec };
  }
  update(dt) {
    const now = new Date(), p = this._parts(now), key = `${p.year}-${p.month}-${p.day}`;
    if (key !== this._lastKey) { this._lastKey = key; this.sunData = this.computeSolar(now); }
    if (this.settings.get('timeMode') === 'realtime') this.gameMinutesOfDay = this._realMinutes(now);
    else this.gameMinutesOfDay = (this.gameMinutesOfDay + (dt * (Number(this.settings.get('timeSpeed')) || 30)) / 60 + 1440) % 1440;
  }
  getLightingState() {
    const h = this.getGameHour(), { sunriseHour, sunsetHour, decl } = this.sunData;
    const prog = (h - sunriseHour) / Math.max(8, sunsetHour - sunriseHour);
    const elev = prog >= 0 && prog <= 1 ? Math.sin(prog * Math.PI) : prog < 0 ? -Math.sin(Math.min(1, -prog*1.4)*Math.PI/2) : -Math.sin(Math.min(1, (prog-1)*1.4)*Math.PI/2);
    const az = prog * Math.PI;
    return { hour: h, elevation: elev, sunDir: { x: Math.cos(az), y: elev*0.92, z: 0.28*Math.sin(az)*(decl<0?1:-1) },
      dayFactor: Math.max(0, Math.min(1, (elev + 0.14) / 0.38)), twilightFactor: Math.max(0, 1 - Math.abs(elev - 0.06) / 0.24) * (elev > -0.18 ? 1 : 0) };
  }
  fmt(h) { const m = Math.floor((((h % 24) + 24) % 24) * 60); const hh = Math.floor(m/60); return `${String(hh%12||12).padStart(2,'0')}:${String(m%60).padStart(2,'0')} ${hh>=12?'PM':'AM'}`; }
  getDisplay() {
    const now = new Date(), rt = this.settings.get('timeMode') === 'realtime';
    return { timeText: rt ? this._fmtTime.format(now).toUpperCase() : this.fmt(this.getGameHour()), dateText: this._fmtDate.format(now), modeLabel: rt ? 'IST LIVE' : 'GAME TIME', sunriseText: this.fmt(this.sunData.sunriseHour), sunsetText: this.fmt(this.sunData.sunsetHour) };
  }
}